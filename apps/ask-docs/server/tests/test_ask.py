import json
import logging
import uuid
from collections.abc import Callable
from typing import Any

import pytest
from httpx import AsyncClient
from sqlalchemy import create_engine, text

from ask_docs.ask.providers import ProviderQuotaError, ProviderUnavailableError
from ask_docs.ask.quota import MinuteRateLimiter, pt_today
from ask_docs.ask.router import get_answer_providers, get_embedding_provider
from ask_docs.ask.schemas import PassageOut
from ask_docs.ask.service import extract_citations
from ask_docs.core.config import get_settings
from ask_docs.documents.storage import get_storage_client
from tests.conftest import ClientFactory, TokenFactory
from tests.fakes import FakeAnswerer, FakeEmbedder, FakeStorage, onehot

QUESTION = "How many weeks of parental leave do I get?"
ANSWER = "Employees get 16 weeks of paid leave [1]. See also [99]."


def sql(statement: str, **params: Any) -> list[tuple[Any, ...]]:
    engine = create_engine(get_settings().database_url_unpooled)
    with engine.begin() as conn:
        result = conn.execute(text(statement), params)
        rows = [tuple(r) for r in result] if result.returns_rows else []
    engine.dispose()
    return rows


def seed_doc(
    title: str,
    chunks: list[tuple[str, int, int | None]],
    file_type: str = "pdf",
    status: str = "ready",
) -> str:
    """chunks: (content, embedding axis, page)."""
    doc_id = sql(
        "insert into documents (title, file_type, storage_key, status) "
        "values (:t, :f, :k, :s) returning id::text",
        t=title,
        f=file_type,
        k=f"{title}.{file_type}",
        s=status,
    )[0][0]
    for i, (content, axis, page) in enumerate(chunks):
        vec = "[" + ",".join("1" if j == axis else "0" for j in range(768)) + "]"
        sql(
            "insert into chunks (document_id, chunk_index, content, page_number, embedding) "
            "values (cast(:d as uuid), :i, :c, :p, cast(:e as vector))",
            d=doc_id,
            i=i,
            c=content,
            p=page,
            e=vec,
        )
    return str(doc_id)


def seed_leave_policy() -> str:
    return seed_doc(
        "Parental Leave Policy",
        [
            ("Full-time employees receive 16 weeks of paid parental leave.", 0, 12),
            ("Leave may be split into two blocks within 12 months.", 0, 14),
        ],
    )


def add_member(email: str, role: str = "member") -> None:
    sql("insert into members (email, role) values (:e, :r)", e=email, r=role)


def auth(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}"}


def parse_sse(body: str) -> list[tuple[str, dict[str, Any]]]:
    events = []
    for block in body.strip().split("\n\n"):
        lines = block.split("\n")
        events.append(
            (lines[0].removeprefix("event: "), json.loads(lines[1].removeprefix("data: ")))
        )
    return events


def done(events: list[tuple[str, dict[str, Any]]]) -> dict[str, Any]:
    assert events[-1][0] == "done", events
    return events[-1][1]


async def ask(
    c: AsyncClient, tok: str, question: str = QUESTION, conversation_id: str | None = None
) -> list[tuple[str, dict[str, Any]]]:
    body: dict[str, Any] = {"question": question}
    if conversation_id:
        body["conversation_id"] = conversation_id
    r = await c.post("/ask", json=body, headers=auth(tok))
    assert r.status_code == 200, r.text
    assert r.headers["content-type"].startswith("text/event-stream")
    return parse_sse(r.text)


def overrides(
    embedder: FakeEmbedder | None, *answerers: FakeAnswerer
) -> dict[Any, Callable[..., Any]]:
    return {
        get_embedding_provider: lambda: embedder,
        get_answer_providers: lambda: list(answerers),
    }


async def remaining(c: AsyncClient, tok: str) -> int:
    r = await c.get("/ask/quota", headers=auth(tok))
    assert r.status_code == 200
    return int(r.json()["remaining"])


async def test_endpoints_need_a_token(client: ClientFactory, token: TokenFactory) -> None:
    doc = uuid.uuid4()
    async with client() as c:
        for method, path in [
            ("POST", "/ask"),
            ("GET", "/ask/quota"),
            ("GET", "/conversations"),
            ("GET", f"/conversations/{doc}"),
            ("DELETE", f"/conversations/{doc}"),
            ("GET", f"/documents/{doc}/file"),
        ]:
            r = await c.request(method, path, json={"question": "x"} if method == "POST" else None)
            assert r.status_code == 401, path
            r = await c.request(
                method,
                path,
                headers=auth(token(email="nobody@x.com")),
                json={"question": "x"} if method == "POST" else None,
            )
            assert r.status_code == 403, path


