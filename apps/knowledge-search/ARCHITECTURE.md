# Knowledge Search: Architecture

# 1. Tech Stack

| Layer | Choice | Version |
| --- | --- | --- |
| Web | React, TypeScript, Vite, Tailwind, `@workspace/ui` (Constraints 4, Q2) | React 19, TypeScript 7, Vite 8, Tailwind 4 |
| Server | FastAPI on Python with uv (Constraints 4, Q1) | Python 3.13+, FastAPI not pinned |
| Database access | SQLAlchemy, Alembic, psycopg (Q1) | SQLAlchemy 2+, psycopg 3 |
| Database | Neon Postgres with pgvector (Constraints 5, Q3) | Postgres 17+, pgvector 0.8+ |
| File storage | Neon Object Storage through boto3; MinIO locally and in CI (Q7, Q15) | S3 API |
| Auth | Neon Auth (Managed Better Auth); server checks JWTs against JWKS (Q6) | Not pinned |
| Embeddings | Gemini embedding API through `google-genai` (Q4) | Model not decided yet (Q20) |
| Answer model | Gemini 3.5 Flash-Lite; fallback Groq `openai/gpt-oss-120b` through `openai` (Q5) | Pinned model IDs |
| RAG pipeline | Plain code, no framework (Q9) | — |
| Answer streaming | Server-Sent Events (Q18) | — |
| Hosting | Vercel (web), Render free web service (server) (Constraints 5, Q8) | — |
| Local services | Docker Compose: `pgvector/pgvector`, MinIO (Q15) | Compose 2+ |
| Checks | oxlint, `tsc` (web); Ruff, mypy, pytest (server); GitHub Actions (Q16) | — |

# 2. Code Layout

```
apps/knowledge-search/
  docker-compose.yml          # local Postgres + pgvector
  web/                        # knowledge-search-web
    vercel.json
    src/lib/auth.ts           # Neon Auth client and JWT
    src/lib/api-client.ts     # JWT header, wake-up banner
    src/pages/                # SignInPage, AskPage
    src/App.tsx               # routes and session guard
  server/                     # knowledge-search-server (uv project)
    alembic/versions/         # migrations
    src/knowledge_search/
      main.py                 # app factory, lifespan, CORS, routers
      config.py               # settings from the environment
      db.py                   # async engine and session
      logging.py              # JSON logs, request middleware
      auth.py                 # JWT check
      members.py              # Member model, admin seeding, current_member
      api/                    # health.py, me.py
    tests/                    # pytest with a fake JWKS
.github/workflows/knowledge-search.yml
```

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
- **Postgres + pgvector:** holds documents, chunks with their vectors and full-text index, indexing jobs, members, and usage counts.
- **Object Storage:** holds the original uploaded files, read through short-lived signed links.
- **Gemini embeddings:** turns chunks and questions into vectors.
- **Gemini Flash-Lite and Groq:** write answers from passages; Groq is used only when Gemini is rate limited or failing.

# 4. Components

| Part | Module | Role | Interface |
| --- | --- | --- | --- |
| Server | `api` | FastAPI routers, error mapping, and CORS. | HTTP endpoints |
| Server | `auth` | Checks the JWT against the JWKS and loads the user's role. | `current_user(request) -> User` |
| Server | `members` | Keeps the allowlist and roles, and seeds the operator's admins. | `add(email)`, `remove(email)`, `set_role(user_id, role)` |
| Server | `documents` | Validates uploads, stores files, and handles replace and delete. | `upload(file)`, `replace(doc_id, file)`, `delete(doc_id)` |
| Server | `storage` | Wraps the S3 API. Runs against MinIO in tests. | `put(key, data)`, `delete(key)`, `signed_url(key)` |
| Server | `parsing` | Extracts text with its page or heading for each file type. | `parse(data, file_type) -> list[Section]` |
| Server | `chunking` | Splits sections into chunks within page and heading bounds. | `chunk(sections) -> list[Chunk]` |
| Server | `embeddings` | Calls the embedding provider in batches. Fake in tests; test seam. | `embed_documents(texts)`, `embed_query(text)` |
| Server | `ingest` | Runs indexing jobs one document at a time from the jobs table. | `enqueue(doc_id)`, `run_worker()` |
| Server | `retrieval` | Runs vector and full-text search and fuses the results. | `search(query, k) -> list[Passage]` |
| Server | `llm` | Streams answers from Gemini with fallback to Groq. Fake in tests; test seam. | `stream_answer(question, passages)` |
| Server | `answers` | Checks limits, retrieves, applies the threshold, and emits SSE events. | `ask(user, question) -> AsyncIterator[Event]` |
| Server | `quotas` | Counts requests per user and provider, and checks limits. | `check_member(user)`, `record(provider, kind)`, `remaining()` |
| Web | `api-client` | Adds the JWT, reads SSE, and shows the wake-up banner. | `request(path)`, `stream(path, body)` |
| Web | `pages` | Sign-in, Ask, Documents, and Members screens. | Routes |

