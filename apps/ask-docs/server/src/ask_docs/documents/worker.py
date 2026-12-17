import asyncio
import contextlib
import logging
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from ask_docs.ask.providers import (
    EmbeddingProvider,
    GeminiEmbeddingProvider,
    ProviderQuotaError,
    ProviderUnavailableError,
)
from ask_docs.ask.quota import PT_TZ, MinuteRateLimiter, get_usage_count, try_consume_daily_quota
from ask_docs.core.config import Settings
from ask_docs.documents.models import Document, IndexingJob
from ask_docs.documents.parser import DocumentParseError, parse_document
from ask_docs.documents.storage import StorageClient, build_storage_client

logger = logging.getLogger("ask_docs.worker")

IDLE_POLL_SECONDS = 30.0
RPM_WAIT_SECONDS = 2.0


def next_pt_midnight(now: datetime | None = None) -> datetime:
    current = (now or datetime.now(UTC)).astimezone(PT_TZ)
    return (
        (current + timedelta(days=1))
        .replace(hour=0, minute=0, second=5, microsecond=0)
        .astimezone(UTC)
    )


def _log_job(
    job_id: uuid.UUID,
    document_id: uuid.UUID,
    kind: str,
    state: str,
    batch_count: int | None = None,
    error_kind: str | None = None,
) -> None:
    # Never log document text, file bytes, or chunk content (NFR-10).
    fields: dict[str, object] = {
        "job_id": str(job_id),
        "document_id": str(document_id),
        "kind": kind,
        "state": state,
    }
    if batch_count is not None:
        fields["batch_count"] = batch_count
    if error_kind is not None:
        fields["error_kind"] = error_kind
    logger.info("job_event", extra={"fields": fields})


