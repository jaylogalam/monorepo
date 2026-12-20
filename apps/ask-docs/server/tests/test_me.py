import uuid

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from sqlalchemy import create_engine, text

from ask_docs.core.config import get_settings
from tests.conftest import WEB_ORIGIN, ClientFactory, TokenFactory


def _rows(sql: str) -> list[tuple[object, ...]]:
    engine = create_engine(get_settings().database_url_unpooled)
    with engine.connect() as conn:
        rows = [tuple(r) for r in conn.execute(text(sql))]
    engine.dispose()
    return rows


def _auth(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}"}


async def test_me_without_token(client: ClientFactory) -> None:
    async with client() as c:
        r = await c.get("/me")
    assert r.status_code == 401
    assert r.json() == {"detail": "Sign in again"}


async def test_me_rejects_bad_tokens(client: ClientFactory, token: TokenFactory) -> None:
    bad = [
        token(exp_in=-60),
        token(issuer="https://evil.example.test"),
        token(key=Ed25519PrivateKey.generate()),
    ]
    async with client(["a@x.com"]) as c:
        for tok in bad:
            r = await c.get("/me", headers=_auth(tok))
            assert r.status_code == 401


async def test_first_sign_in_links_user_id(client: ClientFactory, token: TokenFactory) -> None:
    sub = str(uuid.uuid4())
    async with client() as c:
        _rows_seed("insert into members (email, role) values ('a@x.com', 'member')")
        r = await c.get("/me", headers=_auth(token(sub=sub)))
    assert r.status_code == 200
    assert r.json()["role"] == "member"
    assert r.json()["email"] == "a@x.com"
    assert _rows("select user_id::text from members") == [(sub,)]


async def test_known_user_id_survives_email_change(
    client: ClientFactory, token: TokenFactory
) -> None:
    sub = str(uuid.uuid4())
    async with client() as c:
        _rows_seed(
            f"insert into members (email, role, user_id) values ('a@x.com', 'member', '{sub}')"
        )
        r = await c.get("/me", headers=_auth(token(sub=sub, email="new@x.com")))
    assert r.status_code == 200
    assert r.json()["email"] == "a@x.com"


async def test_unverified_email_refused(client: ClientFactory, token: TokenFactory) -> None:
    async with client() as c:
        _rows_seed("insert into members (email, role) values ('a@x.com', 'member')")
        r = await c.get("/me", headers=_auth(token(email_verified=False)))
    assert r.status_code == 403
    assert r.json() == {"detail": "Ask an admin for access"}
    assert _rows("select user_id from members") == [(None,)]


async def test_unlisted_email_refused(client: ClientFactory, token: TokenFactory) -> None:
    async with client() as c:
        r = await c.get("/me", headers=_auth(token(email="nobody@x.com")))
    assert r.status_code == 403
    assert r.json() == {"detail": "Ask an admin for access"}


async def test_admin_seed_is_idempotent(client: ClientFactory, token: TokenFactory) -> None:
    for _ in range(2):
        async with client(["a@x.com"]) as c:
            r = await c.get("/me", headers=_auth(token(email="a@x.com", sub=_SUB)))
            assert r.status_code == 200
            assert r.json()["role"] == "superadmin"
    assert _rows("select count(*) from members") == [(1,)]


async def test_admin_seed_upgrades_existing_member_to_superadmin(
    client: ClientFactory, token: TokenFactory
) -> None:
    _rows_seed("insert into members (email, role) values ('a@x.com', 'admin')")
    async with client(["a@x.com"]) as c:
        r = await c.get("/me", headers=_auth(token(email="a@x.com", sub=_SUB)))
    assert r.status_code == 200
    assert r.json()["role"] == "superadmin"


async def test_cors_other_origin_gets_no_allow_header(client: ClientFactory) -> None:
    async with client() as c:
        bad = await c.options(
            "/me",
            headers={
                "Origin": "https://evil.example.test",
                "Access-Control-Request-Method": "GET",
            },
        )
        good = await c.options(
            "/me",
            headers={"Origin": WEB_ORIGIN, "Access-Control-Request-Method": "GET"},
        )
    assert "access-control-allow-origin" not in bad.headers
    assert good.headers["access-control-allow-origin"] == WEB_ORIGIN


_SUB = str(uuid.uuid4())


def _rows_seed(sql: str) -> None:
    engine = create_engine(get_settings().database_url_unpooled)
    with engine.begin() as conn:
        conn.execute(text(sql))
    engine.dispose()