# 5. Main Flows

## 5.1 Sign-in and access

```mermaid
sequenceDiagram
  participant B as Web app
  participant A as Neon Auth
  participant S as Server
  participant P as Postgres
  B->>A: sign in (password or Google)
  A-->>B: session JWT
  B->>S: GET /me with JWT
  S->>A: fetch JWKS (cached)
  S->>P: find member by user ID or email
  alt on allowlist or operator admin
    S-->>B: user and role
  else not allowed
    S-->>B: 403 "Ask an admin for access"
  end
```

Covers: FR-1 to FR-3, FR-6, NFR-11.

## 5.2 Upload and indexing

```mermaid
flowchart TD
  U[Admin uploads file] --> V{Type, size, count, duplicate}
  V -. rejected .-> R[Show reason]
  V --> F[Store file, create job]
  F --> W[Worker picks oldest job]
  W --> X[Parse to sections]
  X -. no text or unreadable .-> FL[Mark failed with reason]
  X --> C[Chunk]
  C --> E[Embed next batch]
  E -. quota used up .-> Q[Wait for reset]
  Q --> E
  E --> M{More batches}
  M -- yes --> E
  M -- no --> SW[Swap in new chunks, mark ready]
```

Covers: FR-7 to FR-10, FR-13, FR-15, FR-16, FR-18, FR-19.

## 5.3 Asking a question

```mermaid
sequenceDiagram
  participant B as Web app
  participant S as Server
  participant E as Gemini embeddings
  participant P as Postgres
  participant L as Gemini or Groq
  B->>S: POST /ask (SSE)
  S->>E: embed question
  alt embedding quota used up
    S->>P: full-text search only
  else
    S->>P: vector and full-text search
  end
  S-->>B: passages
  alt below threshold
    S-->>B: "Not in the documents"
  else member over daily limit or no model available
    S-->>B: notice with reset time
  else
    S->>L: question and passages
    L-->>S: answer tokens
    S-->>B: tokens, then citations
  end
```

Covers: FR-20 to FR-27, NFR-1, NFR-2.

## 5.4 Waking the server

```mermaid
sequenceDiagram
  participant B as Web app
  participant S as Server
  B->>S: request
  alt no response within 3 s
    B->>B: show "Starting the server…"
    B->>S: GET /health until 200
  end
  S-->>B: response
  B->>B: hide banner, finish request
```

Covers: FR-28, NFR-4.

# 6. Design Rules

## 6.1 auth and members

1. The server accepts a request only with a JWT signed by a key in Neon Auth's JWKS, unexpired, and with the expected issuer; the JWKS is cached and refetched on an unknown key ID.
2. A user's role comes from the `members` table, matched by Neon Auth user ID, or by email on first sign-in; the role is never read from the token.
3. At start, every email in the operator's admin list is written to `members` as an admin if missing.
4. Removing an email deletes its `members` row, so the user's next request gets 403.
5. A user is matched to a `members` row by email only when the token's `emailVerified` is true, so nobody can claim an allowlisted email they don't own.

## 6.2 documents

1. The file type comes from the file's content signature and extension together; a mismatch is rejected.
2. A duplicate is a file whose SHA-256 hash matches a current document's file.
3. A replacement creates a new version row; the document's current version changes only when the new version's job finishes.
4. Deleting a document deletes its rows, chunks, and stored files in one transaction plus a storage delete; a failed storage delete is logged and retried at the next start.

## 6.3 parsing

1. PDFs are parsed page by page with PyMuPDF; a PDF with fewer than 20 extracted characters per page on average has no text layer.
2. DOCX files are parsed with python-docx; each section is the text under the nearest heading, with the heading path as its location.
3. Markdown files split on headings; TXT files are one section with no heading.

## 6.4 chunking

1. Chunks are about 500 tokens with about 50 tokens of overlap, counted with a fixed tokenizer.
2. A chunk never crosses a PDF page or a heading, so each chunk has exactly one page or heading.

## 6.5 embeddings

1. Chunks are embedded in batches of up to 100 texts per request.
2. Document chunks and questions use the provider's document and query task types respectively.
3. All vectors in the database come from one model with one dimension; changing the model re-embeds every chunk.

## 6.6 ingest

