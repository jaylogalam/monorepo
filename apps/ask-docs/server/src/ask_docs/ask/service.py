import json
import logging
import re
import uuid
from collections.abc import AsyncIterator, Sequence
from dataclasses import dataclass
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from ask_docs.ask.models import Conversation, Message
from ask_docs.ask.providers import (
    AnswerProvider,
    ConversationTurn,
    EmbeddingProvider,
    ProviderQuotaError,
    ProviderUnavailableError,
)
from ask_docs.ask.quota import MinuteRateLimiter, get_usage_count, try_consume_daily_quota
from ask_docs.ask.retrieval import (
    RetrievalResult,
    build_embedding_query,
    exact_word_search,
    hybrid_search,
)
from ask_docs.ask.schemas import CitationOut, PassageOut, Status
from ask_docs.core.config import Settings

logger = logging.getLogger("ask_docs.ask")

NOT_IN_DOCUMENTS_SENTINEL = "not in the documents"
NOTICE_ANSWERS_QUOTA = "Answers are unavailable until 00:00 PT. Showing matching passages only."
NOTICE_ANSWERS_OUTAGE = "Answers are unavailable right now. Showing matching passages only."
NOTICE_DAILY_LIMIT = (
    "Daily question limit reached; resets at 00:00 PT. Showing matching passages only."
)
NOTICE_EXACT_WORD_ONLY = "Search by meaning is unavailable until 00:00 PT. Exact-word search only."
HISTORY_TURNS = 5
BUFFER_CHARS = 24  # longer than "Not in the documents." so a refusal never shows as prose


@dataclass
class AskDeps:
    sessionmaker: async_sessionmaker[AsyncSession]
    settings: Settings
    embedder: EmbeddingProvider | None
    answerers: Sequence[AnswerProvider]
    limiter: MinuteRateLimiter


def sse(event: str, data: dict[str, object]) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


def extract_citations(answer: str, passages: Sequence[PassageOut]) -> list[CitationOut]:
    seen: list[int] = []
    for match in re.finditer(r"\[(\d+)\]", answer):
        n = int(match.group(1))
        if 1 <= n <= len(passages) and n not in seen:
            seen.append(n)
    return [
        CitationOut(
            index=n,
            passage_id=passages[n - 1].id,
            document_id=passages[n - 1].document_id,
            title=passages[n - 1].title,
            file_type=passages[n - 1].file_type,
            page_number=passages[n - 1].page_number,
            heading=passages[n - 1].heading,
        )
        for n in seen
    ]


async def load_owned_conversation(
    session: AsyncSession, conversation_id: uuid.UUID, member_id: uuid.UUID
) -> Conversation | None:
    conv = await session.get(Conversation, conversation_id)
    return conv if conv is not None and conv.member_id == member_id else None


async def _history(session: AsyncSession, conversation_id: uuid.UUID) -> list[ConversationTurn]:
    rows = await session.execute(
        select(Message.question, Message.answer)
        .where(Message.conversation_id == conversation_id, Message.status == "answered")
        .order_by(Message.created_at.desc())
        .limit(HISTORY_TURNS)
    )
    return [ConversationTurn(q, a or "") for q, a in reversed(rows.all())]


async def run_ask_stream(
    deps: AskDeps, member_id: uuid.UUID, question: str, conversation_id: uuid.UUID | None
) -> AsyncIterator[str]:
    try:
        async with deps.sessionmaker() as session:
            async for frame in _ask(deps, session, member_id, question, conversation_id):
                yield frame
    except Exception:
        # Never log question, answer or passage text (NFR-10).
        logger.exception("ask_failed")
        yield sse("error", {"detail": "Something went wrong"})


