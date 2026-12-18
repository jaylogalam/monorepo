import uuid

from sqlalchemy import select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from ask_docs.auth.jwks import Claims
from ask_docs.auth.models import Member


def _as_uuid(value: str) -> uuid.UUID | None:
    try:
        return uuid.UUID(value)
    except ValueError:
        return None


async def seed_admins(session: AsyncSession, emails: list[str]) -> None:
    unique_emails = sorted({e.strip().lower() for e in emails if e.strip()})
    if not unique_emails:
        return
    await session.execute(
        insert(Member)
        .values([{"email": email, "role": "superadmin"} for email in unique_emails])
        .on_conflict_do_update(index_elements=["email"], set_={"role": "superadmin"})
    )
    await session.commit()


async def resolve_member(session: AsyncSession, claims: Claims) -> Member | None:
    user_id = _as_uuid(claims.sub)
    if user_id is None:
        return None

    member = await session.scalar(select(Member).where(Member.user_id == user_id))
    if member is not None:
        return member

    # Matching by email only when verified stops someone claiming an email they don't own.
    if not claims.email_verified or not claims.email:
        return None

    linked: Member | None = await session.scalar(
        update(Member)
        .where(Member.email == claims.email, Member.user_id.is_(None))
        .values(user_id=user_id)
        .returning(Member)
    )
    if linked is not None:
        await session.commit()
        return linked

    # If a concurrent first sign-in linked this user_id first, read the committed row.
    return await session.scalar(select(Member).where(Member.user_id == user_id))
