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
| Background jobs | Ingestion worker process, jobs stored in PostgreSQL | Chosen |
| Database migrations | TBD | Undecided |
| Email provider | TBD | Undecided |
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

### Planned

Endpoints planned for [Knowledge Search](../../../docs/knowledge-search.md#3-features). Paths may still change. Every endpoint except `/health` and the login endpoints needs a logged-in user once [Authentication](../../../docs/knowledge-search.md#37-authentication-and-per-user-libraries) exists.

| Method | Path | Purpose | Feature |
| --- | --- | --- | --- |
| POST | `/documents` | Upload a file (multipart) | 3.1 |
| GET | `/documents` | List documents, 50 per page; sort by name or upload date; filters | 3.2, 3.6 |
| GET | `/documents/{id}/file` | Redirect to a signed R2 link valid for 5 minutes; optional `page` | 3.2, 3.4, 3.8 |
| DELETE | `/documents/{id}` | Delete the file, info, chunks, and job | 3.2 |
| POST | `/documents/{id}/ingest` | Retry a failed ingestion | 3.3 |
| GET | `/search` | Semantic search; up to 10 passages | 3.4 |
| POST | `/documents/urls` | Add a web page as a document | 3.5 |
| PUT | `/documents/{id}/tags` | Set a document's tags | 3.6 |
| GET, POST | `/collections` | List or create collections | 3.6 |
| PATCH, DELETE | `/collections/{id}` | Rename or delete a collection; add or remove documents | 3.6 |
| POST | `/auth/signup`, `/auth/login`, `/auth/logout` | Accounts and sessions | 3.7 |
| POST | `/auth/password-reset`, `/auth/password-reset/confirm` | Reset a forgotten password | 3.7 |
| DELETE | `/account` | Delete the account and all its data | 3.7 |
| POST | `/questions` | Ask a question; answer streamed with Server-Sent Events | 3.8 |
| POST, DELETE | `/shares`, `/shares/{id}` | Share or stop sharing a document or collection | 3.9 |
| POST | `/teams`, `/teams/{id}/members` | Create a team library and add members | 3.9 |
| GET, POST | `/conversations` | List or start conversations | 3.10 |
| GET, PATCH, DELETE | `/conversations/{id}` | Open, rename, or delete a conversation | 3.10 |
| POST | `/conversations/{id}/messages` | Ask a follow-up; answer streamed with Server-Sent Events | 3.10 |

Errors return a JSON body with a short code and a readable reason, which the frontend shows to the user.
