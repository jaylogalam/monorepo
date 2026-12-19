import hashlib
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import cast

from fastapi import HTTPException, UploadFile
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ask_docs.core.config import Settings
from ask_docs.documents.models import Document, IndexingJob
from ask_docs.documents.schemas import (
    DocumentListOut,
    DocumentOut,
    DocumentStatus,
    FileType,
    ReplacementErrorOut,
)

ACTIVE_JOB_STATUSES = ("queued", "indexing", "waiting_for_quota")

_ALLOWED_TYPES: dict[str, tuple[FileType, str]] = {
    ".pdf": ("pdf", "application/pdf"),
    ".docx": (
        "docx",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ),
    ".txt": ("txt", "text/plain; charset=utf-8"),
    ".md": ("md", "text/markdown; charset=utf-8"),
}

_READ_CHUNK_BYTES = 256 * 1024


@dataclass(frozen=True)
class ValidatedUpload:
    title: str
    file_type: FileType
    content_type: str
    data: bytes
    content_hash: str


async def validate_upload(file: UploadFile, settings: Settings) -> ValidatedUpload:
    title = Path(file.filename or "").name.strip()
    if not title:
        raise HTTPException(status_code=400, detail="File name is missing")

    ext = Path(title).suffix.lower()
    mapped = _ALLOWED_TYPES.get(ext)
    if mapped is None:
        raise HTTPException(
            status_code=400,
            detail="Unsupported type · Use PDF, DOCX, TXT, or MD",
        )
    file_type, content_type = mapped

    buf = bytearray()
    limit = settings.max_upload_bytes
    while True:
        chunk = await file.read(_READ_CHUNK_BYTES)
        if not chunk:
            break
        buf.extend(chunk)
        if len(buf) > limit:
            raise HTTPException(status_code=413, detail="Files must be 20 MB or smaller")

    if not buf:
        raise HTTPException(status_code=400, detail="File is empty")

    data = bytes(buf)
    digest = hashlib.sha256(data).hexdigest()
    return ValidatedUpload(
        title=title,
        file_type=file_type,
        content_type=content_type,
        data=data,
        content_hash=digest,
    )


async def ensure_not_duplicate(session: AsyncSession, content_hash: str) -> None:
    existing_doc = await session.scalar(
        select(Document).where(Document.content_hash == content_hash)
    )
    if existing_doc is not None:
        raise HTTPException(status_code=409, detail=f"Already uploaded as {existing_doc.title}")

    existing_job = await session.scalar(
        select(IndexingJob).where(
            IndexingJob.content_hash == content_hash,
            IndexingJob.status.in_(ACTIVE_JOB_STATUSES),
        )
    )
    if existing_job is not None:
        raise HTTPException(status_code=409, detail=f"Already uploaded as {existing_job.title}")


async def ensure_library_capacity(session: AsyncSession, settings: Settings) -> None:
    total = int(await session.scalar(select(func.count()).select_from(Document)) or 0)
    if total >= settings.max_documents:
        raise HTTPException(
            status_code=409,
            detail=f"The library is full ({settings.max_documents:,} documents)",
        )


def make_storage_key(document_id: uuid.UUID, file_type: FileType) -> str:
    return f"documents/{document_id}/{uuid.uuid4().hex}.{file_type}"


def serialize_document(
    doc: Document,
    active_job: IndexingJob | None = None,
    last_replace_error: ReplacementErrorOut | None = None,
) -> DocumentOut:
    status: DocumentStatus
    progress: int | None = None
    if active_job is not None and active_job.status == "waiting_for_quota":
        status = "waiting_for_quota"
    elif doc.status == "ready" and active_job is not None and active_job.kind == "replace":
        status = "replacing"
    else:
        status = cast(DocumentStatus, doc.status)

    if status == "indexing":
        if active_job is not None and active_job.total_chunks > 0:
            progress = min(99, round((active_job.embedded_chunks / active_job.total_chunks) * 100))
        else:
            progress = 0

    return DocumentOut(
        id=str(doc.id),
        title=doc.title,
        file_type=cast(FileType, doc.file_type),
        page_count=doc.page_count,
        status=status,
        progress=progress,
        error_reason=doc.error_reason if status == "failed" else None,
        last_replacement_error=last_replace_error if status == "ready" else None,
        created_at=doc.created_at,
        updated_at=doc.updated_at,
    )


async def list_documents_payload(session: AsyncSession, settings: Settings) -> DocumentListOut:
    docs = list(await session.scalars(select(Document).order_by(Document.created_at.desc())))
    active_jobs_rows = list(
        await session.scalars(
            select(IndexingJob).where(IndexingJob.status.in_(ACTIVE_JOB_STATUSES))
        )
    )
    active_by_doc: dict[uuid.UUID, IndexingJob] = {job.document_id: job for job in active_jobs_rows}

    cutoff = datetime.now(UTC) - timedelta(hours=24)
    recent_replace_jobs = list(
        await session.scalars(
            select(IndexingJob)
            .where(
                IndexingJob.kind == "replace",
                IndexingJob.status.in_(("done", "failed")),
                IndexingJob.created_at >= cutoff,
            )
            .order_by(IndexingJob.document_id, IndexingJob.created_at.desc())
        )
    )
    latest_replace_by_doc: dict[uuid.UUID, IndexingJob] = {}
    for job in recent_replace_jobs:
        latest_replace_by_doc.setdefault(job.document_id, job)

    items: list[DocumentOut] = []
    active_indexing = False
    for doc in docs:
        active_job = active_by_doc.get(doc.id)
        latest_replace = latest_replace_by_doc.get(doc.id)
        replace_err: ReplacementErrorOut | None = None
        if latest_replace is not None and latest_replace.status == "failed":
            replace_err = ReplacementErrorOut(
                job_id=str(latest_replace.id),
                reason=latest_replace.error_reason or "Replacement failed",
                failed_at=latest_replace.finished_at or latest_replace.updated_at,
            )
        item = serialize_document(doc, active_job=active_job, last_replace_error=replace_err)
        if item.status in ("queued", "indexing", "replacing"):
            active_indexing = True
        items.append(item)

    return DocumentListOut(
        documents=items,
        total=len(items),
        max_documents=settings.max_documents,
        active_indexing=active_indexing,
    )
