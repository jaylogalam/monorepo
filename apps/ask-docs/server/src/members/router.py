import uuid

from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession

from auth.deps import require_admin
from auth.models import Member
from core.db import get_session
from members.schemas import (
    AddMemberIn,
    MemberListOut,
    MemberOut,
    UpdateMemberRoleIn,
)
from members.service import (
    add_member,
    list_members,
    remove_member,
    update_member_role,
)

router = APIRouter()


@router.get("/members", response_model=MemberListOut)
async def get_members(
    response: Response,
    _admin: Member = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
) -> MemberListOut:
    response.headers["Cache-Control"] = "no-store"
    return await list_members(session)


@router.post("/members", response_model=MemberOut, status_code=201)
async def create_member(
    payload: AddMemberIn,
    actor: Member = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
) -> MemberOut:
    return await add_member(session, actor, payload.email, payload.role)


@router.patch("/members/{member_id}", response_model=MemberOut)
async def patch_member_role(
    member_id: uuid.UUID,
    payload: UpdateMemberRoleIn,
    actor: Member = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
) -> MemberOut:
    return await update_member_role(session, actor, member_id, payload.role)


@router.delete("/members/{member_id}", status_code=204)
async def delete_member(
    member_id: uuid.UUID,
    actor: Member = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
) -> Response:
    await remove_member(session, actor, member_id)
    return Response(status_code=204)
