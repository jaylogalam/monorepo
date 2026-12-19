import io
import json
import logging
import uuid
from collections.abc import AsyncIterator, Sequence
from contextlib import asynccontextmanager
from typing import Any

import docx
import pytest
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject

from ask_docs.ask.providers import ProviderQuotaError
from ask_docs.ask.quota import MinuteRateLimiter
from ask_docs.ask.router import get_answer_providers, get_embedding_provider
from ask_docs.core.config import Settings, get_settings
from ask_docs.core.db import make_engine, make_sessionmaker
from ask_docs.documents.parser import MAX_CHUNK_CHARS, DocumentParseError, parse_document
from ask_docs.documents.storage import get_storage_client
from ask_docs.documents.worker import IndexingWorker
from tests.conftest import ClientFactory, TokenFactory
from tests.fakes import FakeAnswerer, FakeEmbedder, FakeStorage, onehot
from tests.test_ask import add_member, ask, auth, seed_doc, sql


def _make_pdf(pages: list[str]) -> bytes:
    writer = PdfWriter()
    for text in pages:
        page = writer.add_blank_page(width=200, height=200)
        font = DictionaryObject(
            {
                NameObject("/Type"): NameObject("/Font"),
                NameObject("/Subtype"): NameObject("/Type1"),
                NameObject("/BaseFont"): NameObject("/Helvetica"),
            }
        )
        page[NameObject("/Resources")] = DictionaryObject(
            {NameObject("/Font"): DictionaryObject({NameObject("/F1"): font})}
        )
        escaped = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        stream = DecodedStreamObject()
        stream.set_data(f"BT /F1 12 Tf 20 150 Td ({escaped}) Tj ET".encode("latin-1"))
        page[NameObject("/Contents")] = writer._add_object(stream)
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()


def _make_blank_pdf() -> bytes:
    writer = PdfWriter()
    writer.add_blank_page(width=200, height=200)
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()


def _make_docx(
    sections: list[tuple[str | None, str]],
    table_rows: list[list[str]] | None = None,
) -> bytes:
    doc = docx.Document()
    for heading, body in sections:
        if heading:
            doc.add_heading(heading, level=1)
        if body:
            doc.add_paragraph(body)
    if table_rows:
        table = doc.add_table(rows=len(table_rows), cols=len(table_rows[0]))
        for r_idx, row in enumerate(table_rows):
            for c_idx, val in enumerate(row):
                table.cell(r_idx, c_idx).text = val
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


@asynccontextmanager
async def _worker_ctx(
    storage: FakeStorage | None,
    embedder: Any = None,
    settings_overrides: dict[str, Any] | None = None,
) -> AsyncIterator[IndexingWorker]:
    base = get_settings().model_dump()
    if settings_overrides:
        base.update(settings_overrides)
    settings = Settings(**base)
    engine = make_engine(settings.database_url)
    try:
        worker = IndexingWorker(
            make_sessionmaker(engine),
            settings,
            MinuteRateLimiter(),
            storage=storage,
            embedder=embedder,
        )
        yield worker
    finally:
        await engine.dispose()


class _QuotaAfterFirstBatchEmbedder:
    def __init__(self) -> None:
        self.calls: list[list[str]] = []

    async def embed_query(self, text: str) -> list[float]:
        return onehot(0)

    async def embed_documents(self, texts: Sequence[str]) -> list[list[float]]:
        self.calls.append(list(texts))
        if len(self.calls) >= 2:
            raise ProviderQuotaError()
        return [onehot(0) for _ in texts]


# --- Parser & chunking unit tests ---


def test_parse_pdf_multipage_and_errors() -> None:
    parsed = parse_document(_make_pdf(["First page policy.", "Second page details."]), "pdf")
    assert parsed.page_count == 2
    assert len(parsed.chunks) == 2
    assert parsed.chunks[0].page_number == 1
    assert parsed.chunks[0].heading is None
    assert "First page policy." in parsed.chunks[0].content
    assert parsed.chunks[1].page_number == 2

    with pytest.raises(DocumentParseError, match="scanned PDFs aren't supported"):
        parse_document(_make_blank_pdf(), "pdf")

    with pytest.raises(DocumentParseError, match="couldn't be read"):
        parse_document(b"not a pdf", "pdf")


