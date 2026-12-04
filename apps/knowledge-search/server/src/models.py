import uuid
from datetime import datetime

from sqlalchemy import BigInteger, CheckConstraint, DateTime, MetaData, Text, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

SCHEMA = "knowledge_search"


class Base(DeclarativeBase):
    metadata = MetaData(schema=SCHEMA)


class Document(Base):
    __tablename__ = "documents"
    __table_args__ = (CheckConstraint("size_bytes > 0", name="documents_size_bytes_check"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(Text)
    size_bytes: Mapped[int] = mapped_column(BigInteger)
    file_key: Mapped[str] = mapped_column(Text, unique=True)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
