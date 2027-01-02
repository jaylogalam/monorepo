from datetime import datetime
from typing import Literal

from pydantic import BaseModel

DocumentStatus = Literal[
    "queued",
    "indexing",
    "waiting_for_quota",
    "replacing",
    "ready",
    "failed",
]

FileType = Literal["pdf", "docx", "txt", "md"]


class ReplacementErrorOut(BaseModel):
    job_id: str
    reason: str
    failed_at: datetime


class DocumentOut(BaseModel):
    id: str
    title: str
    file_type: FileType
    page_count: int | None
    status: DocumentStatus
    progress: int | None = None
    error_reason: str | None = None
    last_replacement_error: ReplacementErrorOut | None = None
    created_at: datetime
    updated_at: datetime


class DocumentListOut(BaseModel):
    documents: list[DocumentOut]
    total: int
    max_documents: int
    active_indexing: bool
