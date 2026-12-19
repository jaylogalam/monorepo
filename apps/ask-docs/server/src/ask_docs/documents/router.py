import asyncio
import logging
import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, File, HTTPException, Request, Response, UploadFile
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from ask_docs.auth.deps import current_member, require_admin
from ask_docs.auth.models import Member
from ask_docs.core.config import Settings, get_settings
from ask_docs.core.db import get_session
from ask_docs.core.errors import ServiceUnavailableError
from ask_docs.documents.models import Document, IndexingJob
from ask_docs.documents.schemas import DocumentListOut, DocumentOut
from ask_docs.documents.service import (
    ACTIVE_JOB_STATUSES,
    ensure_library_capacity,
    ensure_not_duplicate,
    list_documents_payload,
    make_storage_key,
    serialize_document,
    validate_upload,
)
from ask_docs.documents.storage import StorageClient, get_storage_client
from ask_docs.documents.worker import IndexingWorker

logger = logging.getLogger("ask_docs.documents")

router = APIRouter()


def _notify_worker(request: Request) -> None:
    worker: IndexingWorker | None = getattr(request.app.state, "indexing_worker", None)
    if worker is not None:
        worker.notify()


@router.get("/documents", response_model=DocumentListOut)
async def list_documents(
    request: Request,
    response: Response,
    _member: Member = Depends(current_member),
    session: AsyncSession = Depends(get_session),
    settings: Settings = Depends(get_settings),
) -> DocumentListOut:
    response.headers["Cache-Control"] = "no-store"
    payload = await list_documents_payload(session, settings)
    if payload.active_indexing:
        _notify_worker(request)
    return payload


@router.post("/documents", response_model=DocumentOut, status_code=201)
async def upload_document(
    request: Request,
    file: UploadFile = File(...),
    _admin: Member = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
    settings: Settings = Depends(get_settings),
    storage: StorageClient | None = Depends(get_storage_client),
) -> DocumentOut:
    if storage is None:
        raise ServiceUnavailableError

    upload = await validate_upload(file, settings)
    await ensure_library_capacity(session, settings)
    await ensure_not_duplicate(session, upload.content_hash)

    doc_id = uuid.uuid4()
    storage_key = make_storage_key(doc_id, upload.file_type)
    try:
        await asyncio.to_thread(storage.put_bytes, storage_key, upload.data, upload.content_type)
    except Exception:
        raise ServiceUnavailableError from None

    doc = Document(
        id=doc_id,
        title=upload.title,
        file_type=upload.file_type,
        storage_key=storage_key,
        content_hash=upload.content_hash,
        page_count=None,
        status="queued",
    )
    job = IndexingJob(
        document_id=doc_id,
        kind="index",
        status="queued",
        title=upload.title,
        file_type=upload.file_type,
        storage_key=storage_key,
        content_hash=upload.content_hash,
    )
    session.add(doc)
    session.add(job)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        try:
            await asyncio.to_thread(storage.delete_object, storage_key)
        except Exception:
            logger.warning("duplicate_upload_cleanup_failed")
        await ensure_not_duplicate(session, upload.content_hash)
        raise HTTPException(status_code=409, detail="Document already exists") from None

    await session.refresh(doc)
    _notify_worker(request)
    return serialize_document(doc, active_job=job)


@router.post("/documents/{document_id}/replace", response_model=DocumentOut, status_code=202)
async def replace_document(
    document_id: uuid.UUID,
    request: Request,
    file: UploadFile = File(...),
    _admin: Member = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
    settings: Settings = Depends(get_settings),
    storage: StorageClient | None = Depends(get_storage_client),
) -> DocumentOut:
    if storage is None:
        raise ServiceUnavailableError

    doc = await session.get(Document, document_id)
    if doc is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if doc.status != "ready":
        raise HTTPException(status_code=409, detail="Only ready documents can be replaced")

    existing_active = await session.scalar(
        select(IndexingJob).where(
            IndexingJob.document_id == document_id,
            IndexingJob.status.in_(ACTIVE_JOB_STATUSES),
        )
    )
    if existing_active is not None:
        raise HTTPException(status_code=409, detail="This document is already being replaced")

    upload = await validate_upload(file, settings)
    await ensure_not_duplicate(session, upload.content_hash)

    staging_key = make_storage_key(doc.id, upload.file_type)
    try:
        await asyncio.to_thread(storage.put_bytes, staging_key, upload.data, upload.content_type)
    except Exception:
        raise ServiceUnavailableError from None

    job = IndexingJob(
        document_id=doc.id,
        kind="replace",
        status="queued",
        title=upload.title,
        file_type=upload.file_type,
        storage_key=staging_key,
        content_hash=upload.content_hash,
    )
    session.add(job)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        try:
            await asyncio.to_thread(storage.delete_object, staging_key)
        except Exception:
            logger.warning("failed_replace_stage_cleanup_failed")
        raise HTTPException(
            status_code=409, detail="This document is already being replaced"
        ) from None

    _notify_worker(request)
    return serialize_document(doc, active_job=job)


@router.post("/documents/{document_id}/retry", response_model=DocumentOut, status_code=202)
async def retry_document(
    document_id: uuid.UUID,
    request: Request,
    _admin: Member = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
) -> DocumentOut:
    doc = await session.get(Document, document_id)
    if doc is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if doc.status != "failed":
        raise HTTPException(status_code=409, detail="Only failed documents can be retried")

    doc.status = "queued"
    doc.error_reason = None
    doc.updated_at = datetime.now(UTC)

    job = IndexingJob(
        document_id=doc.id,
        kind="index",
        status="queued",
        title=doc.title,
        file_type=doc.file_type,
        storage_key=doc.storage_key,
        content_hash=doc.content_hash or "",
    )
    session.add(job)
    await session.commit()
    await session.refresh(doc)
    _notify_worker(request)
    return serialize_document(doc, active_job=job)


@router.delete("/documents/{document_id}", status_code=204)
async def delete_document(
    document_id: uuid.UUID,
    _admin: Member = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
    storage: StorageClient | None = Depends(get_storage_client),
) -> Response:
    doc = await session.get(Document, document_id)
    if doc is None:
        raise HTTPException(status_code=404, detail="Document not found")

    active_replace = await session.scalar(
        select(IndexingJob).where(
            IndexingJob.document_id == document_id,
            IndexingJob.kind == "replace",
            IndexingJob.status.in_(ACTIVE_JOB_STATUSES),
        )
    )
    if active_replace is not None:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete while a replacement is in progress",
        )

    job_keys = list(
        await session.scalars(
            select(IndexingJob.storage_key).where(IndexingJob.document_id == document_id)
        )
    )
    keys_to_delete = {doc.storage_key, *job_keys}

    await session.delete(doc)
    await session.commit()

    if storage is not None:
        for key in keys_to_delete:
            if not key:
                continue
            try:
                await asyncio.to_thread(storage.delete_object, key)
            except Exception:
                logger.warning("delete_storage_cleanup_failed")

    return Response(status_code=204)


@router.get("/documents/{document_id}/file")
async def document_file(
    document_id: uuid.UUID,
    response: Response,
    _member: Member = Depends(current_member),
    session: AsyncSession = Depends(get_session),
    storage: StorageClient | None = Depends(get_storage_client),
) -> dict[str, str]:
    document = await session.get(Document, document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if storage is None:
        raise ServiceUnavailableError
    try:
        url = storage.presigned_get_url(document.storage_key)
    except Exception:
        raise ServiceUnavailableError from None
    response.headers["Cache-Control"] = "no-store"
    return {"url": url, "file_type": document.file_type, "title": document.title}