1. One worker loop runs inside the server process and handles one job at a time, oldest first.
2. A job moves through queued, parsing, embedding, and ready or failed; the state and the number of embedded chunks are saved after each batch.
3. At start, the worker resets jobs left in parsing to queued and continues jobs in embedding from the saved batch.
4. On a 429 from the embedding provider for the daily quota, the job waits until 00:00 PT; for the per-minute quota, it waits for the provider's retry time.

## 6.7 retrieval

1. Vector search takes the 20 nearest chunks by cosine distance; full-text search takes the 20 best by `ts_rank` with the `english` configuration.
2. The two lists are merged with Reciprocal Rank Fusion (k = 60), and the top 8 are returned.
3. Only chunks of each document's current version are searched.

## 6.8 answers

1. A member's question counts toward the daily limit only when an answer model is called.
2. If the best vector similarity is below the threshold (to be set, Q19), the app replies "Not in the documents" without calling a model.
3. The prompt gives the numbered passages, tells the model to use only them, to cite passage numbers, and to reply exactly `NOT_IN_DOCUMENTS` when they don't answer the question.
4. The server maps cited passage numbers to document and page or heading, and sends citations after the last token.

## 6.9 llm

1. Gemini Flash-Lite is called first; on a 429 or 5xx before the first token, the same request goes to Groq.
2. A provider that returns a daily-quota 429 is skipped until its reset time.

## 6.10 api-client

1. A request with no response within 3 s shows "Starting the server…" and polls `GET /health` every 5 s until it answers.
2. While any job is unfinished, the Documents page polls job status every 10 s, which also keeps the server awake.

# 7. Data Model

`members`: the allowlist and roles.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key, default `gen_random_uuid()`. |
| `email` | text | Not null, unique, must equal `lower(email)`. |
| `user_id` | uuid | Nullable, unique. Neon Auth user ID, set on first verified sign-in; no foreign key. |
| `role` | text | Not null, `admin` or `member`. |
| `created_at` | timestamptz | Not null, default `now()`. |

The `vector` extension is created by migration `0001_baseline`.

# 8. API

| Endpoint | Auth | Response |
| --- | --- | --- |
| `GET /health` | None; no database call | 200 `{"status": "ok"}` |
| `GET /me` | Bearer JWT | 200 `{"id", "email", "role"}`; 401 `{"detail": "Sign in again"}`; 403 `{"detail": "Ask an admin for access"}` |

# 9. Security

1. Sign-in: passwords and Google sign-in are handled by Neon Auth only; the server never sees a password (FR-1).
2. Sessions: every endpoint except `GET /health` needs a valid JWT; an invalid or expired token gets 401 (NFR-11).
3. Authorization: a user not in `members` gets 403 "Ask an admin for access"; a member calling an admin endpoint gets 403 (FR-2, FR-6).
4. Request forgery: the server reads the JWT from the `Authorization` header only, never from cookies, and allows CORS from the web app's origin only (NFR-11).
5. File links: original files are reachable only through signed links valid for 5 minutes, issued to allowed users (FR-12, NFR-11).
6. Uploads: the server checks size before reading the body, checks the content signature, and never executes or renders uploaded files (FR-7).
7. Secrets: API keys and database credentials live in the hosts' environment settings and local `.env` files, never in the repo.

# 10. Limits and Quotas

| Limit | Where enforced | Over the limit |
| --- | --- | --- |
| Upload size, 20 MB per file | `documents` | 413 with "Files must be 20 MB or smaller". |
| Library size, 1,000 documents | `documents` | 409 with "The library is full (1,000 documents)". |
| Member answers, 30 a day | `quotas` | Passages with "Daily question limit reached; resets at 00:00 PT". |
| Gemini Flash-Lite, 500 requests a day and 15 a minute | `llm` | Falls back to Groq. |
| Groq, 100 requests a day and 10 a minute | `llm` | Passages with "Answers are unavailable until 00:00 PT". |
| Gemini embeddings, 1,000 requests a day and 100 a minute | `embeddings` | Search uses full text only; indexing waits for the reset. |
| Server memory, 512 MB | `ingest` | One document at a time keeps memory bounded (NFR-12). |
| Database 1 GB, file storage 5 GB | `documents` | The 1,000-document limit keeps usage below both (NFR-8). |

# 11. Configuration

Server environment (`server/.env.example`):

| Variable | Meaning |
| --- | --- |
| `DATABASE_URL` | Pooled connection used at runtime (`postgresql+psycopg://`). |
| `DATABASE_URL_UNPOOLED` | Direct connection used by migrations. |
| `NEON_AUTH_URL` | Neon Auth URL of the branch; its origin is the expected JWT issuer and audience. |
| `ADMIN_EMAILS` | Comma-separated operator admins, seeded at start. |
| `WEB_ORIGIN` | The one origin CORS allows. |
| `LOG_LEVEL` | Default `INFO`. |

