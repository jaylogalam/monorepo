import uuid

from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession

from ask_docs.auth.deps import require_admin
from ask_docs.auth.models import Member
from ask_docs.core.db import get_session
from ask_docs.members.schemas import (
    AddMemberIn,
    MemberListOut,
    MemberOut,
    UpdateMemberRoleIn,
)
from ask_docs.members.service import (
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
