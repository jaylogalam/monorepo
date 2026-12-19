from collections.abc import AsyncIterator, Sequence
from dataclasses import dataclass, field

from ask_docs.ask.providers import ConversationTurn
from ask_docs.ask.schemas import PassageOut

DIMS = 768


def onehot(index: int) -> list[float]:
    """Unit vectors: cosine similarity is 1 for the same index and 0 otherwise."""
    return [1.0 if i == index else 0.0 for i in range(DIMS)]


class FakeEmbedder:
    def __init__(self, vector: list[float] | None = None, error: Exception | None = None) -> None:
        self.vector = vector or onehot(0)
        self.error = error
        self.texts: list[str] = []

    async def embed_query(self, text: str) -> list[float]:
        self.texts.append(text)
        if self.error:
            raise self.error
        return self.vector

    async def embed_documents(self, texts: Sequence[str]) -> list[list[float]]:
        self.texts.extend(texts)
        if self.error:
            raise self.error
        return [list(self.vector) for _ in texts]


@dataclass
class AnswerCall:
    question: str
    passages: Sequence[PassageOut]
    history: Sequence[ConversationTurn]


@dataclass
class FakeAnswerer:
    provider_key: str = "gemini"
    daily_limit: int = 500
    rpm_limit: int = 100
    tokens: list[str] = field(default_factory=list)
    error: Exception | None = None
    calls: list[AnswerCall] = field(default_factory=list)

    async def stream_answer(
        self,
        question: str,
        passages: Sequence[PassageOut],
        history: Sequence[ConversationTurn],
    ) -> AsyncIterator[str]:
        self.calls.append(AnswerCall(question, passages, history))
        if self.error:
            raise self.error
        for token in self.tokens:
            yield token


class FakeStorage:
    def __init__(self, fail: bool = False) -> None:
        self.fail = fail
        self.objects: dict[str, bytes] = {}

    def presigned_get_url(self, storage_key: str) -> str:
        if self.fail:
            raise RuntimeError("storage down")
        return f"https://files.example.test/{storage_key}?sig=1"

    def put_bytes(self, storage_key: str, data: bytes, content_type: str) -> None:
        if self.fail:
            raise RuntimeError("storage down")
        self.objects[storage_key] = data

    def get_bytes(self, storage_key: str) -> bytes:
        if self.fail:
            raise RuntimeError("storage down")
        return self.objects[storage_key]

    def delete_object(self, storage_key: str) -> None:
        if self.fail:
            raise RuntimeError("storage down")
        self.objects.pop(storage_key, None)
