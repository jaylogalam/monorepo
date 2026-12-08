# Knowledge Search server

FastAPI backend for Knowledge Search (`knowledge-search-server`). This file covers how to run and work on the server. The design (data model, endpoints, decisions) is in [ARCHITECTURE.md](../ARCHITECTURE.md).

# Layout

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

# Running

From the repo root:

```bash
pnpm --filter knowledge-search-server dev     # uv run fastapi dev src/main.py --port ${PORT:-8000}
pnpm --filter knowledge-search-server start   # uv run fastapi run src/main.py --port ${PORT:-8000}
```

The port defaults to `8000` and can be overridden with `PORT`.

# Environment variables

Read from the environment. Local values go in `.env` (gitignored); `.env.example` lists the names.

| Variable                          | Purpose                         |
| --------------------------------- | ------------------------------- |
| `DATABASE_URL`                    | PostgreSQL connection string    |
| `CLOUDFLARE_R2_ACCOUNT_ID`        | Builds the R2 endpoint URL      |
| `CLOUDFLARE_R2_ACCESS_KEY_ID`     | R2 S3-compatible API access key |
| `CLOUDFLARE_R2_SECRET_ACCESS_KEY` | R2 S3-compatible API secret key |
| `CLOUDFLARE_R2_BUCKET`            | R2 bucket name                  |

`DATABASE_URL` must be the **direct** (non-pooled) Neon string for migrations. Use the pooled string for the running server if you want one. `src/db.py` rewrites `postgresql://` to `postgresql+psycopg://` so SQLAlchemy uses psycopg 3.

# Migrations

Tables are SQLAlchemy 2.1 models in `src/models.py`; `src/db.py` holds the engine and the queries. Migrations are [Alembic](https://alembic.sqlalchemy.org) revisions in `alembic/versions/`. Where the schema lives and why is in [Data Model](../ARCHITECTURE.md#4-data-model).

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
