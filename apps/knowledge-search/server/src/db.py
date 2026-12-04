import os
import uuid
from functools import cache

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from models import Document


def database_url() -> str:
    load_dotenv()
    # Neon gives `postgresql://`, which SQLAlchemy maps to psycopg2; we use psycopg 3.
    return os.environ["DATABASE_URL"].replace("postgresql://", "postgresql+psycopg://", 1)


@cache
def engine():
    return create_engine(database_url())


def insert_document(id: uuid.UUID, name: str, size_bytes: int, file_key: str) -> Document:
    with Session(engine(), expire_on_commit=False) as session:
        document = Document(id=id, name=name, size_bytes=size_bytes, file_key=file_key)
        session.add(document)
        session.commit()
        session.refresh(document)
        return document
