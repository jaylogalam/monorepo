from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from knowledge_search.api import health, me
from knowledge_search.config import Settings, get_settings
from knowledge_search.db import make_engine, make_sessionmaker
from knowledge_search.logging import configure_logging, request_log_middleware
from knowledge_search.members import seed_admins


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        configure_logging(settings.log_level)
        engine = make_engine(settings.database_url)
        app.state.sessionmaker = make_sessionmaker(engine)
        async with app.state.sessionmaker() as session:
            await seed_admins(session, settings.admin_emails)
        try:
            yield
        finally:
            await engine.dispose()

    app = FastAPI(lifespan=lifespan)
    app.dependency_overrides[get_settings] = lambda: settings
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.web_origin],
        allow_methods=["GET", "POST", "PUT", "DELETE"],
        allow_headers=["Authorization"],
        allow_credentials=False,
    )
    app.middleware("http")(request_log_middleware)
    app.include_router(health.router)
    app.include_router(me.router)
    return app


app = create_app()
