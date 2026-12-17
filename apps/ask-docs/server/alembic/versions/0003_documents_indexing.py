"""documents indexing jobs and chunk staging

Revision ID: 0003
Revises: 0002
"""

from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TABLE documents DROP CONSTRAINT documents_status_valid")
    op.execute(
        """
        ALTER TABLE documents ADD CONSTRAINT documents_status_valid
            CHECK (status IN ('queued', 'indexing', 'waiting_for_quota', 'ready', 'failed'))
        """
    )
    op.execute(
        """
        CREATE TABLE indexing_jobs (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
            kind text NOT NULL,
            status text NOT NULL DEFAULT 'queued',
            title text NOT NULL,
            file_type text NOT NULL,
            storage_key text NOT NULL,
            content_hash text NOT NULL,
            page_count int,
            total_chunks int NOT NULL DEFAULT 0,
            embedded_chunks int NOT NULL DEFAULT 0,
            error_reason text,
            resume_after timestamptz,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            finished_at timestamptz,
            CONSTRAINT indexing_jobs_kind_valid CHECK (kind IN ('index', 'replace')),
            CONSTRAINT indexing_jobs_status_valid
                CHECK (status IN ('queued', 'indexing', 'waiting_for_quota', 'done', 'failed')),
            CONSTRAINT indexing_jobs_file_type_valid
                CHECK (file_type IN ('pdf', 'docx', 'txt', 'md'))
        )
        """
    )
    op.execute(
        "CREATE INDEX indexing_jobs_document_created_idx "
        "ON indexing_jobs (document_id, created_at DESC)"
    )
    op.execute(
        "CREATE UNIQUE INDEX indexing_jobs_one_active_per_doc "
        "ON indexing_jobs (document_id) "
        "WHERE status IN ('queued', 'indexing', 'waiting_for_quota')"
    )
    op.execute(
        "ALTER TABLE chunks "
        "ADD COLUMN job_id uuid REFERENCES indexing_jobs(id) ON DELETE CASCADE, "
        "ADD COLUMN is_active boolean NOT NULL DEFAULT true"
    )
    op.execute("CREATE INDEX chunks_job_id_idx ON chunks (job_id) WHERE job_id IS NOT NULL")


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS chunks_job_id_idx")
    op.execute("ALTER TABLE chunks DROP COLUMN IF EXISTS is_active, DROP COLUMN IF EXISTS job_id")
    op.execute("DROP TABLE IF EXISTS indexing_jobs")
    op.execute("ALTER TABLE documents DROP CONSTRAINT documents_status_valid")
    op.execute(
        """
        ALTER TABLE documents ADD CONSTRAINT documents_status_valid
            CHECK (status IN ('queued', 'indexing', 'ready', 'failed'))
        """
    )