async def _ask(
    deps: AskDeps,
    session: AsyncSession,
    member_id: uuid.UUID,
    question: str,
    conversation_id: uuid.UUID | None,
) -> AsyncIterator[str]:
    settings = deps.settings
    member_key = str(member_id)
    limit = settings.daily_member_answer_limit

    if conversation_id is not None:
        conv = await load_owned_conversation(session, conversation_id, member_id)
        if conv is None:
            yield sse("error", {"detail": "Conversation not found"})
            return
    else:
        conv = Conversation(member_id=member_id, title=question[:80])
        session.add(conv)
        await session.commit()
    history = await _history(session, conv.id)
    yield sse(
        "meta",
        {
            "conversation_id": str(conv.id),
            "conversation_title": conv.title,
            "created_at": datetime.now(UTC).isoformat(),
        },
    )

    async def finish(
        status: Status,
        passages: Sequence[PassageOut],
        answer: str | None = None,
        notice: str | None = None,
        citations: Sequence[CitationOut] = (),
    ) -> str:
        message = Message(
            conversation_id=conv.id,
            question=question,
            answer=answer,
            status=status,
            notice=notice,
            citations=[c.model_dump() for c in citations],
            passages=[p.model_dump() for p in passages],
        )
        session.add(message)
        conv.updated_at = datetime.now(UTC)
        await session.commit()
        remaining = max(0, limit - await get_usage_count(session, "member", member_key))
        return sse(
            "done",
            {
                "message_id": str(message.id),
                "status": status,
                "notice": notice,
                "citations": [c.model_dump() for c in citations],
                "remaining_answers": remaining,
                "daily_limit": limit,
            },
        )

    # 1. Retrieval: by meaning and exact words, or exact words only without embeddings.
    vector: list[float] | None = None
    if deps.embedder is not None and deps.limiter.try_acquire(
        "gemini_embed", settings.rpm_gemini_embed_limit
    ):
        allowed, _ = await try_consume_daily_quota(
            session, "provider", "gemini_embed", settings.daily_gemini_embed_limit
        )
        if allowed:
            try:
                vector = await deps.embedder.embed_query(build_embedding_query(question, history))
            except (ProviderQuotaError, ProviderUnavailableError):
                vector = None
    result: RetrievalResult
    if vector is None:
        result = await exact_word_search(session, question)
        yield sse("passages", {"passages": [p.model_dump() for p in result.passages]})
        yield await finish("exact_word_only", result.passages, notice=NOTICE_EXACT_WORD_ONLY)
        return
    result = await hybrid_search(session, question, vector)
    passages = result.passages
    yield sse("passages", {"passages": [p.model_dump() for p in passages]})

    # 2. "Not in the documents" before spending an answer (Q19).
    if not passages or (result.top_vector_similarity or 0.0) < settings.answer_threshold:
        yield await finish("not_in_documents", passages)
        return

    # 3. Member's daily limit.
    if await get_usage_count(session, "member", member_key) >= limit:
        yield await finish("daily_limit_reached", passages, notice=NOTICE_DAILY_LIMIT)
        return

    # 4. First provider that answers its first token.
    saw_quota = False
    stream: AsyncIterator[str] | None = None
    first = ""
    for provider in deps.answerers:
        if not deps.limiter.try_acquire(provider.provider_key, provider.rpm_limit):
            saw_quota = True
            continue
        if (
            await get_usage_count(session, "provider", provider.provider_key)
            >= provider.daily_limit
        ):
            saw_quota = True
            continue
        candidate = provider.stream_answer(question, passages, history).__aiter__()
        try:
            first = await anext(candidate)
        except ProviderQuotaError:
            saw_quota = True
            continue
        except (ProviderUnavailableError, StopAsyncIteration):
            continue
        await try_consume_daily_quota(
            session, "provider", provider.provider_key, provider.daily_limit
        )
        stream = candidate
        break
    if stream is None:
        notice = NOTICE_ANSWERS_QUOTA if saw_quota else NOTICE_ANSWERS_OUTAGE
        yield await finish("answers_unavailable", passages, notice=notice)
        return

    allowed, _ = await try_consume_daily_quota(session, "member", member_key, limit)
    if not allowed:
        yield await finish("daily_limit_reached", passages, notice=NOTICE_DAILY_LIMIT)
        return

    # 5. Stream, holding back the start until it is clear the model is not refusing.
    parts: list[str] = []
    buffer = ""
    emitting = False

    async def chunks() -> AsyncIterator[str]:
        yield first
        async for chunk in stream:
            yield chunk

    try:
        async for chunk in chunks():
            parts.append(chunk)
            if emitting:
                yield sse("token", {"text": chunk})
                continue
            buffer += chunk
            if len(buffer.lstrip()) >= BUFFER_CHARS:
                if buffer.lstrip().lower().startswith(NOT_IN_DOCUMENTS_SENTINEL):
                    break
                emitting = True
                yield sse("token", {"text": buffer})
        if not emitting and not buffer.lstrip().lower().startswith(NOT_IN_DOCUMENTS_SENTINEL):
            yield sse("token", {"text": buffer})
    except (ProviderQuotaError, ProviderUnavailableError):
        yield sse("error", {"detail": "The answer was interrupted"})
        return

    answer = "".join(parts).strip()
    if answer.lower().startswith(NOT_IN_DOCUMENTS_SENTINEL):
        yield await finish("not_in_documents", passages)
        return
    yield await finish(
        "answered", passages, answer=answer, citations=extract_citations(answer, passages)
    )
