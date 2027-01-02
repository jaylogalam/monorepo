from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession

from auth.deps import require_admin
from auth.models import Member
from core.config import Settings, get_settings
from core.db import get_session
from usage.schemas import UsageOut
from usage.service import get_today_usage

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
