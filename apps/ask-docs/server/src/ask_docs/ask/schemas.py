import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, StringConstraints

Status = Literal[
    "answered", "not_in_documents", "answers_unavailable", "daily_limit_reached", "exact_word_only"
]


class AskRequest(BaseModel):
    question: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)
    ]
    conversation_id: uuid.UUID | None = None


class QuotaResponse(BaseModel):
    remaining: int
    limit: int
    resets_at: str = "00:00 PT"


class PassageOut(BaseModel):
    id: str
    index: int
    document_id: str
    title: str
    file_type: str
    page_number: int | None
    heading: str | None
    content: str


class CitationOut(BaseModel):
    index: int
    passage_id: str
    document_id: str
    title: str
    file_type: str
    page_number: int | None
    heading: str | None


class MessageOut(BaseModel):
    id: str
    question: str
    answer: str | None
    status: Status
    notice: str | None
    citations: list[CitationOut]
    passages: list[PassageOut]
    created_at: datetime


class ConversationSummaryOut(BaseModel):
    id: str
    title: str
    updated_at: datetime
    message_count: int


class ConversationDetailOut(BaseModel):
    id: str
    title: str
    created_at: datetime
    updated_at: datetime
    messages: list[MessageOut]
