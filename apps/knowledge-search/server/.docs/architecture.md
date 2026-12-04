# FastAPI Server — Architecture

Python backend in the monorepo (`apps/knowledge-search/server`).

## Layout

```
apps/knowledge-search/server/
  alembic/     # Alembic env and revisions for the knowledge_search schema
  alembic.ini
  src/
    app.py     # FastAPI app; routes
    main.py    # entry point: exports `app`; register routers here
    models.py  # SQLAlchemy models (knowledge_search schema)
    db.py      # engine and database queries
  pyproject.toml
  uv.lock
  package.json # pnpm scripts: dev, start
  .env.example # environment variables (copy to .env)
```

## Running

From the repo root (via Turborepo) or from `apps/knowledge-search/server`:

```bash
pnpm dev     # uv run fastapi dev src/main.py --port ${PORT:-8000}
pnpm start   # uv run fastapi run src/main.py --port ${PORT:-8000}
```

The port defaults to `8000` and can be overridden with `PORT`.

## Project Setup

Read from environment variables. Local values go in `.env` (gitignored); `.env.example` lists the names.

| Variable                          | Purpose                         |
| --------------------------------- | ------------------------------- |
| `DATABASE_URL`                    | PostgreSQL connection string    |
| `CLOUDFLARE_R2_ACCOUNT_ID`        | Builds the R2 endpoint URL      |
| `CLOUDFLARE_R2_ACCESS_KEY_ID`     | R2 S3-compatible API access key |
| `CLOUDFLARE_R2_SECRET_ACCESS_KEY` | R2 S3-compatible API secret key |
| `CLOUDFLARE_R2_BUCKET`            | R2 bucket name                  |

## Database

PostgreSQL on Neon, shared by every app in the monorepo. This app keeps its tables in its own `knowledge_search` schema and writes its files to R2 under the `knowledge-search/` key prefix, so other apps can share the database and the bucket. `pgvector` (`create extension vector;`) is used for embeddings once ingestion exists. Extensions are database-wide: create them in one migration and do not drop them in another app's `downgrade`.

Tables are SQLAlchemy 2.0 models in `src/models.py`; `src/db.py` holds the engine and the queries. Migrations are [Alembic](https://alembic.sqlalchemy.org) revisions in `alembic/versions/`. This app tracks them in its own table, `knowledge_search_alembic_version`, and Alembic only looks at the `knowledge_search` schema, so other apps' tables and migrations never mix with it.

`DATABASE_URL` in `.env` must be the **direct** (non-pooled) Neon string for migrations. Use the pooled string for the running server if you want one. `src/db.py` rewrites `postgresql://` to `postgresql+psycopg://` so SQLAlchemy uses psycopg 3.

From `apps/knowledge-search/server`:

```bash
uv run alembic revision --autogenerate -m "<name>"   # generate a revision from the models
uv run alembic upgrade head                           # apply pending migrations
uv run alembic current                                # show the applied revision
uv run alembic downgrade -1                           # undo the last migration
```

Writing a migration:

1. Change the models in `src/models.py`, then run `revision --autogenerate`.
2. Read the generated file in `alembic/versions/`. Autogenerate misses some changes (renames, constraint changes), so fix it by hand. Make `downgrade` undo exactly what `upgrade` does.
3. Run `upgrade head`, `downgrade -1`, then `upgrade head` again to check both directions.
4. Never edit or delete a revision that has been applied or committed. Write a new one.

## Endpoints

| Method | Path      | Response           |
| ------ | --------- | ------------------ |
| GET    | `/health` | `{"status": "ok"}` |

Errors use FastAPI's default body, `{"detail": "..."}`.
