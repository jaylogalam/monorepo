import os
import time
import uuid
from collections.abc import AsyncIterator, Callable, Iterator
from contextlib import AbstractAsyncContextManager, asynccontextmanager
from typing import Any

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from httpx import ASGITransport, AsyncClient
from sqlalchemy import create_engine, text

os.environ.setdefault("DATABASE_URL", "postgresql+psycopg://ks:ks@localhost:5432/ks")
os.environ.setdefault("DATABASE_URL_UNPOOLED", os.environ["DATABASE_URL"])
os.environ.setdefault("NEON_AUTH_URL", "https://auth.example.test/neondb/auth")
os.environ.setdefault("WEB_ORIGIN", "http://localhost:5173")

for _key in (
    "GEMINI_API_KEY",
    "GROQ_API_KEY",
    "S3_ENDPOINT_URL",
    "S3_BUCKET",
    "S3_ACCESS_KEY_ID",
    "S3_SECRET_ACCESS_KEY",
    "WEB_ORIGIN_REGEX",
):
    os.environ[_key] = ""

from ask_docs.auth.deps import get_key_source  # noqa: E402
from ask_docs.core.config import Settings, get_settings  # noqa: E402
from ask_docs.main import create_app  # noqa: E402

ORIGIN = "https://auth.example.test"
WEB_ORIGIN = "http://localhost:5173"

ClientFactory = Callable[..., AbstractAsyncContextManager[AsyncClient]]
TokenFactory = Callable[..., str]


class FakeKeys:
    def __init__(self, key: Ed25519PrivateKey) -> None:
        self._public = key.public_key()

    def signing_key(self, token: str) -> Any:
        return self._public


@pytest.fixture(scope="session")
def private_key() -> Ed25519PrivateKey:
    return Ed25519PrivateKey.generate()


@pytest.fixture(autouse=True)
def clean_members() -> Iterator[None]:
    engine = create_engine(get_settings().database_url_unpooled)
    with engine.begin() as conn:
        conn.execute(
            text(
                "TRUNCATE messages, conversations, usage, chunks, "
                "indexing_jobs, documents, members CASCADE"
            )
        )
    engine.dispose()
    yield


@pytest.fixture
def client(private_key: Ed25519PrivateKey) -> ClientFactory:
    """Starts the app, lifespan included, with the fake JWKS: `async with client(...) as c`."""

    @asynccontextmanager
    async def start(
        admin_emails: list[str] | None = None,
        overrides: dict[Any, Callable[..., Any]] | None = None,
        settings_overrides: dict[str, Any] | None = None,
        run_worker: bool = True,
    ) -> AsyncIterator[AsyncClient]:
        base = get_settings().model_dump()
        base.update(
            neon_auth_url=f"{ORIGIN}/neondb/auth",
            web_origin=WEB_ORIGIN,
            web_origin_regex=None,
            admin_emails=admin_emails or [],
        )
        if settings_overrides:
            base.update(settings_overrides)
        app = create_app(Settings(**base))
        app.dependency_overrides[get_key_source] = lambda: FakeKeys(private_key)
        if overrides:
            app.dependency_overrides.update(overrides)
        async with app.router.lifespan_context(app):
            if not run_worker:
                await app.state.indexing_worker.stop()
            transport = ASGITransport(app=app)
            async with AsyncClient(transport=transport, base_url="http://test") as c:
                yield c

    return start


@pytest.fixture
def token(private_key: Ed25519PrivateKey) -> TokenFactory:
    def make(
        sub: str | None = None,
        email: str = "a@x.com",
        email_verified: bool = True,
        issuer: str = ORIGIN,
        exp_in: int = 900,
        key: Ed25519PrivateKey | None = None,
    ) -> str:
        now = int(time.time())
        claims = {
            "sub": sub or str(uuid.uuid4()),
            "email": email,
            "emailVerified": email_verified,
            "iss": issuer,
            "aud": ORIGIN,
            "iat": now,
            "exp": now + exp_in,
        }
        return jwt.encode(claims, key or private_key, algorithm="EdDSA")

    return make
