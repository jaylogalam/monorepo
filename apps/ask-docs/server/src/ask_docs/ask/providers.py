import logging
import time
from collections.abc import AsyncIterator, Sequence
from dataclasses import dataclass
from typing import Protocol

import openai
from google import genai
from google.genai import errors, types

from ask_docs.ask.schemas import PassageOut
from ask_docs.core.config import Settings

logger = logging.getLogger("ask_docs.provider")

SYSTEM_PROMPT = (
    "You answer questions about a company's documents. Use only the numbered passages given. "
    "Answer in at most four sentences, citing the supporting passage after each claim as [1], "
    "[2] and so on, matching the passage numbers. "
    "If the passages do not answer the question, reply with exactly: Not in the documents"
)


class ProviderQuotaError(Exception):
    """The provider's rate or daily quota is used up."""


class ProviderUnavailableError(Exception):
    """The provider failed or is not configured."""


@dataclass(frozen=True)
class ConversationTurn:
    question: str
    answer: str


class EmbeddingProvider(Protocol):
    async def embed_query(self, text: str) -> list[float]: ...

    async def embed_documents(self, texts: Sequence[str]) -> list[list[float]]: ...


class AnswerProvider(Protocol):
    provider_key: str
    daily_limit: int
    rpm_limit: int

    def stream_answer(
        self,
        question: str,
        passages: Sequence[PassageOut],
        history: Sequence[ConversationTurn],
    ) -> AsyncIterator[str]: ...


def build_user_prompt(
    question: str, passages: Sequence[PassageOut], history: Sequence[ConversationTurn]
) -> str:
    parts: list[str] = []
    if history:
        parts.append("Earlier in this conversation:")
        parts += [f"Q: {turn.question}\nA: {turn.answer}" for turn in history]
    parts.append("Passages:")
    for p in passages:
        where = f"p. {p.page_number}" if p.page_number else (p.heading or "")
        parts.append(f"[{p.index}] {p.title} {where}\n{p.content}")
    parts.append(f"Question: {question}")
    return "\n\n".join(parts)


def _log(provider: str, model: str, started: float, outcome: str) -> None:
    # Never log question, answer or passage text (NFR-10).
    logger.info(
        "provider_call",
        extra={
            "fields": {
                "provider": provider,
                "model": model,
                "latency_ms": round((time.perf_counter() - started) * 1000, 1),
                "outcome": outcome,
            }
        },
    )


class GeminiEmbeddingProvider:
    def __init__(self, settings: Settings) -> None:
        self._client = genai.Client(api_key=settings.gemini_api_key)
        self._model = settings.gemini_embedding_model
        self._dims = settings.embedding_dimensions

    async def embed_query(self, text: str) -> list[float]:
        started = time.perf_counter()
        try:
            result = await self._client.aio.models.embed_content(
                model=self._model,
                contents=text,
                config=types.EmbedContentConfig(
                    output_dimensionality=self._dims, task_type="RETRIEVAL_QUERY"
                ),
            )
            values = result.embeddings[0].values if result.embeddings else None
            if not values:
                raise ProviderUnavailableError
            _log("gemini", self._model, started, "ok")
            return list(values)
        except errors.APIError as exc:
            _log("gemini", self._model, started, str(exc.code))
            if exc.code == 429:
                raise ProviderQuotaError from None
            raise ProviderUnavailableError from None
        except ProviderUnavailableError:
            raise
        except Exception:
            _log("gemini", self._model, started, "error")
            raise ProviderUnavailableError from None

    async def embed_documents(self, texts: Sequence[str]) -> list[list[float]]:
        if not texts:
            return []
        started = time.perf_counter()
        try:
            result = await self._client.aio.models.embed_content(
                model=self._model,
                contents=list(texts),
                config=types.EmbedContentConfig(
                    output_dimensionality=self._dims, task_type="RETRIEVAL_DOCUMENT"
                ),
            )
            embeddings = result.embeddings or []
            if len(embeddings) != len(texts) or any(not e.values for e in embeddings):
                raise ProviderUnavailableError
            _log("gemini", self._model, started, "ok")
            return [list(e.values or []) for e in embeddings]
        except errors.APIError as exc:
            _log("gemini", self._model, started, str(exc.code))
            if exc.code == 429:
                raise ProviderQuotaError from None
            raise ProviderUnavailableError from None
        except ProviderUnavailableError:
            raise
        except Exception:
            _log("gemini", self._model, started, "error")
            raise ProviderUnavailableError from None


class GeminiAnswerProvider:
    provider_key = "gemini"

    def __init__(self, settings: Settings) -> None:
        self._client = genai.Client(api_key=settings.gemini_api_key)
        self._model = settings.gemini_answer_model
        self.daily_limit = settings.daily_gemini_answer_limit
        self.rpm_limit = settings.rpm_gemini_answer_limit

    async def stream_answer(
        self,
        question: str,
        passages: Sequence[PassageOut],
        history: Sequence[ConversationTurn],
    ) -> AsyncIterator[str]:
        started = time.perf_counter()
        outcome = "ok"
        try:
            stream = await self._client.aio.models.generate_content_stream(
                model=self._model,
                contents=build_user_prompt(question, passages, history),
                config=types.GenerateContentConfig(system_instruction=SYSTEM_PROMPT),
            )
            async for chunk in stream:
                if chunk.text:
                    yield chunk.text
        except errors.APIError as exc:
            outcome = str(exc.code)
            if exc.code == 429:
                raise ProviderQuotaError from None
            raise ProviderUnavailableError from None
        except Exception:
            outcome = "error"
            raise ProviderUnavailableError from None
        finally:
            _log("gemini", self._model, started, outcome)


class GroqAnswerProvider:
    provider_key = "groq"

    def __init__(self, settings: Settings) -> None:
        self._client = openai.AsyncOpenAI(
            api_key=settings.groq_api_key, base_url=settings.groq_base_url
        )
        self._model = settings.groq_answer_model
        self.daily_limit = settings.daily_groq_answer_limit
        self.rpm_limit = settings.rpm_groq_answer_limit

    async def stream_answer(
        self,
        question: str,
        passages: Sequence[PassageOut],
        history: Sequence[ConversationTurn],
    ) -> AsyncIterator[str]:
        started = time.perf_counter()
        outcome = "ok"
        try:
            stream = await self._client.chat.completions.create(
                model=self._model,
                stream=True,
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": build_user_prompt(question, passages, history)},
                ],
            )
            async for event in stream:
                if event.choices and event.choices[0].delta.content:
                    yield event.choices[0].delta.content
        except openai.RateLimitError:
            outcome = "429"
            raise ProviderQuotaError from None
        except Exception:
            outcome = "error"
            raise ProviderUnavailableError from None
        finally:
            _log("groq", self._model, started, outcome)
