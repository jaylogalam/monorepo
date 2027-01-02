import re
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, field_validator

MemberRole = Literal["superadmin", "admin", "member"]
AssignableRole = Literal["admin", "member"]

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class MemberOut(BaseModel):
    id: str
    email: str
    role: MemberRole
    signed_in: bool
    created_at: datetime


class MemberListOut(BaseModel):
    members: list[MemberOut]


class AddMemberIn(BaseModel):
    email: str
    role: AssignableRole = "member"

    @field_validator("email")
    @classmethod
    def _validate_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not normalized or len(normalized) > 254 or not _EMAIL_RE.match(normalized):
            raise ValueError("Enter a valid email address")
        return normalized


class UpdateMemberRoleIn(BaseModel):
    role: AssignableRole
