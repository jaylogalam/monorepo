import uuid
from typing import cast

from fastapi import HTTPException
from sqlalchemy import case, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from ask_docs.auth.deps import ADMIN_ROLES
from ask_docs.auth.models import Member
from ask_docs.members.schemas import AssignableRole, MemberListOut, MemberOut, MemberRole


def serialize_member(member: Member) -> MemberOut:
    return MemberOut(
        id=str(member.id),
        email=member.email,
        role=cast(MemberRole, member.role),
        signed_in=member.user_id is not None,
        created_at=member.created_at,
    )


async def list_members(session: AsyncSession) -> MemberListOut:
    role_rank = case(
        (Member.role == "superadmin", 0),
        (Member.role == "admin", 1),
        else_=2,
    )
    rows = await session.scalars(select(Member).order_by(role_rank, Member.email.asc()))
    return MemberListOut(members=[serialize_member(member) for member in rows.all()])


async def add_member(
    session: AsyncSession, actor: Member, email: str, role: AssignableRole
) -> MemberOut:
    if role == "admin" and actor.role != "superadmin":
        raise HTTPException(status_code=403, detail="Only a superadmin can add admins")

    member = Member(email=email, role=role)
    session.add(member)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=409, detail="This email is already on the allowlist"
        ) from None
    await session.refresh(member)
    return serialize_member(member)


async def _lock_target_and_admins(
    session: AsyncSession, member_id: uuid.UUID
) -> tuple[Member | None, int]:
    locked = list(
        (
            await session.scalars(
                select(Member)
                .where(or_(Member.id == member_id, Member.role.in_(ADMIN_ROLES)))
                .with_for_update()
            )
        ).all()
    )
    target = next((m for m in locked if m.id == member_id), None)
    elevated_count = sum(1 for m in locked if m.role in ADMIN_ROLES)
    return target, elevated_count


async def update_member_role(
    session: AsyncSession, actor: Member, member_id: uuid.UUID, role: AssignableRole
) -> MemberOut:
    if actor.role != "superadmin":
        raise HTTPException(status_code=403, detail="Only a superadmin can change roles")

    target, elevated_count = await _lock_target_and_admins(session, member_id)
    if target is None:
        raise HTTPException(status_code=404, detail="Member not found")
    if target.role == "superadmin":
        raise HTTPException(status_code=403, detail="Superadmins cannot be demoted")
    if target.role == "admin" and role == "member" and elevated_count <= 1:
        raise HTTPException(status_code=409, detail="You can't demote the last admin.")

    target.role = role
    await session.commit()
    await session.refresh(target)
    return serialize_member(target)


async def remove_member(session: AsyncSession, actor: Member, member_id: uuid.UUID) -> None:
    target, elevated_count = await _lock_target_and_admins(session, member_id)
    if target is None:
        raise HTTPException(status_code=404, detail="Member not found")
    if target.role == "superadmin":
        raise HTTPException(status_code=403, detail="Superadmins cannot be removed")
    if target.role == "admin" and elevated_count <= 1:
        raise HTTPException(status_code=409, detail="You can't remove the last admin.")
    if target.role == "admin" and actor.role != "superadmin":
        raise HTTPException(status_code=403, detail="Only a superadmin can remove admins")

    await session.delete(target)
    await session.commit()
