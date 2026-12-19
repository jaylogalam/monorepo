from datetime import timedelta
from typing import Any

from sqlalchemy import create_engine, text

from ask_docs.ask.providers import AnswerProvider, EmbeddingProvider
from ask_docs.ask.quota import pt_today
from ask_docs.ask.router import get_answer_providers, get_embedding_provider
from ask_docs.core.config import get_settings
from tests.conftest import ClientFactory, TokenFactory
from tests.fakes import FakeAnswerer, FakeEmbedder, onehot


def _auth(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}"}


def _sql(statement: str, **params: object) -> list[tuple[object, ...]]:
    engine = create_engine(get_settings().database_url_unpooled)
    with engine.begin() as conn:
        result = conn.execute(text(statement), params)
        rows = [tuple(r) for r in result] if result.returns_rows else []
    engine.dispose()
    return rows


def _add_member(email: str, role: str) -> str:
    rows = _sql(
        "insert into members (email, role) values (:email, :role) returning id::text",
        email=email,
        role=role,
    )
    return str(rows[0][0])


def _seed_doc() -> None:
    doc_id = _sql(
        "insert into documents (title, file_type, storage_key, status) "
        "values ('Leave Policy.pdf', 'pdf', 'k', 'ready') returning id::text"
    )[0][0]
    _sql(
        "insert into chunks (document_id, chunk_index, content, page_number, embedding) "
        "values (:doc_id, 0, 'Parental leave is 16 weeks paid.', 1, CAST(:vec AS vector))",
        doc_id=doc_id,
        vec="[" + ",".join(str(x) for x in onehot(0)) + "]",
    )


async def test_member_cannot_access_usage(client: ClientFactory, token: TokenFactory) -> None:
    _add_member("staff@x.com", "member")
    async with client() as c:
        r = await c.get("/usage", headers=_auth(token(email="staff@x.com")))
    assert r.status_code == 403
    assert r.json() == {"detail": "Admin access required"}


async def test_usage_empty_day_returns_zeroed_providers_and_empty_users(
    client: ClientFactory, token: TokenFactory
) -> None:
    _add_member("admin@x.com", "admin")
    async with client() as c:
        r = await c.get("/usage", headers=_auth(token(email="admin@x.com")))
    assert r.status_code == 200
    assert r.headers.get("cache-control") == "no-store"
    body = r.json()
    assert body["date"] == pt_today().isoformat()
    assert body["resets_at"] == "00:00 PT"
    assert body["daily_member_limit"] == 30
    assert body["users"] == []
    assert body["providers"] == [
        {
            "key": "gemini",
            "label": "Gemini answers",
            "used": 0,
            "limit": 500,
            "remaining": 500,
        },
        {
            "key": "gemini_embed",
            "label": "Gemini embeddings",
            "used": 0,
            "limit": 1000,
            "remaining": 1000,
        },
        {
            "key": "groq",
            "label": "Groq",
            "used": 0,
            "limit": 100,
            "remaining": 100,
        },
    ]


async def test_usage_aggregates_today_counts_excludes_yesterday_and_removed(
    client: ClientFactory, token: TokenFactory
) -> None:
    alice_id = _add_member("alice@x.com", "member")
    bob_id = _add_member("bob@x.com", "member")
    zero_id = _add_member("zero@x.com", "member")
    removed_id = _add_member("removed@x.com", "member")
    _sql("delete from members where id = :id", id=removed_id)

    today = pt_today()
    yesterday = today - timedelta(days=1)

    for scope, key, count, day in [
        ("provider", "gemini", 412, today),
        ("provider", "gemini_embed", 1200, today),  # over limit -> remaining clamped to 0
        ("provider", "groq", 94, today),
        ("provider", "gemini", 99, yesterday),
        ("member", alice_id, 9, today),
        ("member", bob_id, 30, today),
        ("member", zero_id, 0, today),
        ("member", removed_id, 12, today),
        ("member", alice_id, 25, yesterday),
    ]:
        _sql(
            "insert into usage (usage_date, scope, key, count) values (:d, :s, :k, :c)",
            d=day,
            s=scope,
            k=key,
            c=count,
        )

    async with client(["root@x.com"]) as c:
        r = await c.get("/usage", headers=_auth(token(email="root@x.com")))
    assert r.status_code == 200
    body = r.json()
    assert body["providers"] == [
        {
            "key": "gemini",
            "label": "Gemini answers",
            "used": 412,
            "limit": 500,
            "remaining": 88,
        },
        {
            "key": "gemini_embed",
            "label": "Gemini embeddings",
            "used": 1200,
            "limit": 1000,
            "remaining": 0,
        },
        {
            "key": "groq",
            "label": "Groq",
            "used": 94,
            "limit": 100,
            "remaining": 6,
        },
    ]
    assert body["users"] == [
        {"member_id": bob_id, "email": "bob@x.com", "used": 30, "limit": 30},
        {"member_id": alice_id, "email": "alice@x.com", "used": 9, "limit": 30},
    ]


async def test_ask_increments_usage_reported_by_usage_endpoint(
    client: ClientFactory, token: TokenFactory
) -> None:
    member_id = _add_member("staff@x.com", "member")
    _seed_doc()

    def overrides() -> dict[Any, Any]:
        embedder: EmbeddingProvider = FakeEmbedder()
        answerers: list[AnswerProvider] = [FakeAnswerer(tokens=["16 weeks paid [1]."])]
        return {get_embedding_provider: lambda: embedder, get_answer_providers: lambda: answerers}

    async with client(["root@x.com"], overrides=overrides()) as c:
        r_ask = await c.post(
            "/ask",
            json={"question": "How many weeks of parental leave?"},
            headers=_auth(token(email="staff@x.com")),
        )
        assert r_ask.status_code == 200

        r_usage = await c.get("/usage", headers=_auth(token(email="root@x.com")))
    assert r_usage.status_code == 200
    body = r_usage.json()
    providers = {p["key"]: p for p in body["providers"]}
    assert providers["gemini"]["used"] == 1
    assert providers["gemini"]["remaining"] == 499
    assert providers["gemini_embed"]["used"] == 1
    assert providers["gemini_embed"]["remaining"] == 999
    assert providers["groq"]["used"] == 0
    assert body["users"] == [
        {"member_id": member_id, "email": "staff@x.com", "used": 1, "limit": 30}
    ]