Web environment (`web/.env.example`): `VITE_API_URL` (server URL) and `VITE_NEON_AUTH_URL` (Neon Auth URL of the branch).

# 12. Deployment

| Environment | Web | Server | Database and storage | Auth | Access |
| --- | --- | --- | --- | --- | --- |
| Local | Vite dev server | `uv run` on the host | Docker Compose: Postgres + pgvector, MinIO | Neon Auth on the `dev` branch | The developer |
| CI | Built, not served | Tests only | GitHub Actions service containers: Postgres + pgvector, MinIO | Fake JWKS | GitHub Actions |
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

# 13. Failure Modes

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

# 14. Observability

| Signal | What is recorded | Where | Serves |
| --- | --- | --- | --- |
| Request logs | Request ID, route, status, latency, user ID, as JSON lines. | Render logs | NFR-1, NFR-2, NFR-4 |
| Provider calls | Provider, model, token counts, latency, and 429 or 5xx status. | Render logs | NFR-7 |
| Job events | Job ID, document ID, state change, batch count, error kind. | Render logs | FR-15, FR-18, NFR-3 |
| Usage counts | Daily requests per provider and answers per user. | `usage` table, Members page | FR-27, FR-29 |
| Answer quality | Question-set results per release. | Run by hand, noted in PROJECT.md | NFR-5, NFR-6 |

Never recorded: document text, questions, answers, passages, or tokens (NFR-10).

Alerts: none; the admin watches quota use on the Members page.

# 15. Testing

A good test checks what a client observes (status codes, response bodies, SSE events, stored results), not internal calls.

| Seam | Runs against | Covers |
| --- | --- | --- |
| HTTP API (FastAPI test client) | Postgres and MinIO containers, fake JWKS, fake `embeddings` and `llm` | FR-1 to FR-27, NFR-11 |
| `ingest` worker | Postgres and MinIO containers, fake `embeddings` with quota errors | FR-15, FR-16, FR-19 |
| `retrieval` | Postgres container with fixed vectors | FR-20, FR-21, FR-22 |
| `parsing` and `chunking` | Sample PDF, DOCX, TXT, and Markdown files | FR-8, FR-24 |

Not tested automatically: answer quality and the threshold (NFR-5, NFR-6), checked by hand with the question set because it spends real quota; the web app's screens beyond type checks.

CI: on pull requests that change `apps/knowledge-search/**`, GitHub Actions runs Ruff, mypy, and pytest for the server, and oxlint and `tsc` for the web app (NFR-13).

# 16. Decisions

| ID | Decision | Choice | Reason | Date |
| --- | --- | --- | --- | --- |
| Q1 | Server language | FastAPI (Python, uv). | Python has the strongest PDF and DOCX parsing libraries. | 2026-12-09 |
| Q2 | Web stack | React, Vite, Tailwind, `@workspace/ui`. | The monorepo's template and the developer's defaults. | 2026-12-09 |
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
| Q14 | Membership | Invite-only allowlist; first admins from the operator. | Protects shared free quotas from strangers. | 2026-12-09 |
| Q15 | Local development | Docker Compose for Postgres and MinIO; Neon Auth `dev` branch. | Local data stays local, and sign-in uses the production code path. | 2026-12-09 |
| Q16 | CI | GitHub Actions with service containers. | Same images as local development, and no Neon key in CI. | 2026-12-09 |
| Q17 | Monitoring | JSON logs and a usage table, no error tracker. | Render logs suffice for one server, and quota is the main concern. | 2026-12-09 |
| Q18 | Answer streaming | Server-Sent Events. | Works through Render's proxy without WebSockets. | 2026-12-09 |

# 17. Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| A provider cuts its free quota or removes a model. | Fewer answers a day, or answers stop until the model ID is changed. | Fallback provider (Q5), passages without answers (FR-26), and quota view (FR-29). |
| No one has the app open while documents index. | Indexing stalls until the next visit. | Polling and banner on the Documents page (FR-17). |
| The threshold is set too high or too low. | Good questions get "Not in the documents", or weak passages get answered. | Tune with the question set before release (Q19, NFR-6). |
| DOCX citations point to a heading, not a page. | A member reads a whole section to find the passage. | Headings are recorded per chunk (FR-24). |
| A parser exceeds 512 MB on a large PDF. | The server restarts and the job repeats. | Page-by-page parsing and one job at a time (NFR-12). |
