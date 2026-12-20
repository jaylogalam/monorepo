from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession

from ask_docs.auth.deps import require_admin
from ask_docs.auth.models import Member
from ask_docs.core.config import Settings, get_settings
from ask_docs.core.db import get_session
from ask_docs.usage.schemas import UsageOut
from ask_docs.usage.service import get_today_usage

router = APIRouter()


@router.get("/usage", response_model=UsageOut)
async def read_usage(
    response: Response,
    _admin: Member = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
    settings: Settings = Depends(get_settings),
) -> UsageOut:
    response.headers["Cache-Control"] = "no-store"
    return await get_today_usage(session, settings)
