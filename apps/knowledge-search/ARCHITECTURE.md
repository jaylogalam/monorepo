# Knowledge Search: Architecture

<!-- How the system is built for the current PRD version: the tools,
     the parts and how they connect, the core flows, and the technical
     decisions behind them. Requirements (FR-n, NFR-n) and constraints
     live in PRD.md; open decisions (Qn) in PROJECT.md.

     Conventions:
     - Overview, Main Flows, Deployment, and Observability show the
       agreed design. Data Model and API list only what is shipped; a
       plan adds to them in the change that ships it.
     - Design not yet agreed goes in a plan, not here.
     - How to run or work on one part (commands, folder layout,
       environment variables) goes in that part's README. -->

# 1. Tech Stack

<!-- Table: layer, choice, and version. A choice fixed by a PRD
     constraint names it; a decided choice names its decision (Qn) in
     Decisions. Open layers read "Not decided yet (Qn)". -->

| Layer           | Choice                                                             | Version                                    |
| --------------- | ------------------------------------------------------------------ | ------------------------------------------ |
| Frontend        | React, TypeScript, Vite, Tailwind, Shadcn, Base UI `@workspace/ui` | React 19, TypeScript 7, Vite 8, Tailwind 4 |
| Backend         | FastAPI (Python 3.13+), uv (Constraint 4)                          | FastAPI 0.165+, Python 3.13+               |
| Database access | SQLAlchemy, Alembic, psycopg                                       | SQLAlchemy 2.1+, Alembic 1.20+, psycopg 3  |
| Database        | PostgreSQL (Neon) + pgvector (Constraint 3)                        | Not pinned                                 |
| File Storage    | Cloudflare R2 (Constraint 3)                                       | S3-compatible API                          |
| Embedding Model | Not decided yet (Q2)                                               |                                            |
| LLM Provider    | Not decided yet (Q3)                                               |                                            |
| RAG Framework   | Not decided yet (Q4)                                               |                                            |
| Access gate     | Not decided yet (Q1)                                               |                                            |
| Authentication  | Not decided yet (Q5)                                               |                                            |
| Background Jobs | Not decided yet (Q7)                                               |                                            |
| Hosting         | Not decided yet (Q6)                                               |                                            |
| Monitoring      | Not decided yet (Q9)                                               |                                            |
| Checks          | oxlint, TypeScript (web); Ruff, mypy, pytest (server)              |                                            |

# 2. System Overview

<!-- A Mermaid diagram of the system's parts and the direction of
     data flow, then one line naming the direction and one bullet per
     part with its role. Parts only; step order goes in Main Flows. -->

```mermaid
flowchart LR
  UI["Web client"]
  API["FastAPI server"]
  R2[("Cloudflare R2")]
  PG[("PostgreSQL + pgvector")]
  EMB["Embedding model"]
  LLM["LLM provider"]

  UI --> API
  API --> R2
  API --> PG
  API --> EMB
  API --> LLM
```

Data flows left to right. Each part has one role:

- **Web client:** the browser UI for uploading, browsing, searching,
  and asking. Sends every request to the server; never reaches storage
  or providers directly. Other clients (mobile, desktop) may be added
  later and would use the same server API.
- **FastAPI server:** the single hub. Validates input, runs ingestion,
  search, and answer pipelines, and owns every call to the parts below.
- **Cloudflare R2:** stores and serves the original uploaded files.
- **PostgreSQL + pgvector:** stores document info, chunks, and
  embeddings, so vectors live next to the documents they describe.
- **Embedding model:** turns chunks (ingestion) and queries (search,
  questions) into vectors.
- **LLM provider:** generates answers from retrieved passages.

# 3. Main Flows

<!-- One subsection per core flow, each with a Mermaid flowchart
     (failure branches included) and one line naming the requirements
     it covers. Order of steps only; detail goes in plans. -->

## Ingestion

```mermaid
flowchart LR
  UP["Upload PDF"] --> VAL{"PDF, text layer,<br/>20 MB or less?"}
  VAL -- No --> REJ["Rejected with reason"]
  VAL -- Yes --> STORE["Store file in R2"]
  STORE --> EXT["Extract text per page"]
  EXT --> SPLIT["Split into passages"]
  SPLIT --> EMB["Embed passages"]
  EMB --> SAVE["Save passages and vectors<br/>in PostgreSQL"]
  SAVE --> READY["Ready"]
  EXT -. error .-> FAIL["Failed, file kept"]
  SPLIT -. error .-> FAIL
  EMB -. error .-> FAIL
  SAVE -. error .-> FAIL
```

Rejected uploads are never stored (FR-1). The document shows processing, ready, or failed (FR-2). A failed document keeps its file and can be retried (NFR-6).

## Search and answers

