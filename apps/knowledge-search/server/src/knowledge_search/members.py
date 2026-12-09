import uuid
from datetime import datetime

from fastapi import Depends, HTTPException
from sqlalchemy import CheckConstraint, DateTime, String, func, select, text
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from knowledge_search.auth import Claims, current_claims
from knowledge_search.db import get_session


class Base(DeclarativeBase):
    pass


class Member(Base):
    __tablename__ = "members"
    __table_args__ = (
        CheckConstraint("email = lower(email)", name="members_email_lower"),
        CheckConstraint("role in ('admin','member')", name="members_role_valid"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True, server_default=text("gen_random_uuid()")
    )
    email: Mapped[str] = mapped_column(String, unique=True)
    user_id: Mapped[uuid.UUID | None] = mapped_column(unique=True)
    role: Mapped[str] = mapped_column(String)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


async def seed_admins(session: AsyncSession, emails: list[str]) -> None:
    for email in emails:
        await session.execute(
            insert(Member)
            .values(email=email.lower(), role="admin")
            .on_conflict_do_nothing(index_elements=["email"])
        )
    await session.commit()


NOT_ALLOWED = HTTPException(status_code=403, detail="Ask an admin for access")


def _as_uuid(value: str) -> uuid.UUID | None:
    try:
        return uuid.UUID(value)
    except ValueError:
        return None


async def current_member(
    claims: Claims = Depends(current_claims),
    session: AsyncSession = Depends(get_session),
) -> Member:
    user_id = _as_uuid(claims.sub)
    if user_id is None:
        raise NOT_ALLOWED
    member = await session.scalar(select(Member).where(Member.user_id == user_id))
    if member is not None:
        return member
    # Matching by email only when verified stops someone claiming an email they don't own.
    if not claims.email_verified or not claims.email:
        raise NOT_ALLOWED
    member = await session.scalar(
        select(Member).where(func.lower(Member.email) == claims.email, Member.user_id.is_(None))
    )
    if member is None:
        raise NOT_ALLOWED
    member.user_id = user_id
    await session.commit()
    return member
