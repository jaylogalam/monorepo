# ask-docs-server

FastAPI server for AskDocs, a uv project (Python 3.13).

## Prerequisites

- [uv](https://docs.astral.sh/uv/) and Docker (for local Postgres and RustFS).
- `docker compose up -d` from `apps/ask-docs/`.

## Setup

```bash
cp .env.example .env    # fill in NEON_AUTH_URL and ADMIN_EMAILS (GEMINI_API_KEY, GROQ_API_KEY, S3_* optional locally)
uv sync
uv run alembic upgrade head
```

## Commands

Run inside `apps/ask-docs/server/`:

| Command | Does |
| --- | --- |
| `uv run uvicorn ask_docs.main:app --reload --port 8000` | Runs the server on port 8000 with reload. |
| `uv run ruff check . && uv run ruff format --check .` | Ruff check and format check. |
| `uv run mypy src tests` | mypy on `src` and `tests`. |
| `uv run pytest` | pytest against the compose Postgres; tokens come from a fake JWKS. |
| `uv run alembic upgrade head` | Runs migrations using `DATABASE_URL_UNPOOLED`. |

Layout (`src/ask_docs/`):

- `main.py` — app factory, lifespan, CORS, observability middleware, routers
- `core/` — `config.py`, `db.py`, `errors.py` (503 outage handlers), `logging.py` (pure ASGI JSON logs + security headers)
- `health/` — `GET /health`
- `auth/` — Neon Auth JWKS (`jwks.py`), `Member` model (`models.py`), allowlist/seeding (`service.py`), dependencies (`deps.py`), and `GET /me` (`router.py`)
- `documents/` — `Document`/`IndexingJob` models (`models.py`), S3 read/write/delete & presigned URL client (`storage.py`), PDF/DOCX/TXT/MD parser & chunker (`parser.py`), resumable indexing worker (`worker.py`), and `/documents` list, upload, replace, retry, delete, and `/file` routes (`schemas.py`, `service.py`, `router.py`)
- `ask/` — `Conversation`/`Message` models (`models.py`), hybrid vector+FTS RRF retrieval & exact-word fallback (`retrieval.py`), Gemini/Groq providers (`providers.py`), PT daily & RPM quotas (`quota.py`), SSE answer orchestrator (`service.py`), and `/ask`, `/ask/quota`, `/conversations` routes (`router.py`)