```mermaid
flowchart LR
  IN["Query or question"] --> QEMB["Embed query"]
  QEMB --> FIND["Find nearest passages<br/>in pgvector"]
  FIND --> KIND{"Search or<br/>question?"}
  KIND -- Search --> RANK["Ranked passages with<br/>document and page"]
  KIND -- Question --> LLM["LLM answers from<br/>the passages"]
  LLM --> SUP{"Supported by<br/>the passages?"}
  SUP -- Yes --> ANS["Answer with citations"]
  SUP -- No --> NONE["Not in your documents"]
```

Search returns ranked passages (FR-5). Questions get an answer with citations, or "not in your documents" when no passage supports one (FR-6 to FR-8).

# 4. Data Model

<!-- Where data lives and the tables that are shipped: one row per
     table with its purpose and key columns. Migrations are the exact
     source; this is the map. -->

The PostgreSQL database (Neon) and the R2 bucket are shared by every app in the monorepo:

1. Tables live in the `knowledge_search` schema. Alembic tracks this app's migrations in `knowledge_search_alembic_version` and only looks at that schema.
2. Files live in R2 under the `knowledge-search/` key prefix, as `knowledge-search/documents/{id}.pdf`. The original file name is stored only in PostgreSQL, so user input never ends up in a key.
3. Extensions such as `vector` are database-wide: create them with `if not exists` and never drop them in a `downgrade`.

| Table       | Purpose                    | Key columns                                                                                      |
| ----------- | -------------------------- | ------------------------------------------------------------------------------------------------ |
| `documents` | One row per uploaded file. | `id` (uuid, also used in the file key), `name`, `size_bytes`, `file_key` (unique), `uploaded_at` |

# 5. API

<!-- The contract between the web client and the server: every
     shipped endpoint and the error format. Add a row in the change
     that ships the endpoint. -->

Errors use FastAPI's default body, `{"detail": "..."}`; the web client shows `detail` as the reason.

| Method | Path      | Response           |
| ------ | --------- | ------------------ |
| GET    | `/health` | `{"status": "ok"}` |

# 6. Deployment

<!-- Where each part runs and how a release goes out. A table of
     environments (dev, production, …) with one column per part and
     how access is controlled; then numbered rules every environment
     follows (routing between parts, secrets, migrations, limits in
     front of the server); then the release steps. Hosts are named in
     Tech Stack; this section says how they are arranged. Undecided
     cells read "Not decided yet (Qn)". -->

| Environment | Web client                 | Server                        | Database                             | File storage        | Access               |
| ----------- | -------------------------- | ----------------------------- | ------------------------------------ | ------------------- | -------------------- |
| Dev         | Vite dev server, port 5173 | FastAPI dev server, port 8000 | Neon dev database, direct connection | R2 dev bucket       | Local machine only   |
| Production  | Not decided yet (Q6)       | Not decided yet (Q6)          | Neon, separate from dev              | R2, separate bucket | Not decided yet (Q1) |

Every environment follows these rules:

1. The web client talks only to the server, never to storage or model providers. In production, either the same origin behind a proxy or CORS limited to the client's origin (decided with Q6).
2. The access gate covers the web client and every server route, including file downloads (NFR-7).
3. Provider keys and storage credentials exist only in the server's environment, never in the web client's build (NFR-9).
4. Buckets are private; files reach the browser only through the server (NFR-7).
5. Migrations run with the direct (non-pooled) database string before the new server version takes traffic.
6. Request size is capped in front of the server, because the upload endpoint reads the whole body before checking its size.

Release steps: Not decided yet (Q6). The repo has no CI, so checks run by hand before every merge (NFR-13).

# 7. Observability

<!-- What the running system records and where. A table with one row
     per signal (logs, errors, timings, cost, quality): what is
     recorded, where it goes, and the requirements it serves. Then
     what must never be recorded, and the alerts. Tools are named in
     Tech Stack. Undecided cells read "Not decided yet (Qn)". -->

| Signal  | Recorded                                                                                                             | Where                                                 | Serves              |
| ------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------- |
| Logs    | Each request (method, path, status, duration); each ingestion step per document; R2 keys left after a failed cleanup | Dev: server console. Production: Not decided yet (Q9) | FR-3, NFR-6         |
| Errors  | Unhandled exceptions with the request path and document id                                                           | Not decided yet (Q9)                                  | FR-2, NFR-6         |
| Timings | Search latency, time to the first answer token, time from upload to ready                                            | Logs                                                  | NFR-1, NFR-2, NFR-3 |
| Cost    | Embedding and LLM usage per request, and monthly totals per provider                                                 | Provider dashboards                                   | NFR-11              |
| Quality | Search hit rate and citation support rate on the fixed test sets                                                     | The plan's Outcome after each eval run                | NFR-5               |

Never recorded, in any signal: document text, passages, questions, answers, file names, or secrets. Error and log services are third parties, and document text may go only to the model providers (NFR-8, NFR-9).

Alerts: Not decided yet (Q9).

# 8. Decisions

<!-- Technical decisions taken from Open Decisions in PROJECT.md. The
     row keeps its Qn, so plans and commits that mention it still
     resolve. Table: ID, Decision, Choice, Reason, and Date. The Tech
     Stack row is updated in the same change. -->

None yet.
