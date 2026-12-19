import asyncio
import uuid
from typing import Any

from jwt.exceptions import PyJWKClientConnectionError, PyJWKClientError
from sqlalchemy import create_engine, text
from sqlalchemy.exc import OperationalError

from ask_docs.auth.deps import get_key_source
from ask_docs.core.config import Settings, get_settings
from ask_docs.core.db import get_session
from ask_docs.core.errors import SERVICE_UNAVAILABLE_DETAIL
from tests.conftest import WEB_ORIGIN, ClientFactory, TokenFactory


class _FailingKeys:
    def __init__(self, exc: Exception) -> None:
        self._exc = exc

    def signing_key(self, token: str) -> Any:
        raise self._exc


class _BrokenSession:
    async def scalar(self, *_args: Any, **_kwargs: Any) -> Any:
        raise OperationalError("SELECT 1", {}, Exception("connection refused"))


def _seed(sql: str) -> None:
    engine = create_engine(get_settings().database_url_unpooled)
    with engine.begin() as conn:
        conn.execute(text(sql))
    engine.dispose()


def _rows(sql: str) -> list[tuple[object, ...]]:
    engine = create_engine(get_settings().database_url_unpooled)
    with engine.connect() as conn:
        rows = [tuple(r) for r in conn.execute(text(sql))]
    engine.dispose()
    return rows


async def test_jwks_connection_error_returns_503_with_cors(
    client: ClientFactory, token: TokenFactory
) -> None:
    keys = _FailingKeys(PyJWKClientConnectionError("network down"))
    async with client(overrides={get_key_source: lambda: keys}) as c:
        r = await c.get(
            "/me",
            headers={"Authorization": f"Bearer {token()}", "Origin": WEB_ORIGIN},
        )
    assert r.status_code == 503
    assert r.json() == {"detail": SERVICE_UNAVAILABLE_DETAIL}
    assert r.headers["access-control-allow-origin"] == WEB_ORIGIN


async def test_unknown_kid_returns_401(client: ClientFactory, token: TokenFactory) -> None:
    keys = _FailingKeys(PyJWKClientError("Unable to find a signing key that matches"))
    async with client(overrides={get_key_source: lambda: keys}) as c:
        r = await c.get("/me", headers={"Authorization": f"Bearer {token()}"})
    assert r.status_code == 401
    assert r.json() == {"detail": "Sign in again"}


async def test_db_outage_returns_503(client: ClientFactory, token: TokenFactory) -> None:
    async with client(overrides={get_session: lambda: _BrokenSession()}) as c:
        r = await c.get("/me", headers={"Authorization": f"Bearer {token()}"})
    assert r.status_code == 503
    assert r.json() == {"detail": SERVICE_UNAVAILABLE_DETAIL}


async def test_concurrent_first_sign_in_both_succeed(
    client: ClientFactory, token: TokenFactory
) -> None:
    sub = str(uuid.uuid4())
    tok = token(sub=sub, email="race@x.com")
    headers = {"Authorization": f"Bearer {tok}"}
    async with client() as c:
        _seed("insert into members (email, role) values ('race@x.com', 'member')")
        r1, r2 = await asyncio.gather(
            c.get("/me", headers=headers),
            c.get("/me", headers=headers),
        )
    assert r1.status_code == 200
    assert r2.status_code == 200
    assert _rows("select user_id::text from members") == [(sub,)]


async def test_me_security_headers_and_no_store(client: ClientFactory, token: TokenFactory) -> None:
    async with client(["a@x.com"]) as c:
        r = await c.get("/me", headers={"Authorization": f"Bearer {token()}"})
    assert r.status_code == 200
    assert r.headers["cache-control"] == "no-store"
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["referrer-policy"] == "no-referrer"
    assert r.headers["x-frame-options"] == "DENY"
    assert len(r.headers["x-request-id"]) == 32


