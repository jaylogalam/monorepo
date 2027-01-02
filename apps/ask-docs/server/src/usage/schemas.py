from pydantic import BaseModel


class ProviderUsageOut(BaseModel):
    key: str
    label: str
    used: int
    limit: int
    remaining: int


class UserUsageOut(BaseModel):
    member_id: str
    email: str
    used: int
    limit: int


class UsageOut(BaseModel):
    date: str
    resets_at: str
    providers: list[ProviderUsageOut]
    daily_member_limit: int
    users: list[UserUsageOut]