class IndexingWorker:
    def __init__(
        self,
        sessionmaker: async_sessionmaker[AsyncSession],
        settings: Settings,
        limiter: MinuteRateLimiter,
        storage: StorageClient | None = None,
        embedder: EmbeddingProvider | None = None,
    ) -> None:
        self._sessionmaker = sessionmaker
        self._settings = settings
        self._limiter = limiter
        self._storage = storage if storage is not None else build_storage_client(settings)
        self._embedder = (
            embedder
            if embedder is not None
            else (GeminiEmbeddingProvider(settings) if settings.gemini_api_key else None)
        )
        self._wake = asyncio.Event()
        self._task: asyncio.Task[None] | None = None
        self._stopped = False

    def start(self) -> None:
        if self._task is None:
            self._stopped = False
            self._task = asyncio.create_task(self._loop(), name="ask_docs_indexing_worker")

    async def stop(self) -> None:
        self._stopped = True
        self._wake.set()
        if self._task is not None:
            self._task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await self._task
            self._task = None

    def notify(self) -> None:
        self._wake.set()

    async def _loop(self) -> None:
        while not self._stopped:
            try:
                worked = await self.process_next()
                if worked:
                    continue
            except asyncio.CancelledError:
                raise
            except Exception:
                logger.exception("worker_loop_error")
            self._wake.clear()
            with contextlib.suppress(TimeoutError):
                await asyncio.wait_for(self._wake.wait(), timeout=IDLE_POLL_SECONDS)

    async def process_next(self) -> bool:
        async with self._sessionmaker() as session:
            row = await session.execute(
                text(
                    """
                    SELECT id
                    FROM indexing_jobs
                    WHERE status IN ('indexing', 'queued')
                       OR (status = 'waiting_for_quota'
                           AND (resume_after IS NULL OR resume_after <= now()))
                    ORDER BY created_at ASC
                    LIMIT 1
                    """
                )
            )
            job_id = row.scalar()
            if job_id is None:
                return False

        await self._run_job(job_id)
        return True

    async def _run_job(self, job_id: uuid.UUID) -> None:
        async with self._sessionmaker() as session:
            job = await session.get(IndexingJob, job_id)
            if job is None or job.status in ("done", "failed"):
                return
            doc = await session.get(Document, job.document_id)
            if doc is None:
                return

            job.status = "indexing"
            job.resume_after = None
            job.updated_at = datetime.now(UTC)
            if job.kind == "index":
                doc.status = "indexing"
                doc.error_reason = None
                doc.updated_at = datetime.now(UTC)
            await session.commit()
            _log_job(job.id, job.document_id, job.kind, "indexing")

            existing_count_row = await session.execute(
                text("SELECT count(*) FROM chunks WHERE job_id = :jid"),
                {"jid": job.id},
            )
            existing_chunks = int(existing_count_row.scalar() or 0)

        if existing_chunks == 0:
            ok = await self._parse_and_stage_chunks(job_id)
            if not ok:
                return

        if self._embedder is not None:
            ok = await self._embed_pending_chunks(job_id, self._embedder)
            if not ok:
                return

        await self._finalize_job(job_id)

    async def _parse_and_stage_chunks(self, job_id: uuid.UUID) -> bool:
        async with self._sessionmaker() as session:
            job = await session.get(IndexingJob, job_id)
            if job is None:
                return False
            storage_key = job.storage_key
            file_type = job.file_type

        if self._storage is None:
            await self._fail_job(
                job_id, "Storage is not configured", error_kind="storage_unconfigured"
            )
            return False

        try:
            data = await asyncio.to_thread(self._storage.get_bytes, storage_key)
        except Exception:
            await self._fail_job(
                job_id, "Couldn't read the uploaded file from storage", error_kind="storage_read"
            )
            return False

        try:
            parsed = await asyncio.to_thread(parse_document, data, file_type)
        except DocumentParseError as exc:
            await self._fail_job(job_id, str(exc), error_kind="parse_error")
            return False

        async with self._sessionmaker() as session:
            job = await session.get(IndexingJob, job_id)
            if job is None:
                return False
            doc = await session.get(Document, job.document_id)
            if doc is None:
                return False

            for chunk in parsed.chunks:
                await session.execute(
                    text(
                        """
                        INSERT INTO chunks (
                            document_id, job_id, chunk_index, content,
                            page_number, heading, is_active
                        )
                        VALUES (
                            :document_id, :job_id, :chunk_index, :content,
                            :page_number, :heading, false
                        )
                        """
                    ),
                    {
                        "document_id": job.document_id,
                        "job_id": job.id,
                        "chunk_index": chunk.chunk_index,
                        "content": chunk.content,
                        "page_number": chunk.page_number,
                        "heading": chunk.heading,
                    },
                )
            job.total_chunks = len(parsed.chunks)
            job.embedded_chunks = 0
            job.page_count = parsed.page_count
            job.updated_at = datetime.now(UTC)
            if job.kind == "index":
                doc.page_count = parsed.page_count
                doc.updated_at = datetime.now(UTC)
            await session.commit()
            _log_job(job.id, job.document_id, job.kind, "chunked", batch_count=len(parsed.chunks))
            return True

    async def _embed_pending_chunks(self, job_id: uuid.UUID, embedder: EmbeddingProvider) -> bool:
        batch_size = self._settings.embed_batch_size
        while not self._stopped:
            async with self._sessionmaker() as session:
                job = await session.get(IndexingJob, job_id)
                if job is None:
                    return False
                rows = await session.execute(
                    text(
                        """
                        SELECT id, content
                        FROM chunks
                        WHERE job_id = :jid AND embedding IS NULL
                        ORDER BY chunk_index ASC
                        LIMIT :limit
                        """
                    ),
                    {"jid": job.id, "limit": batch_size},
                )
                batch = [(r[0], r[1]) for r in rows.all()]
                if not batch:
                    return True

                if not self._limiter.try_acquire(
                    "gemini_embed", self._settings.rpm_gemini_embed_limit
                ):
                    await asyncio.sleep(RPM_WAIT_SECONDS)
                    continue

                allowed, _ = await try_consume_daily_quota(
                    session,
                    "provider",
                    "gemini_embed",
                    self._settings.daily_gemini_embed_limit,
                )
                if not allowed:
                    await self._wait_for_quota(session, job, next_pt_midnight())
                    return False

            try:
                vectors = await embedder.embed_documents([content for _, content in batch])
            except ProviderQuotaError:
                async with self._sessionmaker() as session:
                    job = await session.get(IndexingJob, job_id)
                    if job is None:
                        return False
                    used = await get_usage_count(session, "provider", "gemini_embed")
                    resume_at = (
                        next_pt_midnight()
                        if used >= self._settings.daily_gemini_embed_limit
                        else datetime.now(UTC) + timedelta(minutes=5)
                    )
                    await self._wait_for_quota(session, job, resume_at)
                return False
            except ProviderUnavailableError:
                await self._fail_job(
                    job_id,
                    "Embedding service is temporarily unavailable; retry shortly",
                    error_kind="embedding_unavailable",
                )
                return False

            async with self._sessionmaker() as session:
                job = await session.get(IndexingJob, job_id)
                if job is None:
                    return False
                for (chunk_id, _), vector in zip(batch, vectors, strict=True):
                    vec = "[" + ",".join(str(x) for x in vector) + "]"
                    await session.execute(
                        text("UPDATE chunks SET embedding = CAST(:vec AS vector) WHERE id = :cid"),
                        {"vec": vec, "cid": chunk_id},
                    )
                done_count_row = await session.execute(
                    text(
                        "SELECT count(*) FROM chunks WHERE job_id = :jid AND embedding IS NOT NULL"
                    ),
                    {"jid": job.id},
                )
                job.embedded_chunks = int(done_count_row.scalar() or 0)
                job.updated_at = datetime.now(UTC)
                await session.commit()
                _log_job(
                    job.id,
                    job.document_id,
                    job.kind,
                    "batch_embedded",
                    batch_count=len(batch),
                )
        return False

    async def _wait_for_quota(
        self, session: AsyncSession, job: IndexingJob, resume_at: datetime
    ) -> None:
        job.status = "waiting_for_quota"
        job.resume_after = resume_at
        job.updated_at = datetime.now(UTC)
        if job.kind == "index":
            doc = await session.get(Document, job.document_id)
            if doc is not None:
                doc.status = "waiting_for_quota"
                doc.updated_at = datetime.now(UTC)
        await session.commit()
        _log_job(job.id, job.document_id, job.kind, "waiting_for_quota")

    async def _finalize_job(self, job_id: uuid.UUID) -> None:
        old_storage_key: str | None = None
        staging_storage_key: str | None = None
        async with self._sessionmaker() as session:
            job = await session.get(IndexingJob, job_id)
            if job is None:
                return
            doc = await session.get(Document, job.document_id)
            if doc is None:
                if job.kind == "replace":
                    staging_storage_key = job.storage_key
            else:
                now = datetime.now(UTC)
                if job.kind == "replace":
                    old_storage_key = doc.storage_key
                    await session.execute(
                        text("DELETE FROM chunks WHERE document_id = :doc_id AND is_active = true"),
                        {"doc_id": doc.id},
                    )
                    doc.title = job.title
                    doc.file_type = job.file_type
                    doc.storage_key = job.storage_key
                    doc.content_hash = job.content_hash
                await session.execute(
                    text("UPDATE chunks SET is_active = true WHERE job_id = :jid"),
                    {"jid": job.id},
                )
                doc.page_count = job.page_count
                doc.status = "ready"
                doc.error_reason = None
                doc.updated_at = now

                job.status = "done"
                job.embedded_chunks = job.total_chunks
                job.finished_at = now
                job.updated_at = now
                await session.commit()
                _log_job(job.id, job.document_id, job.kind, "ready")

        key_to_delete = old_storage_key or staging_storage_key
        if key_to_delete and self._storage is not None:
            try:
                await asyncio.to_thread(self._storage.delete_object, key_to_delete)
            except Exception:
                logger.warning("old_storage_cleanup_failed")

    async def _fail_job(self, job_id: uuid.UUID, reason: str, error_kind: str) -> None:
        staging_key: str | None = None
        async with self._sessionmaker() as session:
            job = await session.get(IndexingJob, job_id)
            if job is None:
                return
            now = datetime.now(UTC)
            await session.execute(
                text("DELETE FROM chunks WHERE job_id = :jid"),
                {"jid": job.id},
            )
            if job.kind == "index":
                doc = await session.get(Document, job.document_id)
                if doc is not None:
                    doc.status = "failed"
                    doc.error_reason = reason
                    doc.updated_at = now
            else:
                staging_key = job.storage_key

            job.status = "failed"
            job.error_reason = reason
            job.finished_at = now
            job.updated_at = now
            await session.commit()
            _log_job(job.id, job.document_id, job.kind, "failed", error_kind=error_kind)

        if staging_key and self._storage is not None:
            try:
                await asyncio.to_thread(self._storage.delete_object, staging_key)
            except Exception:
                logger.warning("failed_replace_cleanup_failed")
