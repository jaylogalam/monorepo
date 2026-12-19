from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from ask_docs.ask.quota import MinuteRateLimiter
from ask_docs.ask.router import router as ask_router
from ask_docs.auth.router import router as auth_router
from ask_docs.auth.service import seed_admins
from ask_docs.core.config import Settings, get_settings
from ask_docs.core.db import make_engine, make_sessionmaker
from ask_docs.core.errors import register_exception_handlers
from ask_docs.core.logging import RequestObservabilityMiddleware, configure_logging
from ask_docs.documents.router import router as documents_router
from ask_docs.documents.worker import IndexingWorker
from ask_docs.health.router import router as health_router
from ask_docs.members.router import router as members_router
from ask_docs.usage.router import router as usage_router


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        configure_logging(settings.log_level)
        engine = make_engine(settings.database_url)
        app.state.sessionmaker = make_sessionmaker(engine)
        app.state.rate_limiter = MinuteRateLimiter()
        worker = IndexingWorker(app.state.sessionmaker, settings, app.state.rate_limiter)
        app.state.indexing_worker = worker
        async with app.state.sessionmaker() as session:
            await seed_admins(session, settings.admin_emails)
        worker.start()
        try:
            yield
        finally:
            await worker.stop()
            await engine.dispose()

    app = FastAPI(lifespan=lifespan)
    app.dependency_overrides[get_settings] = lambda: settings
    register_exception_handlers(app)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_origin_regex=settings.web_origin_regex,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
        expose_headers=["X-Request-ID"],
        allow_credentials=False,
        max_age=600,
    )
    app.add_middleware(RequestObservabilityMiddleware)
    app.include_router(health_router)
    app.include_router(auth_router)
    app.include_router(documents_router)
    app.include_router(ask_router)
    app.include_router(members_router)
    app.include_router(usage_router)
    return app


app = create_app()
