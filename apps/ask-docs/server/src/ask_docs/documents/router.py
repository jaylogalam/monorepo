import uuid

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.ext.asyncio import AsyncSession

from ask_docs.auth.deps import current_member
from ask_docs.auth.models import Member
from ask_docs.core.db import get_session
from ask_docs.core.errors import ServiceUnavailableError
from ask_docs.documents.models import Document
from ask_docs.documents.storage import StorageClient, get_storage_client

router = APIRouter()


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