def test_parse_docx_headings_tables_and_errors() -> None:
    raw = _make_docx(
        [("Parental Leave", "Employees receive 16 weeks."), ("Expenses", "Submit receipts.")],
        table_rows=[["Tier", "Limit"], ["Domestic", "$275"]],
    )
    parsed = parse_document(raw, "docx")
    assert parsed.page_count is None
    assert [c.heading for c in parsed.chunks] == ["Parental Leave", "Expenses"]
    assert "Tier | Limit" in parsed.chunks[1].content
    assert "Domestic | $275" in parsed.chunks[1].content

    with pytest.raises(DocumentParseError):
        parse_document(b"not a docx", "docx")

    empty_doc = docx.Document()
    buf = io.BytesIO()
    empty_doc.save(buf)
    with pytest.raises(DocumentParseError, match="no text"):
        parse_document(buf.getvalue(), "docx")


def test_parse_markdown_ignores_fenced_headings() -> None:
    md = b"# Intro\nWelcome.\n```bash\n# not a heading\necho hi\n```\n## Rules\nFollow rules.\n"
    parsed = parse_document(md, "md")
    assert parsed.page_count is None
    assert [c.heading for c in parsed.chunks] == ["Intro", "Rules"]
    assert "# not a heading" in parsed.chunks[0].content


def test_parse_txt_splits_oversized_and_rejects_blank() -> None:
    p1 = ("Alpha sentence. " * 95).strip()
    p2 = ("Beta sentence. " * 95).strip()
    parsed = parse_document(f"{p1}\n\n{p2}".encode(), "txt")
    assert parsed.page_count is None
    assert len(parsed.chunks) >= 2
    assert [c.chunk_index for c in parsed.chunks] == list(range(len(parsed.chunks)))
    assert all(len(c.content) <= MAX_CHUNK_CHARS for c in parsed.chunks)
    assert "Alpha sentence." in parsed.chunks[1].content  # tail overlap preserved

    with pytest.raises(DocumentParseError, match="no text"):
        parse_document(b"   \n\n\t ", "txt")


# --- HTTP API auth, validation & state guard tests ---


async def test_documents_endpoints_auth_and_rbac(
    client: ClientFactory, token: TokenFactory
) -> None:
    add_member("member@x.com", "member")
    add_member("admin@x.com", "admin")
    doc_id = uuid.uuid4()
    file_payload = {"files": {"file": ("a.txt", b"hello", "text/plain")}}
    routes: list[tuple[str, str, dict[str, Any] | None]] = [
        ("GET", "/documents", None),
        ("POST", "/documents", file_payload),
        ("POST", f"/documents/{doc_id}/replace", file_payload),
        ("POST", f"/documents/{doc_id}/retry", None),
        ("DELETE", f"/documents/{doc_id}", None),
    ]
    storage = FakeStorage()
    async with client(overrides={get_storage_client: lambda: storage}, run_worker=False) as c:
        for method, path, kwargs in routes:
            kw = kwargs or {}
            assert (await c.request(method, path, **kw)).status_code == 401
            assert (
                await c.request(method, path, headers=auth(token(email="stranger@x.com")), **kw)
            ).status_code == 403

        m_tok = token(email="member@x.com")
        assert (await c.get("/documents", headers=auth(m_tok))).status_code == 200
        for method, path, kwargs in routes[1:]:
            kw = kwargs or {}
            r = await c.request(method, path, headers=auth(m_tok), **kw)
            assert r.status_code == 403
            assert r.json()["detail"] == "Admin access required"


