from dataclasses import dataclass
from typing import Any
from urllib.parse import urlsplit

import jwt
from jwt.exceptions import PyJWKClientConnectionError, PyJWTError

from ask_docs.core.errors import ServiceUnavailableError


@dataclass(frozen=True)
class Claims:
    sub: str
    email: str
    email_verified: bool


class InvalidTokenError(Exception):
    """Raised when a bearer token fails structural or cryptographic verification."""


class KeySource:
    """Resolves the signing key for a token; tests swap in an in-memory one."""

    def __init__(self, jwks_url: str, *, lifespan: int = 3600, timeout: int = 5) -> None:
        # PyJWKClient caches keys and refetches the set on an unknown kid.
        self._client = jwt.PyJWKClient(
            jwks_url, cache_keys=True, lifespan=lifespan, timeout=timeout
        )

    def signing_key(self, token: str) -> Any:
        return self._client.get_signing_key_from_jwt(token).key


def origin_of(url: str) -> str:
    parts = urlsplit(url)
    return f"{parts.scheme}://{parts.netloc}"


def verify_token(token: str, *, keys: KeySource, issuer_url: str, leeway: int = 10) -> Claims:
    origin = origin_of(issuer_url)
    try:
        key = keys.signing_key(token)
        payload = jwt.decode(
            token,
            key,
            algorithms=["EdDSA"],
            issuer=origin,
            audience=origin,
            leeway=leeway,
            options={"require": ["exp", "sub"]},
        )
    except PyJWKClientConnectionError:
        raise ServiceUnavailableError("JWKS unreachable") from None
    except PyJWTError:
        raise InvalidTokenError from None
    return Claims(
        sub=str(payload["sub"]),
        email=str(payload.get("email", "")).lower(),
        email_verified=payload.get("emailVerified") is True,
    )
