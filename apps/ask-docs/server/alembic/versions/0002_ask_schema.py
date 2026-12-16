"""ask: documents, chunks, usage, conversations, messages

Revision ID: 0002
Revises: 0001
"""

from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE documents (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            title text NOT NULL,
            file_type text NOT NULL,
            storage_key text NOT NULL,
            content_hash text UNIQUE,
            page_count int,
            status text NOT NULL DEFAULT 'ready',
            error_reason text,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            CONSTRAINT documents_file_type_valid CHECK (file_type IN ('pdf', 'docx', 'txt', 'md')),
            CONSTRAINT documents_status_valid
                CHECK (status IN ('queued', 'indexing', 'ready', 'failed'))
        )
        """
    )
    op.execute(
        """
        CREATE TABLE chunks (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
            chunk_index int NOT NULL,
            content text NOT NULL,
            page_number int,
            heading text,
            embedding vector(768),
            fts tsvector GENERATED ALWAYS AS (to_tsvector('english', content)) STORED,
            created_at timestamptz NOT NULL DEFAULT now()
        )
        """
    )
    op.execute("CREATE INDEX chunks_document_id_idx ON chunks (document_id)")
    op.execute("CREATE INDEX chunks_fts_idx ON chunks USING GIN (fts)")
    op.execute(
        "CREATE INDEX chunks_embedding_hnsw_idx ON chunks USING hnsw (embedding vector_cosine_ops)"
    )
    op.execute(
        """
        CREATE TABLE usage (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            usage_date date NOT NULL,
            scope text NOT NULL,
            key text NOT NULL,
            count int NOT NULL DEFAULT 0,
            updated_at timestamptz NOT NULL DEFAULT now(),
            CONSTRAINT usage_scope_valid CHECK (scope IN ('provider', 'member')),
            CONSTRAINT usage_unique UNIQUE (usage_date, scope, key)
        )
        """
    )
    op.execute(
        """
        CREATE TABLE conversations (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            member_id uuid NOT NULL REFERENCES members(id) ON DELETE CASCADE,
            title text NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        )
        """
    )
    op.execute(
        "CREATE INDEX conversations_member_updated_idx "
        "ON conversations (member_id, updated_at DESC)"
    )
    op.execute(
        """
        CREATE TABLE messages (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
            question text NOT NULL,
            answer text,
            status text NOT NULL,
            notice text,
            citations jsonb NOT NULL DEFAULT '[]'::jsonb,
            passages jsonb NOT NULL DEFAULT '[]'::jsonb,
            created_at timestamptz NOT NULL DEFAULT now(),
            CONSTRAINT messages_status_valid CHECK (
                status IN (
                    'answered', 'not_in_documents', 'answers_unavailable',
                    'daily_limit_reached', 'exact_word_only'
                )
            )
        )
        """
    )
    op.execute(
        "CREATE INDEX messages_conversation_created_idx ON messages (conversation_id, created_at)"
    )


def downgrade() -> None:
    op.execute("DROP TABLE messages")
    op.execute("DROP TABLE conversations")
    op.execute("DROP TABLE usage")
    op.execute("DROP TABLE chunks")
    op.execute("DROP TABLE documents")