async def test_upload_validation_and_list(client: ClientFactory, token: TokenFactory) -> None:
    add_member("admin@x.com", "admin")
    tok = token(email="admin@x.com")
    storage = FakeStorage()

    async with client(
        overrides={get_storage_client: lambda: storage},
        settings_overrides={"max_upload_bytes": 50, "max_documents": 1},
        run_worker=False,
    ) as c:
        bad_ext = await c.post(
            "/documents",
            files={"file": ("malware.exe", b"abc", "application/octet-stream")},
            headers=auth(tok),
        )
        assert bad_ext.status_code == 400
        assert bad_ext.json()["detail"] == "Unsupported type · Use PDF, DOCX, TXT, or MD"

        empty = await c.post(
            "/documents",
            files={"file": ("empty.txt", b"", "text/plain")},
            headers=auth(tok),
        )
        assert empty.status_code == 400
        assert empty.json()["detail"] == "File is empty"

        big = await c.post(
            "/documents",
            files={"file": ("big.txt", b"x" * 51, "text/plain")},
            headers=auth(tok),
        )
        assert big.status_code == 413
        assert big.json()["detail"] == "Files must be 20 MB or smaller"

        created = await c.post(
            "/documents",
            files={"file": ("handbook.txt", b"Company policy.", "text/plain")},
            headers=auth(tok),
        )
        assert created.status_code == 201
        body = created.json()
        assert body["title"] == "handbook.txt"
        assert body["file_type"] == "txt"
        assert body["status"] == "queued"
        assert len(storage.objects) == 1

        listing = await c.get("/documents", headers=auth(tok))
        assert listing.status_code == 200
        assert listing.headers["cache-control"] == "no-store"
        list_body = listing.json()
        assert list_body["total"] == 1
        assert list_body["max_documents"] == 1
        assert list_body["active_indexing"] is True

        full = await c.post(
            "/documents",
            files={"file": ("second.txt", b"Another doc.", "text/plain")},
            headers=auth(tok),
        )
        assert full.status_code == 409
        assert full.json()["detail"] == "The library is full (1 documents)"

    async with client(overrides={get_storage_client: lambda: storage}, run_worker=False) as c:
        dup = await c.post(
            "/documents",
            files={"file": ("renamed.txt", b"Company policy.", "text/plain")},
            headers=auth(tok),
        )
        assert dup.status_code == 409
        assert dup.json()["detail"] == "Already uploaded as handbook.txt"

    for broken_storage in (None, FakeStorage(fail=True)):
        async with client(
            overrides={get_storage_client: lambda s=broken_storage: s}, run_worker=False
        ) as c:
            r = await c.post(
                "/documents",
                files={"file": ("a.txt", b"ok", "text/plain")},
                headers=auth(tok),
            )
            assert r.status_code == 503


async def test_replace_retry_and_delete_state_guards(
    client: ClientFactory, token: TokenFactory
) -> None:
    add_member("admin@x.com", "admin")
    tok = token(email="admin@x.com")
    storage = FakeStorage()
    storage.objects["ready.pdf"] = b"old-bytes"
    ready_id = seed_doc("ready.pdf", [("Existing passage", 0, 1)], status="ready")
    queued_id = seed_doc("queued.txt", [], file_type="txt", status="queued")
    failed_id = seed_doc("failed.txt", [], file_type="txt", status="failed")

    async with client(overrides={get_storage_client: lambda: storage}, run_worker=False) as c:
        missing = uuid.uuid4()
        assert (
            await c.post(
                f"/documents/{missing}/replace",
                files={"file": ("n.txt", b"new", "text/plain")},
                headers=auth(tok),
            )
        ).status_code == 404
        assert (
            await c.post(
                f"/documents/{queued_id}/replace",
                files={"file": ("n.txt", b"new", "text/plain")},
                headers=auth(tok),
            )
        ).status_code == 409

        replacing = await c.post(
            f"/documents/{ready_id}/replace",
            files={"file": ("updated.md", b"# Updated\nNew text", "text/markdown")},
            headers=auth(tok),
        )
        assert replacing.status_code == 202
        assert replacing.json()["status"] == "replacing"

        second_replace = await c.post(
            f"/documents/{ready_id}/replace",
            files={"file": ("other.md", b"# Other", "text/markdown")},
            headers=auth(tok),
        )
        assert second_replace.status_code == 409
        assert second_replace.json()["detail"] == "This document is already being replaced"

        delete_while_replacing = await c.delete(f"/documents/{ready_id}", headers=auth(tok))
        assert delete_while_replacing.status_code == 409
        assert (
            delete_while_replacing.json()["detail"]
            == "Cannot delete while a replacement is in progress"
        )

        assert (await c.post(f"/documents/{missing}/retry", headers=auth(tok))).status_code == 404
        assert (await c.post(f"/documents/{queued_id}/retry", headers=auth(tok))).status_code == 409

        retried = await c.post(f"/documents/{failed_id}/retry", headers=auth(tok))
        assert retried.status_code == 202
        assert retried.json()["status"] == "queued"
        assert retried.json()["error_reason"] is None

        assert (await c.delete(f"/documents/{missing}", headers=auth(tok))).status_code == 404

        ready_to_del = seed_doc("del.txt", [("Bye", 0, None)], file_type="txt", status="ready")
        storage.objects["del.txt.txt"] = b"x"
        deleted = await c.delete(f"/documents/{ready_to_del}", headers=auth(tok))
        assert deleted.status_code == 204
        assert sql(
            "SELECT count(*) FROM documents WHERE id = CAST(:id AS uuid)", id=ready_to_del
        ) == [(0,)]
        assert sql(
            "SELECT count(*) FROM chunks WHERE document_id = CAST(:id AS uuid)", id=ready_to_del
        ) == [(0,)]


