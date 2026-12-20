from fastapi import APIRouter, Depends, Response

from ask_docs.auth.deps import current_member
from ask_docs.auth.models import Member
from ask_docs.auth.schemas import MeResponse

router = APIRouter()


@router.get("/me", response_model=MeResponse)
async def me(response: Response, member: Member = Depends(current_member)) -> MeResponse:
    response.headers["Cache-Control"] = "no-store"
    return MeResponse(id=str(member.id), email=member.email, role=member.role)
