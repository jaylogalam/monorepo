import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, String, func, text
from sqlalchemy.orm import Mapped, mapped_column

from ask_docs.core.db import Base


class Member(Base):
    __tablename__ = "members"
    __table_args__ = (
        CheckConstraint("email = lower(email)", name="members_email_lower"),
        CheckConstraint("role in ('superadmin','admin','member')", name="members_role_valid"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True, server_default=text("gen_random_uuid()")
    )
    email: Mapped[str] = mapped_column(String, unique=True)
    user_id: Mapped[uuid.UUID | None] = mapped_column(unique=True)
    role: Mapped[str] = mapped_column(String)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
