# AskDocs: Architecture

# 1. Decisions

| ID | Decision | Choice | Reason | Date |
| --- | --- | --- | --- | --- |
| Q1 | Server language | FastAPI (Python, uv). | Python has the strongest PDF and DOCX parsing libraries. | 2026-12-09 |
| Q2 | Web stack | React, Vite, Tailwind, shadcn/ui components installed in `web/src/components/ui/`. | The monorepo's template and the developer's defaults; the components live in the app, not the shared `@workspace/ui`, so AskDocs keeps its own look. | 2026-12-13 |
| Q3 | Database and vectors | Neon Postgres with pgvector. | One free database holds documents, vectors, and full-text search. | 2026-12-09 |
| Q4 | Embeddings | Gemini embedding API. | Free batched quota covers indexing and keeps the server small. | 2026-12-09 |
| Q5 | Answer model | Gemini Flash-Lite with Groq fallback. | The only free setup that covers 200 questions a day. | 2026-12-09 |
| Q6 | Auth | Neon Auth, JWT checked by the server. | Free, on the same provider, and no password code to write. | 2026-12-09 |
| Q7 | File storage | Neon Object Storage. | 5 GB free without a payment card. | 2026-12-09 |
| Q8 | Hosting | Vercel for the web app, Render for the server. | Both free, and Vercel serves the static app without sleeping. | 2026-12-09 |
| Q9 | RAG framework | Plain code. | A framework adds memory and hides retrieval for six small steps. | 2026-12-09 |
| Q10 | Retrieval | Hybrid vector and full-text search with Reciprocal Rank Fusion, no reranker. | Exact terms matter in company documents, and full text costs no quota. | 2026-12-09 |
| Q11 | Chunks and citations | About 500 tokens within page and heading bounds. | Each chunk maps to exactly one page or heading. | 2026-12-09 |
| Q12 | Indexing runner | In-process worker backed by a jobs table. | Render has no free workers and restarts at any time. | 2026-12-09 |
| Q13 | Sleeping server | No keep-alive ping; pages poll while indexing. | Accepts a 1-minute wake-up in exchange for no outside service. | 2026-12-09 |
| Q14 | Membership | Invite-only allowlist with `member`, `admin`, and immutable operator-seeded `superadmin` (`ADMIN_EMAILS`). | Protects shared free quotas from strangers and prevents demoting or removing operator owners. | 2026-12-17 |
| Q15 | Local development | Docker Compose for Postgres and RustFS (replacing archived MinIO); Neon Auth `dev` branch. | Local data stays local, and sign-in uses the production code path. | 2026-12-17 |
| Q16 | CI | GitHub Actions with service containers. | Same images as local development, and no Neon key in CI. | 2026-12-09 |
| Q17 | Monitoring | JSON logs and a usage table, no error tracker. | Render logs suffice for one server, and quota is the main concern. | 2026-12-09 |
| Q18 | Answer streaming | Server-Sent Events. | Works through Render's proxy without WebSockets. | 2026-12-09 |
| Q20 | Embedding model | `gemini-embedding-2` at 768 dimensions. | Its free-tier limits are measured and match this table; 768 halves storage against 1,536. | 2026-12-10 |

# 2. Tech Stack

| Layer | Choice |
| --- | --- |
| Web | React, TypeScript, Vite, Tailwind, shadcn/ui in the app (Constraints 4, Q2) |
| Server | FastAPI on Python with uv (Constraints 4, Q1) |
| Database access | SQLAlchemy, Alembic, psycopg (Q1) |
| Database | Neon Postgres with pgvector (Constraints 5, Q3) |
| File storage | Neon Object Storage through boto3; RustFS locally and in CI (Q7, Q15) |
| Auth | Neon Auth (Managed Better Auth); server checks JWTs against JWKS (Q6) |
| Embeddings | Gemini embedding API through `google-genai`: `gemini-embedding-2` at 768 dimensions (Q4, Q20) |
| Answer model | Gemini 3.5 Flash-Lite; fallback Groq `openai/gpt-oss-120b` through `openai` (Q5) |
| RAG pipeline | Plain code, no framework (Q9) |
| Answer streaming | Server-Sent Events (Q18) |
| Hosting | Vercel (web), Render free web service (server) (Constraints 5, Q8) |
| Local services | Docker Compose: `pgvector/pgvector`, RustFS (Q15) |
| Checks | oxlint, `tsc`, Vitest, Playwright (web); Ruff, mypy, pytest (server); GitHub Actions (Q16) |

Library versions live in `web/package.json` and `server/pyproject.toml`.

# 3. System Overview

```mermaid
flowchart LR
  B[Browser: web app] -->|sign in| A[Neon Auth]
  B -->|REST and SSE with JWT| S[Server]
  S -->|JWKS| A
  S --> P[(Postgres + pgvector)]
  S --> O[(Object Storage)]
  S --> E[Gemini embeddings]
  S --> L[Gemini Flash-Lite]
  S -. 429 or 5xx .-> G[Groq]
```

Requests flow from the browser to the server; the server alone calls the database, storage, and model providers.

