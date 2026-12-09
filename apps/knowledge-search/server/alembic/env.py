from sqlalchemy import create_engine

from alembic import context
from knowledge_search.config import get_settings
from knowledge_search.members import Base

target_metadata = Base.metadata


def run_migrations() -> None:
    engine = create_engine(get_settings().database_url_unpooled)
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


run_migrations()
