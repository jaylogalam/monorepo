# ask-docs-server

FastAPI server for AskDocs, a uv project (Python 3.13).

## Prerequisites

- [uv](https://docs.astral.sh/uv/) and Docker (for the local Postgres).
- `docker compose up -d` from `apps/ask-docs/`.

## Setup

```bash
cp .env.example .env    # then fill in NEON_AUTH_URL and ADMIN_EMAILS
uv sync
pnpm --filter ask-docs-server migrate
```

## Commands

Run from the repo root with `pnpm --filter ask-docs-server <script>`:

| Script | Does |
| --- | --- |
| `dev` | Runs the server on port 8000 with reload. |
| `lint` | Ruff check and format check. |
| `typecheck` | mypy on `src` and `tests`. |
| `test` | pytest against the compose Postgres; tokens come from a fake JWKS. |
| `migrate` | `alembic upgrade head` using `DATABASE_URL_UNPOOLED`. |

Layout (`src/ask_docs/`):

- `main.py` — app factory, lifespan, CORS, observability middleware, routers
- `core/` — `config.py`, `db.py`, `errors.py` (503 outage handlers), `logging.py` (pure ASGI JSON logs + security headers)
- `health/` — `GET /health`
- `auth/` — Neon Auth JWKS (`jwks.py`), `Member` model (`models.py`), allowlist/seeding (`service.py`), dependencies (`deps.py`), and `GET /me` (`router.py`)
