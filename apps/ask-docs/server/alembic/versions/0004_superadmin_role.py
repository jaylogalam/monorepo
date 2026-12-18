"""superadmin role on members

Revision ID: 0004
Revises: 0003
"""

from alembic import op

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TABLE members DROP CONSTRAINT members_role_valid")
    op.execute(
        """
        ALTER TABLE members ADD CONSTRAINT members_role_valid
            CHECK (role IN ('superadmin', 'admin', 'member'))
        """
    )


def downgrade() -> None:
    op.execute("UPDATE members SET role = 'admin' WHERE role = 'superadmin'")
    op.execute("ALTER TABLE members DROP CONSTRAINT members_role_valid")
    op.execute(
        """
        ALTER TABLE members ADD CONSTRAINT members_role_valid
            CHECK (role IN ('admin', 'member'))
        """
    )
