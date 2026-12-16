import time
from collections import defaultdict, deque
from datetime import date, datetime
from zoneinfo import ZoneInfo

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

PT_TZ = ZoneInfo("America/Los_Angeles")


def pt_today() -> date:
    return datetime.now(PT_TZ).date()


async def get_usage_count(session: AsyncSession, scope: str, key: str) -> int:
    row = await session.execute(
        text("SELECT count FROM usage WHERE usage_date = :d AND scope = :s AND key = :k"),
        {"d": pt_today(), "s": scope, "k": key},
    )
    return row.scalar() or 0


async def try_consume_daily_quota(
    session: AsyncSession, scope: str, key: str, limit: int
) -> tuple[bool, int]:
    """Atomically adds one use unless `limit` is reached. Returns (allowed, count)."""
    row = await session.execute(
        text(
            """
            INSERT INTO usage (usage_date, scope, key, count) VALUES (:d, :s, :k, 1)
            ON CONFLICT (usage_date, scope, key)
            DO UPDATE SET count = usage.count + 1, updated_at = now()
            WHERE usage.count < :limit
            RETURNING count
            """
        ),
        {"d": pt_today(), "s": scope, "k": key, "limit": limit},
    )
    count = row.scalar()
    await session.commit()
    return (True, count) if count is not None else (False, limit)


class MinuteRateLimiter:
    """Per-process sliding 60 s window; shortcut: not shared across server instances."""

    def __init__(self) -> None:
        self._hits: defaultdict[str, deque[float]] = defaultdict(deque)

    def try_acquire(self, key: str, limit: int) -> bool:
        now = time.monotonic()
        hits = self._hits[key]
        while hits and now - hits[0] >= 60:
            hits.popleft()
        if len(hits) >= limit:
            return False
        hits.append(now)
        return True