# --- IndexingWorker + Ask integration tests ---


async def test_worker_happy_path_pdf_and_ask(client: ClientFactory, token: TokenFactory) -> None:
    add_member("admin@x.com", "admin")
    tok = token(email="admin@x.com")
    storage = FakeStorage()
    pdf_bytes = _make_pdf(
        [
            "Full-time staff get 16 weeks of parental leave.",
            "Leave must be taken within 12 months.",
        ]
    )

    async with client(
        overrides={
            get_storage_client: lambda: storage,
            get_embedding_provider: lambda: FakeEmbedder(),
            get_answer_providers: lambda: [FakeAnswerer(tokens=["Staff get 16 weeks [1]."])],
        },
        run_worker=False,
    ) as c:
        up = await c.post(
            "/documents",
            files={"file": ("leave.pdf", pdf_bytes, "application/pdf")},
            headers=auth(tok),
        )
        assert up.status_code == 201
        doc_id = up.json()["id"]

        async with _worker_ctx(storage, embedder=FakeEmbedder()) as worker:
            assert await worker.process_next() is True

        docs = (await c.get("/documents", headers=auth(tok))).json()
        assert docs["active_indexing"] is False
        assert docs["documents"][0]["status"] == "ready"
        assert docs["documents"][0]["page_count"] == 2

        rows = sql(
            "SELECT is_active, embedding IS NOT NULL, page_number FROM chunks "
            "WHERE document_id = CAST(:id AS uuid) ORDER BY chunk_index",
            id=doc_id,
        )
        assert rows == [(True, True, 1), (True, True, 2)]

        events = await ask(c, tok, "parental leave")
        passages = events[1][1]["passages"]
        assert len(passages) == 2
        assert all(p["document_id"] == doc_id for p in passages)
        assert {p["page_number"] for p in passages} == {1, 2}


async def test_worker_fts_only_without_embedder(client: ClientFactory, token: TokenFactory) -> None:
    add_member("admin@x.com", "admin")
    tok = token(email="admin@x.com")
    storage = FakeStorage()

    async with client(
        overrides={
            get_storage_client: lambda: storage,
            get_embedding_provider: lambda: None,
        },
        run_worker=False,
    ) as c:
        up = await c.post(
            "/documents",
            files={"file": ("codes.txt", b"Order code ZX-9000 ships in two days.", "text/plain")},
            headers=auth(tok),
        )
        doc_id = up.json()["id"]

        async with _worker_ctx(storage, embedder=None) as worker:
            assert await worker.process_next() is True

        assert sql(
            "SELECT is_active, embedding IS NULL FROM chunks WHERE document_id = CAST(:id AS uuid)",
            id=doc_id,
        ) == [(True, True)]

        events = await ask(c, tok, "ZX-9000")
        assert events[-1][1]["status"] == "exact_word_only"
        assert "ZX-9000" in events[1][1]["passages"][0]["content"]


