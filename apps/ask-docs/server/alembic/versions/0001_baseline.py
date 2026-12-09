"""baseline: pgvector and members

Revision ID: 0001
Revises:
"""

from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")
    op.execute(
        """
        CREATE TABLE members (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            email text NOT NULL UNIQUE,
            user_id uuid UNIQUE,
            role text NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(),
            CONSTRAINT members_email_lower CHECK (email = lower(email)),
            CONSTRAINT members_role_valid CHECK (role IN ('admin', 'member'))
        )
        """
    )


def downgrade() -> None:
    op.execute("DROP TABLE members")
