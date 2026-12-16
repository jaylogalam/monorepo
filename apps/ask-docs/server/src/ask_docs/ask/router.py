import uuid

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ask_docs.ask.models import Conversation, Message
from ask_docs.ask.providers import (
    AnswerProvider,
    EmbeddingProvider,
    GeminiAnswerProvider,
    GeminiEmbeddingProvider,
    GroqAnswerProvider,
)
from ask_docs.ask.quota import MinuteRateLimiter, get_usage_count
from ask_docs.ask.schemas import (
    AskRequest,
    CitationOut,
    ConversationDetailOut,
    ConversationSummaryOut,
    MessageOut,
    PassageOut,
    QuotaResponse,
)
from ask_docs.ask.service import AskDeps, load_owned_conversation, run_ask_stream
from ask_docs.auth.deps import current_member
from ask_docs.auth.models import Member
from ask_docs.core.config import Settings, get_settings
from ask_docs.core.db import get_session

router = APIRouter()


def get_embedding_provider(settings: Settings = Depends(get_settings)) -> EmbeddingProvider | None:
    return GeminiEmbeddingProvider(settings) if settings.gemini_api_key else None


def get_answer_providers(settings: Settings = Depends(get_settings)) -> list[AnswerProvider]:
    providers: list[AnswerProvider] = []
    if settings.gemini_api_key:
        providers.append(GeminiAnswerProvider(settings))
    if settings.groq_api_key:
        providers.append(GroqAnswerProvider(settings))
    return providers


def get_rate_limiter(request: Request) -> MinuteRateLimiter:
    limiter: MinuteRateLimiter = request.app.state.rate_limiter
    return limiter


async def _owned(session: AsyncSession, conversation_id: uuid.UUID, member: Member) -> Conversation:
    conv = await load_owned_conversation(session, conversation_id, member.id)
    if conv is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conv


@router.get("/ask/quota", response_model=QuotaResponse)
async def quota(
    response: Response,
    member: Member = Depends(current_member),
    session: AsyncSession = Depends(get_session),
    settings: Settings = Depends(get_settings),
) -> QuotaResponse:
    response.headers["Cache-Control"] = "no-store"
    limit = settings.daily_member_answer_limit
    used = await get_usage_count(session, "member", str(member.id))
    return QuotaResponse(remaining=max(0, limit - used), limit=limit)


@router.post("/ask")
async def ask(
    body: AskRequest,
    request: Request,
    member: Member = Depends(current_member),
    session: AsyncSession = Depends(get_session),
    settings: Settings = Depends(get_settings),
    embedder: EmbeddingProvider | None = Depends(get_embedding_provider),
    answerers: list[AnswerProvider] = Depends(get_answer_providers),
    limiter: MinuteRateLimiter = Depends(get_rate_limiter),
) -> StreamingResponse:
    if body.conversation_id is not None:
        await _owned(session, body.conversation_id, member)
    deps = AskDeps(request.app.state.sessionmaker, settings, embedder, answerers, limiter)
    return StreamingResponse(
        run_ask_stream(deps, member.id, body.question, body.conversation_id),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.get("/conversations", response_model=list[ConversationSummaryOut])
async def list_conversations(
    response: Response,
    member: Member = Depends(current_member),
    session: AsyncSession = Depends(get_session),
) -> list[ConversationSummaryOut]:
    response.headers["Cache-Control"] = "no-store"
    count = select(func.count()).where(Message.conversation_id == Conversation.id).scalar_subquery()
    rows = await session.execute(
        select(Conversation, count)
        .where(Conversation.member_id == member.id)
        .order_by(Conversation.updated_at.desc())
    )
    return [
        ConversationSummaryOut(
            id=str(c.id), title=c.title, updated_at=c.updated_at, message_count=n
        )
        for c, n in rows.all()
    ]


@router.get("/conversations/{conversation_id}", response_model=ConversationDetailOut)
async def get_conversation(
    conversation_id: uuid.UUID,
    response: Response,
    member: Member = Depends(current_member),
    session: AsyncSession = Depends(get_session),
) -> ConversationDetailOut:
    response.headers["Cache-Control"] = "no-store"
    conv = await _owned(session, conversation_id, member)
    rows = await session.scalars(
        select(Message).where(Message.conversation_id == conv.id).order_by(Message.created_at)
    )
    return ConversationDetailOut(
        id=str(conv.id),
        title=conv.title,
        created_at=conv.created_at,
        updated_at=conv.updated_at,
        messages=[
            MessageOut(
                id=str(m.id),
                question=m.question,
                answer=m.answer,
                status=m.status,
                notice=m.notice,
                citations=[CitationOut(**c) for c in m.citations],
                passages=[PassageOut(**p) for p in m.passages],
                created_at=m.created_at,
            )
            for m in rows
        ],
    )


@router.delete("/conversations/{conversation_id}", status_code=204)
async def delete_conversation(
    conversation_id: uuid.UUID,
    member: Member = Depends(current_member),
    session: AsyncSession = Depends(get_session),
) -> Response:
    conv = await _owned(session, conversation_id, member)
    await session.delete(conv)
    await session.commit()
    return Response(status_code=204)
