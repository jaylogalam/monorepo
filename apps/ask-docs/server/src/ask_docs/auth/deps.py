from functools import lru_cache

from fastapi import Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession

from ask_docs.auth.jwks import Claims, InvalidTokenError, KeySource, verify_token
from ask_docs.auth.models import Member
from ask_docs.auth.service import resolve_member
from ask_docs.core.config import Settings, get_settings
from ask_docs.core.db import get_session

SIGN_IN_AGAIN = HTTPException(status_code=401, detail="Sign in again")
NOT_ALLOWED = HTTPException(status_code=403, detail="Ask an admin for access")
ADMIN_REQUIRED = HTTPException(status_code=403, detail="Admin access required")
ADMIN_ROLES = frozenset({"admin", "superadmin"})


@lru_cache
def _default_key_source(neon_auth_url: str) -> KeySource:
    return KeySource(f"{neon_auth_url}/.well-known/jwks.json")


def get_key_source(settings: Settings = Depends(get_settings)) -> KeySource:
    return _default_key_source(settings.neon_auth_url)


def current_claims(
    request: Request,
    settings: Settings = Depends(get_settings),
    keys: KeySource = Depends(get_key_source),
) -> Claims:
    header = request.headers.get("Authorization", "")
    scheme, _, token = header.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise SIGN_IN_AGAIN
    try:
        claims = verify_token(token, keys=keys, issuer_url=settings.neon_auth_url)
    except InvalidTokenError:
        raise SIGN_IN_AGAIN from None
    request.state.user_id = claims.sub
    return claims


async def current_member(
    claims: Claims = Depends(current_claims),
    session: AsyncSession = Depends(get_session),
) -> Member:
    member = await resolve_member(session, claims)
    if member is None:
        raise NOT_ALLOWED
    return member


async def require_admin(member: Member = Depends(current_member)) -> Member:
    if member.role not in ADMIN_ROLES:
        raise ADMIN_REQUIRED
    return member