async def test_worker_parse_failure_and_retry(client: ClientFactory, token: TokenFactory) -> None:
    add_member("admin@x.com", "admin")
    tok = token(email="admin@x.com")
    storage = FakeStorage()

    async with client(overrides={get_storage_client: lambda: storage}, run_worker=False) as c:
        bad = await c.post(
            "/documents",
            files={"file": ("scan.pdf", _make_blank_pdf(), "application/pdf")},
            headers=auth(tok),
        )
        bad_id = bad.json()["id"]

        async with _worker_ctx(storage, embedder=FakeEmbedder()) as worker:
            assert await worker.process_next() is True

        docs = (await c.get("/documents", headers=auth(tok))).json()["documents"]
        bad_doc = next(d for d in docs if d["id"] == bad_id)
        assert bad_doc["status"] == "failed"
        assert bad_doc["error_reason"] == "This PDF has no text; scanned PDFs aren't supported"
        assert sql(
            "SELECT count(*) FROM chunks WHERE document_id = CAST(:id AS uuid)", id=bad_id
        ) == [(0,)]

        up = await c.post(
            "/documents",
            files={"file": ("policy.txt", b"Retryable content.", "text/plain")},
            headers=auth(tok),
        )
        doc_id = up.json()["id"]
        storage.fail = True
        async with _worker_ctx(storage, embedder=FakeEmbedder()) as worker:
            assert await worker.process_next() is True
        docs = (await c.get("/documents", headers=auth(tok))).json()["documents"]
        assert next(d for d in docs if d["id"] == doc_id)["status"] == "failed"

        storage.fail = False
        retry_res = await c.post(f"/documents/{doc_id}/retry", headers=auth(tok))
        assert retry_res.status_code == 202
        async with _worker_ctx(storage, embedder=FakeEmbedder()) as worker:
            assert await worker.process_next() is True
        docs = (await c.get("/documents", headers=auth(tok))).json()["documents"]
        assert next(d for d in docs if d["id"] == doc_id)["status"] == "ready"


async def test_worker_resumes_after_quota_wait(client: ClientFactory, token: TokenFactory) -> None:
    add_member("admin@x.com", "admin")
    tok = token(email="admin@x.com")
    storage = FakeStorage()
    big_text = ("Alpha sentence. " * 95).strip() + "\n\n" + ("Beta sentence. " * 95).strip()

    async with client(overrides={get_storage_client: lambda: storage}, run_worker=False) as c:
        up = await c.post(
            "/documents",
            files={"file": ("long.txt", big_text.encode(), "text/plain")},
            headers=auth(tok),
        )
        doc_id = up.json()["id"]

        flaky = _QuotaAfterFirstBatchEmbedder()
        async with _worker_ctx(
            storage, embedder=flaky, settings_overrides={"embed_batch_size": 1}
        ) as worker:
            assert await worker.process_next() is True

        doc_row = sql("SELECT status FROM documents WHERE id = CAST(:id AS uuid)", id=doc_id)[0]
        assert doc_row == ("waiting_for_quota",)
        job_row = sql(
            "SELECT status, embedded_chunks, total_chunks, resume_after IS NOT NULL "
            "FROM indexing_jobs WHERE document_id = CAST(:id AS uuid)",
            id=doc_id,
        )[0]
        job_status, embedded, total, has_resume = job_row
        assert job_status == "waiting_for_quota"
        assert embedded == 1
        assert total >= 2
        assert has_resume is True

        chunk_flags = sql(
            "SELECT embedding IS NOT NULL FROM chunks "
            "WHERE document_id = CAST(:id AS uuid) ORDER BY chunk_index",
            id=doc_id,
        )
        assert chunk_flags[0] == (True,)
        assert chunk_flags[1] == (False,)

        sql(
            "UPDATE indexing_jobs SET resume_after = now() - interval '1 minute' "
            "WHERE document_id = CAST(:id AS uuid)",
            id=doc_id,
        )
        resumed_embedder = FakeEmbedder()
        async with _worker_ctx(
            storage, embedder=resumed_embedder, settings_overrides={"embed_batch_size": 1}
        ) as worker:
            assert await worker.process_next() is True

        assert len(resumed_embedder.texts) == total - 1
        assert sql("SELECT status FROM documents WHERE id = CAST(:id AS uuid)", id=doc_id) == [
            ("ready",)
        ]
        assert sql(
            "SELECT status, embedded_chunks FROM indexing_jobs "
            "WHERE document_id = CAST(:id AS uuid)",
            id=doc_id,
        ) == [("done", total)]