- **Web app:** a static React app on Vercel that signs in through Neon Auth and calls the server with the session JWT.
- **Neon Auth:** stores users and sessions in the `neon_auth` schema and publishes the JWKS the server checks tokens against.
- **Server:** a FastAPI app on Render that serves the API, runs the indexing worker in the same process, and enforces access and quotas.
- **Postgres + pgvector:** holds documents, chunks with their vectors and full-text index, indexing jobs, members, conversations, messages, and usage counts.
- **Object Storage:** holds the original uploaded files, read through short-lived signed links.
- **Gemini embeddings:** turns chunks and questions into vectors.
- **Gemini Flash-Lite and Groq:** write answers from passages; Groq is used only when Gemini is rate limited or failing.

# 4. Limits and Quotas

| Limit | Over the limit |
| --- | --- |
| Upload size, 20 MB per file | 413 with "Files must be 20 MB or smaller". |
| Library size, 1,000 documents | 409 with "The library is full (1,000 documents)". |
| Member answers, 30 a day | Passages with "Daily question limit reached; resets at 00:00 PT" (applies per user — member and admin — and counts calls to the answer LLM). |
| Gemini Flash-Lite, 500 requests a day and 15 a minute | Falls back to Groq. |
| Groq, 100 requests a day and 10 a minute | Passages with "Answers are unavailable until 00:00 PT". |
| Gemini embeddings, 1,000 requests a day and 100 a minute | Search uses full text only; indexing waits for the reset. Whether a 100-text batch counts as one request or 100 is measured in P12. |
| Server memory, 512 MB | One document at a time keeps memory bounded (NFR-12). |
| Database 1 GB, file storage 5 GB | The 1,000-document limit keeps usage below both (NFR-8). |

# 5. Deployment

| Environment | Web | Server | Database and storage | Auth | Access |
| --- | --- | --- | --- | --- | --- |
| Local | Vite dev server | `uv run` on the host | Docker Compose: Postgres + pgvector, RustFS | Neon Auth on the `dev` branch | The developer |
| CI | Built, not served | Tests only | GitHub Actions service containers: Postgres + pgvector, RustFS | Fake JWKS | GitHub Actions |
| Production | Vercel | Render free web service | Neon `main` branch and its Object Storage | Neon Auth on `main` | Allowlisted users |

1. Only the `main` branch deploys; Vercel preview deployments are off.
2. Migrations run with `alembic upgrade head` in the Render start command, before `uvicorn` starts.
3. The production server allows CORS from the production web origin only.
4. Real provider API keys exist only in production and local `.env` files; CI never calls a model provider.

Release steps:

1. Merge a pull request with passing CI into `main`.
2. Vercel builds and deploys the web app.
3. Render builds the server, runs migrations, and starts it.
4. Open the app, sign in, and ask one question from the question set.

# 6. Failure Modes

| Situation | Behavior | Recovery |
| --- | --- | --- |
| Server asleep | The web app shows "Starting the server…" for up to 90 s. | Automatic on the first request. |
| Server restarted mid-indexing | Jobs stop; finished batches are kept. | Automatic at the next start. |
| Gemini answer quota used up or Gemini down | Answers come from Groq. | Automatic at 00:00 PT or when Gemini recovers. |
| Groq also unavailable | Passages with "Answers are unavailable until 00:00 PT" or "right now". | Automatic when either provider recovers. |
| Embedding quota used up | Search uses full text only; indexing waits. | Automatic at 00:00 PT. |
| Neon database unreachable | Requests get 503 "The service is unavailable; try again shortly". | Automatic when Neon recovers. |
| Object Storage unreachable | Uploads and file links fail with 503; search and answers keep working. | Automatic when storage recovers. |
| Neon Auth unreachable | Sign-in fails; existing sessions keep working while the JWKS is cached. | Automatic when Neon Auth recovers. |
| Render free hours used up (750 a month) | The server is suspended until the next month. | Automatic at the start of the month; the server sleeps when idle, so it uses far fewer than 750 hours. |
| Free model removed by a provider | Calls to that model fail and fall through to the other provider. | Manual: update the pinned model ID. |

# 7. Observability

| Signal | What is recorded | Where | Serves |
| --- | --- | --- | --- |
| Request logs | Request ID, route, status, latency, user ID, as JSON lines. | Render logs | NFR-1, NFR-2, NFR-4 |
| Provider calls | Provider, model, token counts, latency, and 429 or 5xx status. | Render logs | NFR-7 |
| Job events | Job ID, document ID, state change, batch count, error kind. | Render logs | FR-15, FR-18, NFR-3 |
| Usage counts | Daily requests per provider and answers per user. | `usage` table, Usage page | FR-27, FR-29 |
| Answer quality | Question-set results per release. | Run by hand, noted in PROJECT.md | NFR-5, NFR-6 |

Never recorded: document text, questions, answers, passages, or tokens (NFR-10).

Alerts: none; the admin watches quota use on the Usage page.

# 8. Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| A provider cuts its free quota or removes a model. | Fewer answers a day, or answers stop until the model ID is changed. | Fallback provider (Q5), passages without answers (FR-26), and quota view (FR-29). |
| No one has the app open while documents index. | Indexing stalls until the next visit. | Polling and banner on the Documents page (FR-17). |
| The threshold is set too high or too low. | Good questions get "Not in the documents", or weak passages get answered. | Tune with the question set before release (Q19, NFR-6). |
| DOCX citations point to a heading, not a page. | A member reads a whole section to find the passage. | Headings are recorded per chunk (FR-24). |
| A parser exceeds 512 MB on a large PDF. | The server restarts and the job repeats. | Page-by-page parsing and one job at a time (NFR-12). |
