from collections.abc import Sequence
from dataclasses import dataclass
from typing import Any

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from ask_docs.ask.providers import ConversationTurn
from ask_docs.ask.schemas import PassageOut

RRF_K = 60
CANDIDATES = 20

_COLUMNS = """
    c.id::text AS id, c.document_id::text AS document_id, d.title, d.file_type,
    c.page_number, c.heading, c.content
"""

_FTS_SQL = f"""
    WITH q AS (
        SELECT websearch_to_tsquery('english', :q) AS strict,
               replace(plainto_tsquery('english', :q)::text, ' & ', ' | ')::tsquery AS loose
    )
    SELECT {_COLUMNS},
           ts_rank_cd(c.fts, q.strict) * 2 + ts_rank_cd(c.fts, q.loose) AS score
    FROM chunks c JOIN documents d ON d.id = c.document_id, q
    WHERE d.status = 'ready' AND c.is_active AND c.fts @@ q.loose
    ORDER BY score DESC, c.id
    LIMIT :limit
"""

_VECTOR_SQL = f"""
    SELECT {_COLUMNS}, 1 - (c.embedding <=> CAST(:vec AS vector)) AS score
    FROM chunks c JOIN documents d ON d.id = c.document_id
    WHERE d.status = 'ready' AND c.is_active AND c.embedding IS NOT NULL
    ORDER BY c.embedding <=> CAST(:vec AS vector), c.id
    LIMIT :limit
"""


@dataclass
class RetrievalResult:
    passages: list[PassageOut]
    top_vector_similarity: float | None


def build_embedding_query(question: str, history: Sequence[ConversationTurn]) -> str:
    """Prefixes the previous question so follow-ups resolve without an extra model call."""
    return f"{history[-1].question}\n{question}" if history else question


async def fts_search(
    session: AsyncSession, query: str, limit: int = CANDIDATES
) -> list[dict[str, Any]]:
    rows = await session.execute(text(_FTS_SQL), {"q": query, "limit": limit})
    return [dict(r) for r in rows.mappings()]


async def vector_search(
    session: AsyncSession, embedding: list[float], limit: int = CANDIDATES
) -> list[dict[str, Any]]:
    vec = "[" + ",".join(str(x) for x in embedding) + "]"
    rows = await session.execute(text(_VECTOR_SQL), {"vec": vec, "limit": limit})
    return [dict(r) for r in rows.mappings()]


def _passages(rows: Sequence[dict[str, Any]]) -> list[PassageOut]:
    return [
        PassageOut(
            index=i,
            **{k: r[k] for k in PassageOut.model_fields if k != "index"},
        )
        for i, r in enumerate(rows, start=1)
    ]


async def hybrid_search(
    session: AsyncSession, query: str, embedding: list[float], limit: int = 8
) -> RetrievalResult:
    vector_rows = await vector_search(session, embedding)
    fts_rows = await fts_search(session, query)
    fused: dict[str, float] = {}
    by_id: dict[str, dict[str, Any]] = {}
    for rows in (vector_rows, fts_rows):
        for rank, row in enumerate(rows, start=1):
            by_id[row["id"]] = row
            fused[row["id"]] = fused.get(row["id"], 0.0) + 1.0 / (RRF_K + rank)
    ranked = sorted(fused, key=lambda cid: (-fused[cid], cid))[:limit]
    top = float(vector_rows[0]["score"]) if vector_rows else 0.0
    return RetrievalResult(_passages([by_id[cid] for cid in ranked]), top)


async def exact_word_search(session: AsyncSession, query: str, limit: int = 8) -> RetrievalResult:
    rows = await fts_search(session, query, limit)
    return RetrievalResult(_passages(rows), None)
