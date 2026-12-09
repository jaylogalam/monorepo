from dataclasses import dataclass
from functools import lru_cache
from typing import Any
from urllib.parse import urlsplit

import jwt
from fastapi import Depends, HTTPException, Request

from knowledge_search.config import Settings, get_settings

SIGN_IN_AGAIN = HTTPException(status_code=401, detail="Sign in again")


class KeySource:
    """Resolves the signing key for a token; tests swap in an in-memory one."""

    def __init__(self, jwks_url: str) -> None:
        # PyJWKClient caches keys and refetches the set on an unknown kid.
        self._client = jwt.PyJWKClient(jwks_url, cache_keys=True)

    def signing_key(self, token: str) -> Any:
        return self._client.get_signing_key_from_jwt(token).key


@lru_cache
def _default_key_source(neon_auth_url: str) -> KeySource:
    return KeySource(f"{neon_auth_url}/.well-known/jwks.json")


def get_key_source(settings: Settings = Depends(get_settings)) -> KeySource:
    return _default_key_source(settings.neon_auth_url)


@dataclass(frozen=True)
class Claims:
    sub: str
    email: str
    email_verified: bool


def origin_of(url: str) -> str:
    parts = urlsplit(url)
    return f"{parts.scheme}://{parts.netloc}"


def current_claims(
    request: Request,
    settings: Settings = Depends(get_settings),
    keys: KeySource = Depends(get_key_source),
) -> Claims:
    header = request.headers.get("Authorization", "")
    scheme, _, token = header.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise SIGN_IN_AGAIN
    origin = origin_of(settings.neon_auth_url)
    try:
        payload = jwt.decode(
            token,
            keys.signing_key(token),
            algorithms=["EdDSA"],
            issuer=origin,
            audience=origin,
            options={"require": ["exp", "sub"]},
        )
    except jwt.PyJWTError:
        raise SIGN_IN_AGAIN from None
    request.state.user_id = payload["sub"]
    return Claims(
        sub=payload["sub"],
        email=str(payload.get("email", "")).lower(),
        email_verified=payload.get("emailVerified") is True,
    )