async def test_blank_question_rejected(client: ClientFactory, token: TokenFactory) -> None:
    add_member("a@x.com")
    async with client(overrides=overrides(FakeEmbedder())) as c:
        r = await c.post("/ask", json={"question": "   "}, headers=auth(token()))
    assert r.status_code == 422


async def test_cited_answer_streams_and_persists(
    client: ClientFactory, token: TokenFactory
) -> None:
    add_member("a@x.com")
    seed_leave_policy()
    seed_doc("Draft", [("Parental leave draft text.", 0, 1)], status="queued")
    answerer = FakeAnswerer(tokens=["Employees get 16 weeks ", "of paid leave [1]. See also [99]."])
    tok = token()
    async with client(overrides=overrides(FakeEmbedder(), answerer)) as c:
        assert await remaining(c, tok) == 30
        events = await ask(c, tok)
        names = [e for e, _ in events]
        assert names[:2] == ["meta", "passages"]
        assert names[-1] == "done"
        assert "token" in names
        passages = events[1][1]["passages"]
        assert len(passages) == 2  # the queued document is not searchable
        assert [p["index"] for p in passages] == [1, 2]
        assert "".join(d["text"] for e, d in events if e == "token") == (
            "Employees get 16 weeks of paid leave [1]. See also [99]."
        )
        end = done(events)
        assert end["status"] == "answered"
        assert [c_["index"] for c_ in end["citations"]] == [1]  # [99] is dropped
        assert end["remaining_answers"] == 29
        assert await remaining(c, tok) == 29

        conv_id = events[0][1]["conversation_id"]
        detail = (await c.get(f"/conversations/{conv_id}", headers=auth(tok))).json()
        assert detail["title"] == QUESTION
        assert detail["messages"][0]["answer"].startswith("Employees get 16 weeks")
        assert detail["messages"][0]["status"] == "answered"
        assert len(detail["messages"][0]["passages"]) == 2


async def test_exact_term_ranks_near_top(client: ClientFactory, token: TokenFactory) -> None:
    add_member("a@x.com")
    seed_doc(
        "Catalog",
        [
            ("Parental leave overview for new parents.", 0, 1),
            ("Order code ZX-9000 ships within two days.", 3, 2),
        ],
        file_type="md",
    )
    # The question vector matches the first chunk; the exact code is only in the second.
    async with client(overrides=overrides(FakeEmbedder(), FakeAnswerer(tokens=["x" * 30]))) as c:
        events = await ask(c, token(), "ZX-9000")
    contents = [p["content"] for p in events[1][1]["passages"]]
    assert any("ZX-9000" in t for t in contents[:2])


async def test_at_most_eight_passages(client: ClientFactory, token: TokenFactory) -> None:
    add_member("a@x.com")
    seed_doc("Big", [(f"parental leave note {i}", 0, i) for i in range(12)])
    async with client(overrides=overrides(FakeEmbedder(), FakeAnswerer(tokens=["y" * 30]))) as c:
        events = await ask(c, token())
    assert len(events[1][1]["passages"]) == 8


async def test_stopword_only_question_is_safe(client: ClientFactory, token: TokenFactory) -> None:
    add_member("a@x.com")
    seed_leave_policy()
    async with client(overrides=overrides(None)) as c:
        events = await ask(c, token(), "the and of")
    assert done(events)["status"] == "exact_word_only"
    assert events[1][1]["passages"] == []


async def test_follow_up_uses_history(client: ClientFactory, token: TokenFactory) -> None:
    add_member("a@x.com")
    seed_leave_policy()
    embedder = FakeEmbedder()
    answerer = FakeAnswerer(tokens=["Employees get 16 weeks of leave [1]."])
    tok = token()
    async with client(overrides=overrides(embedder, answerer)) as c:
        first = await ask(c, tok)
        conv_id = first[0][1]["conversation_id"]
        second = await ask(c, tok, "Can it be split?", conv_id)
        assert second[0][1]["conversation_id"] == conv_id

        history = answerer.calls[1].history
        assert [(t.question, t.answer) for t in history] == [
            (QUESTION, "Employees get 16 weeks of leave [1].")
        ]
        assert embedder.texts[1] == f"{QUESTION}\nCan it be split?"

        detail = (await c.get(f"/conversations/{conv_id}", headers=auth(tok))).json()
        assert [m["question"] for m in detail["messages"]] == [QUESTION, "Can it be split?"]
        listing = (await c.get("/conversations", headers=auth(tok))).json()
        assert [(x["id"], x["message_count"]) for x in listing] == [(conv_id, 2)]


