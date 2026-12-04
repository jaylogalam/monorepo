# FastAPI Server — Architecture

Python backend in the monorepo (`servers/fastapi`).

## Layout

```
servers/fastapi/
  src/
    app.py     # FastAPI app; routes
    main.py    # entry point: exports `app`; register routers here
  pyproject.toml
  uv.lock
  .env.example # environment variables (copy to .env)
```

## Running

From the repo root (via Turborepo) or from `servers/fastapi`:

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

## Endpoints

| Method | Path      | Response           |
| ------ | --------- | ------------------ |
| GET    | `/health` | `{"status": "ok"}` |

Errors use FastAPI's default body, `{"detail": "..."}`.