async def test_seed_admins_upgrades_to_superadmin_and_handles_empty(
    client: ClientFactory, token: TokenFactory
) -> None:
    async with client([]) as c:
        r_empty = await c.get("/health")
    assert r_empty.status_code == 200

    _seed("insert into members (email, role) values ('seed@x.com', 'member')")
    async with client(["seed@x.com", "seed@x.com"]) as c:
        r = await c.get(
            "/me",
            headers={"Authorization": f"Bearer {token(email='seed@x.com')}"},
        )
    assert r.status_code == 200
    assert r.json()["role"] == "superadmin"
    assert _rows("select count(*) from members") == [(1,)]


async def test_cors_preflight_allows_content_type_and_max_age(client: ClientFactory) -> None:
    async with client() as c:
        good = await c.options(
            "/me",
            headers={
                "Origin": WEB_ORIGIN,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Authorization, Content-Type",
            },
        )
        bad = await c.options(
            "/me",
            headers={
                "Origin": "https://evil.example.test",
                "Access-Control-Request-Method": "GET",
            },
        )
    assert good.headers["access-control-allow-origin"] == WEB_ORIGIN
    allow_headers = {
        h.strip().lower() for h in good.headers["access-control-allow-headers"].split(",")
    }
    assert {"authorization", "content-type"}.issubset(allow_headers)
    assert good.headers["access-control-max-age"] == "600"
    assert "access-control-allow-origin" not in bad.headers


async def test_cors_allows_multiple_comma_separated_web_origins(client: ClientFactory) -> None:
    prod_origin = "https://prod.example.test"
    dev_origin = "https://dev.example.test"
    evil_origin = "https://evil.example.test"
    async with client(settings_overrides={"web_origin": f"{prod_origin}/, {dev_origin}/"}) as c:
        for origin in (prod_origin, dev_origin):
            preflight = await c.options(
                "/me",
                headers={
                    "Origin": origin,
                    "Access-Control-Request-Method": "GET",
                    "Access-Control-Request-Headers": "Authorization",
                },
            )
            assert preflight.status_code == 200
            assert preflight.headers["access-control-allow-origin"] == origin
            health = await c.get("/health", headers={"Origin": origin})
            assert health.status_code == 200
            assert health.headers["access-control-allow-origin"] == origin

        bad_preflight = await c.options(
            "/me",
            headers={"Origin": evil_origin, "Access-Control-Request-Method": "GET"},
        )
        bad_health = await c.get("/health", headers={"Origin": evil_origin})
    assert "access-control-allow-origin" not in bad_preflight.headers
    assert "access-control-allow-origin" not in bad_health.headers


async def test_cors_allows_origin_matching_web_origin_regex(client: ClientFactory) -> None:
    prod_origin = "https://ask-docs-sigma.vercel.app"
    preview_origin = "https://ask-docs-cf7keiszt-jaylo3.vercel.app"
    evil_preview_origin = "https://ask-docs-cf7keiszt-evil.vercel.app"
    evil_origin = "https://evil.example.test"
    regex = r"^https://ask-docs-[a-z0-9-]+-jaylo3\.vercel\.app$"

    empty_settings = Settings(**{**get_settings().model_dump(), "web_origin_regex": ""})
    assert empty_settings.web_origin_regex is None

    async with client(
        settings_overrides={"web_origin": prod_origin, "web_origin_regex": regex}
    ) as c:
        for origin in (prod_origin, preview_origin):
            preflight = await c.options(
                "/me",
                headers={
                    "Origin": origin,
                    "Access-Control-Request-Method": "GET",
                    "Access-Control-Request-Headers": "Authorization",
                },
            )
            assert preflight.status_code == 200
            assert preflight.headers["access-control-allow-origin"] == origin
            health = await c.get("/health", headers={"Origin": origin})
            assert health.status_code == 200
            assert health.headers["access-control-allow-origin"] == origin

        for origin in (evil_preview_origin, evil_origin):
            bad_preflight = await c.options(
                "/me",
                headers={"Origin": origin, "Access-Control-Request-Method": "GET"},
            )
            bad_health = await c.get("/health", headers={"Origin": origin})
            assert "access-control-allow-origin" not in bad_preflight.headers
            assert "access-control-allow-origin" not in bad_health.headers