async def test_conversations_are_private_and_deletable(
    client: ClientFactory, token: TokenFactory
) -> None:
    add_member("a@x.com")
    add_member("b@x.com")
    seed_leave_policy()
    tok_a, tok_b = token(email="a@x.com"), token(email="b@x.com")
    answerer = FakeAnswerer(tokens=["z" * 30])
    async with client(overrides=overrides(FakeEmbedder(), answerer)) as c:
        conv_id = (await ask(c, tok_a))[0][1]["conversation_id"]
        url = f"/conversations/{conv_id}"
        assert (await c.get(url, headers=auth(tok_b))).status_code == 404
        assert (await c.delete(url, headers=auth(tok_b))).status_code == 404
        r = await c.post(
            "/ask", json={"question": "hi", "conversation_id": conv_id}, headers=auth(tok_b)
        )
        assert r.status_code == 404
        assert (await c.get("/conversations", headers=auth(tok_b))).json() == []

        assert (await c.delete(url, headers=auth(tok_a))).status_code == 204
        assert (await c.get(url, headers=auth(tok_a))).status_code == 404
        assert sql("select count(*) from messages") == [(0,)]


async def test_not_in_documents_before_the_model(
    client: ClientFactory, token: TokenFactory
) -> None:
    add_member("a@x.com")
    seed_leave_policy()
    answerer = FakeAnswerer(tokens=["should not run"])
    tok = token()
    async with client(overrides=overrides(FakeEmbedder(onehot(5)), answerer)) as c:
        events = await ask(c, tok)
        end = done(events)
        assert end["status"] == "not_in_documents"
        assert events[1][1]["passages"]  # closest passages still shown
        assert end["remaining_answers"] == 30
        assert await remaining(c, tok) == 30
    assert answerer.calls == []


async def test_not_in_documents_with_empty_library(
    client: ClientFactory, token: TokenFactory
) -> None:
    add_member("a@x.com")
    async with client(overrides=overrides(FakeEmbedder(), FakeAnswerer(tokens=["x"]))) as c:
        events = await ask(c, token())
    assert done(events)["status"] == "not_in_documents"
    assert events[1][1]["passages"] == []


async def test_model_refusal_is_not_streamed(client: ClientFactory, token: TokenFactory) -> None:
    add_member("a@x.com")
    seed_leave_policy()
    answerer = FakeAnswerer(tokens=["Not in ", "the documents."])
    tok = token()
    async with client(overrides=overrides(FakeEmbedder(), answerer)) as c:
        events = await ask(c, tok)
        assert not [e for e, _ in events if e == "token"]
        end = done(events)
        assert end["status"] == "not_in_documents"
        assert end["remaining_answers"] == 29  # the model was called


@pytest.mark.parametrize("error", [ProviderQuotaError(), ProviderUnavailableError()])
async def test_falls_back_to_groq(
    client: ClientFactory, token: TokenFactory, error: Exception
) -> None:
    add_member("a@x.com")
    seed_leave_policy()
    gemini = FakeAnswerer(error=error)
    groq = FakeAnswerer(provider_key="groq", tokens=["Sixteen weeks of leave apply [1]."])
    async with client(overrides=overrides(FakeEmbedder(), gemini, groq)) as c:
        events = await ask(c, token())
    assert done(events)["status"] == "answered"
    assert len(groq.calls) == 1


async def test_answers_unavailable_notices(client: ClientFactory, token: TokenFactory) -> None:
    add_member("a@x.com")
    seed_leave_policy()
    tok = token()
    quota = [
        FakeAnswerer(error=ProviderQuotaError()),
        FakeAnswerer("groq", error=ProviderQuotaError()),
    ]
    outage = [FakeAnswerer(error=ProviderUnavailableError())]
    async with client(overrides=overrides(FakeEmbedder(), *quota)) as c:
        events = await ask(c, tok)
        end = done(events)
        assert end["status"] == "answers_unavailable"
        assert end["notice"] == (
            "Answers are unavailable until 00:00 PT. Showing matching passages only."
        )
        assert events[1][1]["passages"]
        assert await remaining(c, tok) == 30
    async with client(overrides=overrides(FakeEmbedder(), *outage)) as c:
        end = done(await ask(c, tok))
    assert end["notice"] == "Answers are unavailable right now. Showing matching passages only."


async def test_provider_daily_quota_skips_provider(
    client: ClientFactory, token: TokenFactory
) -> None:
    add_member("a@x.com")
    seed_leave_policy()
    sql(
        "insert into usage (usage_date, scope, key, count) values (:d, 'provider', 'gemini', 500)",
        d=pt_today(),
    )
    gemini = FakeAnswerer(tokens=["never used " * 5])
    async with client(overrides=overrides(FakeEmbedder(), gemini)) as c:
        end = done(await ask(c, token()))
    assert end["status"] == "answers_unavailable"
    assert gemini.calls == []


