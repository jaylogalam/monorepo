# FastAPI Server — Architecture

Python backend in the monorepo (`servers/fastapi`). It is planned to host document search with retrieval-augmented generation (RAG).

## Tech Stack

### Current

| Layer | Technology | Version (locked) | Notes |
| --- | --- | --- | --- |
| Language | Python | 3.13 | Pinned in `.python-version`; `requires-python = ">=3.13"` |
| Web framework | FastAPI (`fastapi[standard]`) | 0.165.0 | App defined in `src/app.py`, exported from `src/main.py` |
| ASGI toolkit | Starlette | 1.10.0 | Pulled in by FastAPI |
| Validation / schemas | Pydantic | 2.14.4 | Pulled in by FastAPI |
| ASGI server | Uvicorn | 0.55.0 | Run through `fastapi dev` / `fastapi run` (FastAPI CLI 0.0.34) |
| HTTP client | httpx | 0.29.0 | Included with `fastapi[standard]` |
| Package manager | uv | — | Dependencies in `pyproject.toml`, locked in `uv.lock`; `package = false` |
| Monorepo integration | pnpm workspace + Turborepo | — | `package.json` wraps uv so `pnpm dev` / `turbo dev` start the server |

### Planned

| Layer | Technology | Status |
| --- | --- | --- |
| Vector store | PostgreSQL + pgvector | Chosen |
| Object storage | Cloudflare R2 | Chosen |
| LLM provider | TBD | Undecided |
| Embedding model | TBD | Undecided |
| RAG framework | TBD (plain code, LlamaIndex, or LangChain) | Undecided |
| Lint + format | Ruff | Planned |
| Type checking | mypy | Planned |
| Testing | pytest | Planned |
| Containerization | Docker | Planned |

## Running

From the repo root (via Turborepo) or from `servers/fastapi`:

```bash
pnpm dev     # uv run fastapi dev src/main.py --port ${PORT:-8000}
pnpm start   # uv run fastapi run src/main.py --port ${PORT:-8000}
```

The port defaults to `8000` and can be overridden with `PORT`.

## Endpoints

| Method | Path | Response |
| --- | --- | --- |
| GET | `/health` | `{"status": "ok"}` |
