# knowledge-search-server

FastAPI server for Knowledge Search, a uv project (Python 3.13).

## Prerequisites

- [uv](https://docs.astral.sh/uv/) and Docker (for the local Postgres).
- `docker compose up -d` from `apps/knowledge-search/`.

## Setup

```bash
cp .env.example .env    # then fill in NEON_AUTH_URL and ADMIN_EMAILS
uv sync
pnpm --filter knowledge-search-server migrate
```

## Commands

Run from the repo root with `pnpm --filter knowledge-search-server <script>`:

| Script | Does |
| --- | --- |
| `dev` | Runs the server on port 8000 with reload. |
| `lint` | Ruff check and format check. |
| `typecheck` | mypy on `src` and `tests`. |
| `test` | pytest against the compose Postgres; tokens come from a fake JWKS. |
| `migrate` | `alembic upgrade head` using `DATABASE_URL_UNPOOLED`. |

Layout: see ARCHITECTURE.md, Code Layout.