@pytest.mark.parametrize("role", ["member", "admin", "superadmin"])
async def test_daily_limit_applies_to_every_role(
    client: ClientFactory, token: TokenFactory, role: str
) -> None:
    add_member("a@x.com", role)
    seed_leave_policy()
    answerer = FakeAnswerer(tokens=["w" * 30])
    tok = token()
    async with client(overrides=overrides(FakeEmbedder(), answerer)) as c:
        me = (await c.get("/me", headers=auth(tok))).json()
        sql(
            "insert into usage (usage_date, scope, key, count) values (:d, 'member', :k, 30)",
            d=pt_today(),
            k=me["id"],
        )
        events = await ask(c, tok)
        end = done(events)
        assert end["status"] == "daily_limit_reached"
        assert end["notice"] == (
            "Daily question limit reached; resets at 00:00 PT. Showing matching passages only."
        )
        assert end["remaining_answers"] == 0
        assert events[1][1]["passages"]
    assert answerer.calls == []


@pytest.mark.parametrize(
    "embedder",
    [FakeEmbedder(error=ProviderQuotaError()), FakeEmbedder(error=ProviderUnavailableError())],
)
async def test_exact_word_only_when_embeddings_fail(
    client: ClientFactory, token: TokenFactory, embedder: FakeEmbedder
) -> None:
    add_member("a@x.com")
    seed_leave_policy()
    answerer = FakeAnswerer(tokens=["v" * 30])
    tok = token()
    async with client(overrides=overrides(embedder, answerer)) as c:
        events = await ask(c, tok)
        end = done(events)
        assert end["status"] == "exact_word_only"
        assert end["notice"] == (
            "Search by meaning is unavailable until 00:00 PT. Exact-word search only."
        )
        assert events[1][1]["passages"]
        assert await remaining(c, tok) == 30
    assert answerer.calls == []


async def test_exact_word_only_when_embedding_quota_used(
    client: ClientFactory, token: TokenFactory
) -> None:
    add_member("a@x.com")
    seed_leave_policy()
    sql(
        "insert into usage (usage_date, scope, key, count) "
        "values (:d, 'provider', 'gemini_embed', 1000)",
        d=pt_today(),
    )
    embedder = FakeEmbedder()
    async with client(overrides=overrides(embedder, FakeAnswerer(tokens=["u" * 30]))) as c:
        end = done(await ask(c, token()))
    assert end["status"] == "exact_word_only"
    assert embedder.texts == []


async def test_document_file_link(client: ClientFactory, token: TokenFactory) -> None:
    add_member("a@x.com")
    doc_id = seed_leave_policy()
    tok = token()
    async with client(overrides={get_storage_client: lambda: FakeStorage()}) as c:
        r = await c.get(f"/documents/{doc_id}/file", headers=auth(tok))
        assert r.status_code == 200
        assert r.json() == {
            "url": "https://files.example.test/Parental Leave Policy.pdf?sig=1",
            "file_type": "pdf",
            "title": "Parental Leave Policy",
        }
        missing = await c.get(f"/documents/{uuid.uuid4()}/file", headers=auth(tok))
        assert missing.status_code == 404
    for storage in (None, FakeStorage(fail=True)):
        async with client(overrides={get_storage_client: lambda s=storage: s}) as c:
            r = await c.get(f"/documents/{doc_id}/file", headers=auth(tok))
        assert r.status_code == 503


async def test_logs_never_hold_content(client: ClientFactory, token: TokenFactory) -> None:
    add_member("a@x.com")
    seed_leave_policy()
    records: list[str] = []

    class Capture(logging.Handler):
        def emit(self, record: logging.LogRecord) -> None:
            records.append(
                record.getMessage() + json.dumps(getattr(record, "fields", {}), default=str)
            )

    handler = Capture(level=logging.DEBUG)
    answerer = FakeAnswerer(tokens=["Employees get 16 weeks of paid leave [1]."])
    async with client(overrides=overrides(FakeEmbedder(), answerer)) as c:
        logging.getLogger("ask_docs").addHandler(handler)
        try:
            await ask(c, token())
        finally:
            logging.getLogger("ask_docs").removeHandler(handler)
    assert records
    blob = "\n".join(records)
    for secret in ("parental leave", "weeks of paid", "Employees get", "16 weeks"):
        assert secret.lower() not in blob.lower()


def test_extract_citations_orders_and_dedupes() -> None:
    passages = [
        PassageOut(
            id=str(i),
            index=i,
            document_id="d",
            title="T",
            file_type="pdf",
            page_number=i,
            heading=None,
            content="c",
        )
        for i in (1, 2, 3)
    ]
    cites = extract_citations("B [2] then A [1] and [2] again, bad [0] [4]", passages)
    assert [c.index for c in cites] == [2, 1]


def test_rate_limiter_window() -> None:
    limiter = MinuteRateLimiter()
    assert limiter.try_acquire("k", 2)
    assert limiter.try_acquire("k", 2)
    assert not limiter.try_acquire("k", 2)
    assert limiter.try_acquire("other", 2)
