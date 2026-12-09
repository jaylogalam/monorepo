from fastapi import APIRouter, Depends
from pydantic import BaseModel

from knowledge_search.members import Member, current_member

router = APIRouter()


class MeResponse(BaseModel):
    id: str
    email: str
    role: str


@router.get("/me")
async def me(member: Member = Depends(current_member)) -> MeResponse:
    return MeResponse(id=str(member.id), email=member.email, role=member.role)