async def test_worker_atomic_replace_and_failed_replace_preserves_old(
    client: ClientFactory, token: TokenFactory
) -> None:
    add_member("admin@x.com", "admin")
    tok = token(email="admin@x.com")
    storage = FakeStorage()

    async with client(
        overrides={
            get_storage_client: lambda: storage,
            get_embedding_provider: lambda: FakeEmbedder(),
            get_answer_providers: lambda: [FakeAnswerer(tokens=["Policy rule [1]."])],
        },
        run_worker=False,
    ) as c:
        up = await c.post(
            "/documents",
            files={"file": ("v1.txt", b"Alpha leave rule applies.", "text/plain")},
            headers=auth(tok),
        )
        doc_id = up.json()["id"]
        async with _worker_ctx(storage, embedder=FakeEmbedder()) as worker:
            await worker.process_next()

        old_key = sql("SELECT storage_key FROM documents WHERE id = CAST(:id AS uuid)", id=doc_id)[
            0
        ][0]
        assert old_key in storage.objects

        rep = await c.post(
            f"/documents/{doc_id}/replace",
            files={"file": ("v2.md", b"# Policy\nBeta travel rule applies.", "text/markdown")},
            headers=auth(tok),
        )
        assert rep.status_code == 202

        # Old chunks remain searchable while replacement is in flight.
        mid_docs = (await c.get("/documents", headers=auth(tok))).json()["documents"][0]
        assert mid_docs["status"] == "replacing"
        mid_events = await ask(c, tok, "Alpha")
        assert "Alpha leave rule" in mid_events[1][1]["passages"][0]["content"]

        async with _worker_ctx(storage, embedder=FakeEmbedder()) as worker:
            assert await worker.process_next() is True

        updated = (await c.get("/documents", headers=auth(tok))).json()["documents"][0]
        assert updated["title"] == "v2.md"
        assert updated["file_type"] == "md"
        assert updated["status"] == "ready"
        assert updated["page_count"] is None
        new_key = sql("SELECT storage_key FROM documents WHERE id = CAST(:id AS uuid)", id=doc_id)[
            0
        ][0]
        assert old_key not in storage.objects
        assert new_key in storage.objects

        after_events = await ask(c, tok, "Beta")
        contents = [p["content"] for p in after_events[1][1]["passages"]]
        assert any("Beta travel rule" in item for item in contents)
        assert all("Alpha leave rule" not in item for item in contents)

        # Failed replacement preserves v2 and cleans up the failed staging object.
        bad_rep = await c.post(
            f"/documents/{doc_id}/replace",
            files={"file": ("broken.pdf", _make_blank_pdf(), "application/pdf")},
            headers=auth(tok),
        )
        assert bad_rep.status_code == 202
        staging_key = sql(
            "SELECT storage_key FROM indexing_jobs WHERE document_id = CAST(:id AS uuid) "
            "AND status = 'queued'",
            id=doc_id,
        )[0][0]
        assert staging_key in storage.objects

        async with _worker_ctx(storage, embedder=FakeEmbedder()) as worker:
            assert await worker.process_next() is True

        preserved = (await c.get("/documents", headers=auth(tok))).json()["documents"][0]
        assert preserved["status"] == "ready"
        assert preserved["title"] == "v2.md"
        assert preserved["last_replacement_error"] is not None
        assert (
            preserved["last_replacement_error"]["reason"]
            == "This PDF has no text; scanned PDFs aren't supported"
        )
        assert staging_key not in storage.objects
        assert new_key in storage.objects


async def test_worker_logs_never_hold_document_text(
    client: ClientFactory, token: TokenFactory
) -> None:
    add_member("admin@x.com", "admin")
    tok = token(email="admin@x.com")
    storage = FakeStorage()
    secret_phrase = "CONFIDENTIAL_PROJECT_ORION_9981"

    records: list[str] = []

    class Capture(logging.Handler):
        def emit(self, record: logging.LogRecord) -> None:
            records.append(
                record.getMessage() + json.dumps(getattr(record, "fields", {}), default=str)
            )

    handler = Capture(level=logging.DEBUG)
    logging.getLogger("ask_docs").addHandler(handler)
    try:
        async with client(overrides={get_storage_client: lambda: storage}, run_worker=False) as c:
            await c.post(
                "/documents",
                files={"file": ("secret.txt", f"Body: {secret_phrase}.".encode(), "text/plain")},
                headers=auth(tok),
            )
            async with _worker_ctx(storage, embedder=FakeEmbedder()) as worker:
                await worker.process_next()
    finally:
        logging.getLogger("ask_docs").removeHandler(handler)

    assert records
    blob = "\n".join(records)
    assert secret_phrase not in blob
