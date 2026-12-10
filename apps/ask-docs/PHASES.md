# AskDocs: Phases

**Rules:**

- Every phase ends with lint, type checks, and its tests passing.
- Each phase lists what must exist per layer (Backend, Frontend, Database, Storage, Deployment), then Testing and Done when. Endpoints, tables, and settings are defined in ARCHITECTURE.md (API, Data Model, Configuration); a layer with nothing to do says so.

# 1. Order

Phases ship to production one at a time, in the order P1 to P5, P7, P6, P8, then P10. P9 depends only on P1, so it can ship between any two of them once Q21 is answered.

```mermaid
flowchart LR
  P1[P1 Walking skeleton] --> P2[P2 Members and roles]
  P2 --> P3[P3 Document library]
  P3 --> P4[P4 Indexing]
  P4 --> P5[P5 Search]
  P5 --> P7[P7 Cited answers]
  P5 --> P6[P6 Replacing documents]
  P7 --> P8[P8 Quotas and fallback]
  P1 --> P9[P9 Google sign-in]
  P6 --> P10[P10 Release check]
  P8 --> P10
  P9 --> P10
```

# 2. Phases

## P1: Walking skeleton

**Status:** done; manual checks in PROJECT.md 3.3  
**Plan:** [001](plans/001-project-setup-and-deployment.md)  
**Description:** An allowlisted user signs in to the deployed app and sees their role, with CI guarding every change.  
**Requirements:** FR-1 (email and password only), FR-2, FR-3, FR-28, NFR-4, NFR-11, NFR-13

### Backend

1. The server exists in `apps/ask-docs/server` with a README of run commands.
2. The server answers `GET /health` without a session and `GET /me` with the user's role (Design Rules 6.1).

```mermaid
sequenceDiagram
  participant B as Web app
  participant S as Server
  participant A as Neon Auth
  participant P as Postgres
  B->>S: GET /me with JWT
  S->>A: JWKS (cached)
  S->>P: member by user ID or verified email
  alt allowed
    S-->>B: 200 id, email, role
  else not on the allowlist
    S-->>B: 403 Ask an admin for access
  end
```

### Frontend

1. The web app exists in `apps/ask-docs/web` with a README of run commands.
2. The web app has a Sign-in page (email and password with a verification code) and an Ask page that shows the user's email and role.
3. The web app shows "Starting the server…" while the server wakes up (Design Rules 6.10).

```mermaid
flowchart LR
  SI[Sign-in page] -->|session JWT| G{GET /me}
  G -- 200 --> AP[Ask page: email and role]
  G -- 403 --> NA[Ask an admin for access]
  G -. no reply in 3 s .-> BN[Starting the server…]
  BN --> G
```

### Database

1. A Docker Compose file runs Postgres with pgvector for local development.
2. The database has the `vector` extension and the `members` table (Data Model), created by migration.

```mermaid
erDiagram
  members {
    uuid id PK
    text email UK
    uuid user_id UK
    text role
    timestamptz created_at
  }
```

### Storage

No changes.

### Deployment

1. The web app runs on Vercel and the server on Render, both deployed from `main`, with Neon `main` behind production and `dev` behind local sign-in.
2. A CI workflow runs server and web checks on pull requests that change the app.

```mermaid
flowchart LR
  GH[GitHub main] --> V[Vercel: web]
  GH --> R[Render: server]
  PR[Pull request] --> CI[CI: Ruff, mypy, pytest, oxlint, tsc]
  R --> NM[(Neon main)]
  V --> NAM[Neon Auth main]
  Local[Local dev] --> ND[Neon Auth dev]
```

### Testing

**Automated** (HTTP API against a Postgres container and a fake JWKS):

1. `GET /health` with no token → 200.
2. `GET /me` with no token, an expired token, or a token signed by an unknown key → 401.
3. `GET /me` as an allowlisted user with a verified email → 200 with role `member`.
4. `GET /me` as an allowlisted user with an unverified email → 403 "Ask an admin for access".
5. `GET /me` as a user not on the allowlist → 403 "Ask an admin for access".
6. `GET /me` as an `ADMIN_EMAILS` user on first sign-in → 200 with role `admin`.
7. A request from an origin other than the web app's → no CORS allow header.

**Manual:** PROJECT.md 3.3.

```mermaid
flowchart LR
  T[pytest] --> C[FastAPI test client]
  C --> PG[(Postgres container)]
  C --> J[fake JWKS]
  W[oxlint and tsc] --> WEB[web app]
```

**Done when:** on the production URL, an `ADMIN_EMAILS` user signs up, verifies the code, and sees "admin" on the Ask page, while a user not on the allowlist sees "Ask an admin for access".

## P2: Members and roles

**Status:** not started  
**Plan:** —  
**Description:** An admin manages the allowlist and roles on a Members page, and members see only the pages they may use.  
**Requirements:** FR-4, FR-5, FR-6 (Members page)

### Backend

1. The `members` module adds, removes, and changes the role of allowlist entries (Components); emails are stored lowercased.
2. `GET /members`, `POST /members`, `PATCH /members/{id}`, and `DELETE /members/{id}` exist for admins only; a member calling them gets 403 (API, Security 3).
3. Removing or demoting the last admin is refused with 409 "There must be at least one admin".
4. A removed user's next request gets 403 "Ask an admin for access" (Design Rules 6.1.4).

```mermaid
flowchart TD
  R[Members request] --> J{Valid JWT?}
  J -- no --> E401[401]
  J -- yes --> A{Admin?}
  A -- no --> E403[403]
  A -- yes --> L{Removes or demotes the last admin?}
  L -- yes --> E409[409 There must be at least one admin]
  L -- no --> W[Write members row]
```

### Frontend

1. The web app has a navigation bar with Ask for everyone and Members for admins only.
2. The Members page lists each email, its role, and whether the user has signed in, with add, remove, and role controls.

```mermaid
flowchart LR
  N[Navigation bar] --> AK[Ask]
  N -->|admins only| M[Members page]
  M --> AD[Add email]
  M --> RL[Change role]
  M --> RM[Remove]
```

### Database

No migration; `members` already holds the role, and "has signed in" is `user_id` being set.

### Storage

No changes.

### Deployment

No changes.

### Testing

**Automated** (HTTP API against a Postgres container and a fake JWKS):

1. A member calls each members endpoint → 403.
2. An admin adds `New@X.com` → stored as `new@x.com` with role `member`; that user's `GET /me` → 200.
3. An admin adds an email already on the allowlist → 409, and no row is added.
4. An admin removes a user → that user's next `GET /me` → 403.
5. An admin promotes a member → their `GET /me` returns `admin`; demoting them returns `member`.
6. Demoting or removing the only admin → 409, and the row is unchanged.

**Manual:** as a member, the navigation bar has no Members link, and opening the Members route directly shows no member data.

```mermaid
flowchart LR
  T[pytest] --> C[test client as admin and as member]
  C --> PG[(Postgres container)]
  C --> J[fake JWKS]
```

**Done when:** in production, the admin adds a second email, that user signs up and sees the Ask page with no Members link, and after the admin removes them, their next page load shows "Ask an admin for access".

## P3: Document library

**Status:** not started  
**Plan:** —  
**Description:** An admin uploads and deletes documents, and every user sees the library and opens the original files.  
**Requirements:** FR-6 (document controls), FR-7, FR-9, FR-10, FR-11, FR-12 (from the document list), FR-14

### Backend

1. The `storage` module wraps the S3 API with `put`, `get`, `delete`, and `signed_url` (Components).
2. `POST /documents` runs its checks in order: size before reading the body (413), type from content signature and extension (415 with the reason), library count (409), duplicate hash (409 "Already uploaded as <title>") (Limits and Quotas, Security 6).
3. A new upload is stored and listed as "queued"; PDFs get their page count at upload.
4. `GET /documents` lists documents with IDs, not links; `GET /documents/{id}/file` returns a new signed link to the current version's file on each call, valid for 5 minutes (Security 5).
5. `DELETE /documents/{id}` removes the document's rows and stored file; a failed storage delete stays in `storage_deletes` and is retried at the next start (Design Rules 6.2.4).

```mermaid
flowchart TD
  U[POST /documents] --> S{Over 20 MB?}
  S -- yes --> E413[413]
  S -- no --> T{Signature matches extension?}
  T -- no --> E415[415 with the reason]
  T -- yes --> C{1,000 documents already?}
  C -- yes --> E409A[409 library full]
  C -- no --> H{Hash of a current version?}
  H -- yes --> E409B[409 Already uploaded as title]
  H -- no --> OK[storage.put, insert rows, status queued]
```

### Frontend

1. The Documents page shows every user each document's title, type, page count, upload date, and status, with an Open button.
2. Upload and Delete controls are shown to admins only.
3. Open calls `GET /documents/{id}/file` at click time and opens the returned link in a new tab.
4. The navigation bar gains Documents for every user.

```mermaid
sequenceDiagram
  participant B as Documents page
  participant S as Server
  participant O as Object storage
  B->>S: GET /documents/{id}/file
  S-->>B: url, expires_at (5 min)
  B->>O: GET url
  O-->>B: original file
```

### Database

1. A migration adds `documents`, `document_versions`, and `storage_deletes` (Data Model).

```mermaid
erDiagram
  documents ||--|{ document_versions : has
  documents |o--|| document_versions : "current version"
  documents {
    uuid id PK
    text title
    uuid current_version_id FK
    timestamptz created_at
  }
  document_versions {
    uuid id PK
    uuid document_id FK
    text file_type
    bigint size_bytes
    int page_count
    text sha256
    text storage_key UK
    text status
    text error
  }
  storage_deletes {
    text storage_key PK
    timestamptz created_at
  }
```

### Storage

1. MinIO runs in Docker Compose and in CI; production uses Neon Object Storage.
2. Each version's file is stored at `documents/<document_id>/<version_id>` and is reachable only through signed links.

```mermaid
flowchart LR
  L[Local server] --> M1[(MinIO in Compose)]
  CI[CI tests] --> M2[(MinIO service container)]
  R[Render server] --> NOS[(Neon Object Storage)]
```

### Deployment

1. The `S3_*` settings (Configuration) are set on Render, in `server/.env.example`, and in the CI workflow, which gains a MinIO service container.
2. A Neon Object Storage bucket exists for production.

```mermaid
flowchart LR
  ENV[S3 settings] --> R[Render]
  ENV --> EX[server/.env.example]
  ENV --> CI[CI workflow + MinIO]
  R --> B[(production bucket)]
```

### Testing

**Automated** (HTTP API against Postgres and MinIO containers and a fake JWKS):

1. An admin uploads a PDF, a DOCX, a TXT, and a Markdown file → each 201 and listed as "queued".
2. A 20 MB + 1 byte file → 413 "Files must be 20 MB or smaller", and nothing is stored.
3. An `.exe` file, and a PDF renamed to `.docx` → 415 with the reason.
4. A file with the same content as an existing document under another name → 409 "Already uploaded as <title>".
5. An upload with 1,000 documents already in the library → 409 "The library is full (1,000 documents)".
6. A member uploads or deletes → 403; a member lists documents and gets a file link → 200.
7. The file-link endpoint returns a link that serves the uploaded bytes and expires after 5 minutes.
8. An admin deletes a document → it is gone from the list, and its file is gone from storage.
9. Storage fails during a delete → the rows are gone and the key stays in `storage_deletes`; the next start deletes the file and the key.

**Manual:** as a member, Documents shows no Upload or Delete controls; Open works after the page has been open for more than 5 minutes.

```mermaid
flowchart LR
  T[pytest] --> C[test client]
  C --> PG[(Postgres container)]
  C --> MI[(MinIO container)]
  C --> J[fake JWKS]
```

**Done when:** in production, the admin uploads a PDF and a Markdown file, a member sees both as "queued" and opens the PDF in the browser, and the admin deletes the Markdown file.

## P4: Indexing

**Status:** not started  
**Plan:** —  
**Description:** The embedding quota's counting rule is measured, then uploaded documents index in the background with visible progress, survive restarts, and wait out embedding quotas.  
**Requirements:** FR-8, FR-15, FR-16, FR-17, FR-18, FR-19, NFR-3, NFR-12

### Backend

1. The embedding quota's counting rule is measured before the worker is built: with a throwaway key, batch calls of 100 texts run until the first 429, whose quota details show whether a batch counts as one request or 100; the rule goes into ARCHITECTURE.md Limits and Quotas.
2. The `parsing`, `chunking`, and `embeddings` modules follow Design Rules 6.3 to 6.5, with `gemini-embedding-2` at 768 dimensions (Q20) in production and a fake in tests.
3. The `ingest` worker runs in the server process, one job at a time, oldest first, saving state after each batch, resuming at start, and waiting out quota errors (Design Rules 6.6).
4. Deleting a document cancels its job: after each batch the worker checks that its job still exists, and if not, drops the batch and stops (Design Rules 6.6.4).
5. A PDF with no text layer fails with "This PDF has no text; scanned PDFs aren't supported"; other failures show their reason, and `POST /documents/{id}/retry` lets an admin retry a failed document.
6. `GET /documents` reports each document's status ("Waiting for quota" included) and how many of its chunks are embedded.
7. Documents left "queued" by P3 get jobs.

```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> parsing
  parsing --> embedding
  parsing --> failed: no text or unreadable
  embedding --> embedding: next batch saved
  embedding --> waiting_for_quota: daily 429
  waiting_for_quota --> embedding: 00:00 PT
  embedding --> ready
  embedding --> [*]: job deleted with its document
  parsing --> queued: server restart
  failed --> queued: admin retry
  ready --> [*]
```

### Frontend

1. The Documents page shows each document's status and progress (embedded of total chunks).
2. It shows the FR-17 notice while any job is unfinished and polls `GET /documents` every 10 s until all jobs finish (Design Rules 6.10.2).
3. Failed documents show their reason, and admins get a Retry control.

```mermaid
sequenceDiagram
  participant B as Documents page
  participant S as Server
  loop every 10 s while any job is unfinished
    B->>S: GET /documents
    S-->>B: status, chunks_embedded, chunks_total
  end
  B->>B: hide the FR-17 notice
```

### Database

1. A migration adds `jobs` and `chunks` (Data Model), with an HNSW index on `chunks.embedding` and a GIN index on `chunks.tsv`.

```mermaid
erDiagram
  document_versions ||--o| jobs : "indexed by"
  document_versions ||--o{ chunks : "split into"
  jobs {
    uuid id PK
    uuid version_id FK
    text stage
    timestamptz resume_after
    timestamptz created_at
  }
  chunks {
    uuid id PK
    uuid version_id FK
    int ordinal
    text content
    int page
    text heading
    vector embedding
    tsvector tsv
  }
```

### Storage

1. The worker reads each version's file with `storage.get` and parses PDFs page by page, staying under 512 MB (NFR-12).

```mermaid
flowchart LR
  J[job] --> G[storage.get key]
  G --> P[parse page by page]
  P --> C[chunks with empty vectors]
  C --> E[embed 100 at a time]
```

### Deployment

1. `GEMINI_API_KEY` is set on Render and in local `.env` files; CI uses the fake.
2. The quota measurement runs with a throwaway key before this phase deploys.

```mermaid
flowchart LR
  W[ingest worker] -->|up to 100 texts| G[Gemini embeddings]
  G -. per-minute 429 .-> RT[wait for the retry time]
  G -. daily 429 .-> QT[wait until 00:00 PT]
  CI[CI] --> F[fake embeddings]
```

### Testing

**Automated** (`ingest` worker and HTTP API against Postgres and MinIO containers with fake embeddings that can return quota errors; `parsing` and `chunking` against sample files):

1. A PDF, a DOCX, a TXT, and a Markdown file each reach "ready"; every PDF chunk has one page, every DOCX and Markdown chunk one heading, and no chunk crosses either (Design Rules 6.4.2).
2. An image-only PDF → "failed" with "This PDF has no text; scanned PDFs aren't supported".
3. A corrupt DOCX → "failed" with the reason; an admin retries it → "queued"; a member retries it → 403.
4. The worker stops after the second of three batches and restarts → the job reaches "ready" with one more embedding call, for the third batch.
5. A job left in "parsing" at start → back to "queued", then "ready".
6. The fake embeddings return a daily-quota 429 → the document shows "Waiting for quota", not "failed"; a per-minute 429 → the job continues after the retry time.
7. Two uploads → indexed one at a time, oldest first.
8. An admin deletes a document while its job is embedding → the job stops after the current batch, and no chunks or stored file of the document remain.

**Manual:** the quota measurement (Backend 1); the FR-17 notice appears while indexing and disappears when every document is ready.

```mermaid
flowchart LR
  T[pytest] --> WK[ingest worker]
  T --> C[test client]
  WK --> PG[(Postgres container)]
  WK --> MI[(MinIO container)]
  WK --> FE[fake embeddings with 429s]
  T --> SF[sample PDF, DOCX, TXT, Markdown]
```

**Done when:** the measured counting rule is in ARCHITECTURE.md, and in production, the admin uploads a 20-page text PDF with the Documents page open and sees it reach "ready" within 2 minutes (NFR-3), a scanned PDF shows "failed" with the reason, and Render's metrics stay under 512 MB while a 20 MB PDF indexes (NFR-12).

## P5: Search

**Status:** not started  
**Plan:** —  
**Description:** A user types a question and sees the best-matching passages, by meaning and by exact term, even when the embedding quota is used up.  
**Requirements:** FR-20, FR-21, FR-22

### Backend

1. The `retrieval` module runs vector and full-text search over current, ready versions only and fuses them with Reciprocal Rank Fusion (Design Rules 6.7).
2. `POST /ask` streams Server-Sent Events: a `passages` event with up to 8 passages, then `done` (API).
3. When the embedding quota is used up, search runs on full text only and sends "Search by meaning is unavailable until 00:00 PT" as a `notice` event.

```mermaid
flowchart LR
  Q[question] --> EQ{embed_query}
  EQ -- ok --> V[vector top 20]
  EQ -- daily 429 --> N[notice: meaning unavailable]
  Q --> FT[full-text top 20]
  V --> RRF[RRF, k = 60]
  FT --> RRF
  RRF --> T8[top 8 passages]
```

### Frontend

1. The `api-client` reads the event stream.
2. The Ask page has a question box and a passage list; each passage names its document and page or heading and opens the original file through `GET /documents/{id}/file`.

```mermaid
sequenceDiagram
  participant B as Ask page
  participant S as Server
  B->>S: POST /ask
  opt embedding quota used up
    S-->>B: notice
  end
  S-->>B: passages
  S-->>B: done
```

### Database

No migration; search uses the P4 indexes.

### Storage

1. The demo library, about 50 GitLab Handbook Markdown pages, is kept in `apps/ask-docs/demo-library/` (PRD Assumption 4).

### Deployment

1. Production holds the demo library, uploaded and indexed.

```mermaid
flowchart LR
  F[demo-library folder] -->|admin upload| PR[Production]
  PR --> IX[about 50 documents ready]
  IX --> DW[Done-when searches]
```

### Testing

**Automated** (`retrieval` against a Postgres container with fixed vectors; HTTP API with fake embeddings):

1. With fixed vectors, the chunk nearest the question's vector ranks first, and at most 8 passages return.
2. A product code in one chunk only, with a neutral vector → that chunk ranks in the top 3.
3. A daily-quota 429 on the question's embedding → full-text passages plus the notice.
4. Chunks of a deleted document are never returned.
5. `POST /ask` with no token → 401; as a member → 200.

**Manual:** passages render as they arrive, and each passage's Open link opens the right file.

```mermaid
flowchart LR
  T[pytest] --> R[retrieval]
  R --> PG[(Postgres with fixed vectors)]
  T --> C[test client]
  C --> FE[fake embeddings]
```

**Done when:** in production, on the demo library, a member asks about a passage in different words and sees it among the passages, and a search for an exact term that appears in one page only puts the passage containing it first.

## P6: Replacing documents

**Status:** not started  
**Plan:** —  
**Description:** An admin replaces a document, and search keeps using the old version until the new one is ready.  
**Requirements:** FR-13

### Backend

1. `PUT /documents/{id}/file` runs the P3 upload checks, stores the file as a new version, and queues its job (Design Rules 6.2.3); an earlier failed replacement of the same document is deleted first.
2. The document's current version switches when the new version's job reaches "ready"; the old version's chunks and file are then deleted.
3. A failed replacement leaves the old version current; the document shows the failure and the retry control.
4. A replace request while an earlier replacement of the same document is still indexing → 409 "A replacement is already indexing".

```mermaid
sequenceDiagram
  participant A as Admin
  participant S as Server
  participant W as Worker
  participant P as Postgres
  A->>S: PUT /documents/{id}/file
  alt a version is unfinished
    S-->>A: 409
  else
    S->>P: insert version v2 and its job
    S-->>A: 202
    W->>P: index v2
    W->>P: current version v1 to v2, delete v1 chunks
    W->>S: storage delete of the v1 file
  end
```

### Frontend

1. The Documents page has a Replace control for admins and shows the new version's status next to the current one.

```mermaid
flowchart LR
  D[Document row] --> CUR[current version: ready]
  D --> PEN[replacement: indexing 40 of 120]
  D -->|admins| RP[Replace]
```

### Database

1. A migration adds the partial unique index allowing one unfinished version per document (Data Model).

```mermaid
erDiagram
  documents |o--|| document_versions : "current version"
  documents ||--o| document_versions : "unfinished replacement"
```

### Storage

1. Both versions' files are stored until the replacement is current; the old file is then deleted, through `storage_deletes` if storage fails.

### Deployment

No changes.

### Testing

**Automated** (HTTP API and `ingest` worker against Postgres and MinIO containers with fake embeddings):

1. While the replacement indexes, search returns only the old version's passages, and the file link opens the old file.
2. After the replacement is "ready", search returns only the new version's passages, and the old file is gone from storage.
3. The replacement fails → the old version stays searchable and its file opens; the document shows the reason.
4. A member calls the replace endpoint → 403.
5. An admin replaces a document whose earlier replacement is still indexing → 409 "A replacement is already indexing", and no version is added.

**Manual:** the Documents page shows both statuses during a replacement and only the new one afterwards.

```mermaid
flowchart LR
  T[pytest] --> C[test client]
  T --> WK[ingest worker]
  C --> PG[(Postgres container)]
  C --> MI[(MinIO container)]
  WK --> FE[fake embeddings]
```

**Done when:** in production, the admin replaces a document, a search during indexing returns the old text, and after "ready" the same search returns the new text.

## P7: Cited answers

**Status:** not started  
**Plan:** —  
**Description:** A member gets a short streamed answer from the passages, with citations that open the source, or "Not in the documents".  
**Requirements:** FR-12 (from a citation), FR-23, FR-24, FR-25

### Backend

1. The `llm` module streams answers from Gemini Flash-Lite, with a fake in tests.
2. The `answers` module applies the similarity threshold (`ANSWER_THRESHOLD`), builds the prompt, and maps cited passage numbers to document and page or heading (Design Rules 6.8); Q19 fixes the threshold's value in P10.
3. After the `passages` event, `POST /ask` sends `token` events, then a `citations` event, or a `not_in_documents` event when the threshold or the model's `NOT_IN_DOCUMENTS` reply says so.
4. A 429 or 5xx from Gemini sends the passages and "Answers are unavailable right now" instead of an answer; P8 replaces this with the Groq fallback.
5. Logs from `POST /ask` contain no question, passage, or answer text (NFR-10).

```mermaid
flowchart TD
  P[passages sent] --> TH{best similarity below threshold?}
  TH -- yes --> NID[not_in_documents]
  TH -- no --> L[Gemini stream]
  L -- 429 or 5xx --> UN[notice: unavailable right now]
  L -- NOT_IN_DOCUMENTS --> NID
  L -- tokens --> TK[token events]
  TK --> CI[citations]
```

### Frontend

1. The Ask page writes the answer as it arrives and shows citations as links.
2. A citation calls `GET /documents/{id}/file` at click time; a PDF opens at its page (`#page=N`), and other files open with the heading named.

```mermaid
sequenceDiagram
  participant B as Ask page
  participant S as Server
  B->>S: POST /ask
  S-->>B: passages
  S-->>B: token events
  S-->>B: citations
  B->>S: GET /documents/{id}/file
  S-->>B: signed link
  B->>B: open the link at #page=N
```

### Database

No changes.

### Storage

No changes.

### Deployment

1. `ANSWER_THRESHOLD` is set on Render and in `server/.env.example` (Configuration).

```mermaid
flowchart LR
  TH[ANSWER_THRESHOLD] --> R[Render]
  TH --> EX[server/.env.example]
  R --> G[Gemini Flash-Lite]
```

### Testing

**Automated** (HTTP API with fake embeddings and a fake `llm`):

1. The fake model returns tokens citing passages 1 and 3 → `token` events in order, then citations with those passages' documents and pages or headings.
2. The best similarity is below the threshold → `not_in_documents` after the passages, and the model is not called.
3. The fake model replies `NOT_IN_DOCUMENTS` → `not_in_documents`, and no citations.
4. A cited number outside the passage list → left out of the citations.
5. The log lines written during `POST /ask` contain neither the question nor any passage text.
6. The fake model returns a 429 or a 5xx → the passages, then "Answers are unavailable right now", and no `token` events.

**Manual:** the answer streams visibly; a PDF citation opens at the cited page.

```mermaid
flowchart LR
  T[pytest] --> C[test client]
  C --> PG[(Postgres container)]
  C --> FE[fake embeddings]
  C --> FL[fake llm: tokens, 429, 5xx, NOT_IN_DOCUMENTS]
  T --> LG[captured logs]
```

**Done when:** in production, a member asks a question an indexed PDF answers, sees the answer written out with a citation, and clicks it to open the PDF at the cited page; a question no document covers gets "Not in the documents" with the closest passages.

## P8: Quotas and fallback

**Status:** not started  
**Plan:** —  
**Description:** Answers fall back to Groq, members stay within a daily limit, and admins see quota use.  
**Requirements:** FR-26, FR-27, FR-29

### Backend

1. The `quotas` module records every provider call and every member answer by day in Pacific Time; a question counts toward the limit only when a model is called (Design Rules 6.8.1).
2. The `llm` module falls back to Groq on a 429 or 5xx before the first token, and skips a provider with a used-up daily quota until its reset (Design Rules 6.9).
3. Past the member limit, or with no model available, `POST /ask` sends the passages and the FR-26 or FR-27 notice instead of an answer.
4. `GET /usage` returns today's counts per provider and per user and each provider's remaining daily quota (Limits and Quotas).

```mermaid
flowchart TD
  A[ask] --> ML{member past 30 today?}
  ML -- yes --> LIM[notice: daily limit reached]
  ML -- no --> G{Gemini usable today?}
  G -- yes --> GC[Gemini]
  GC -- 429 or 5xx before first token --> GR
  G -- no --> GR{Groq usable today?}
  GR -- yes --> GRC[Groq]
  GR -- no --> UN[notice: until 00:00 PT or right now]
  GC --> REC[record usage]
  GRC --> REC
```

### Frontend

1. The Members page shows today's counts per provider and per user, and each provider's remaining quota.

```mermaid
flowchart LR
  M[Members page] --> U[GET /usage]
  U --> PV[providers: used, limit, remaining]
  U --> MB[members: answers today]
```

### Database

1. A migration adds `usage` (Data Model).

```mermaid
erDiagram
  members ||--o{ usage : "answers counted in"
  usage {
    date day
    text provider
    uuid member_id FK
    int count
  }
```

### Storage

No changes.

### Deployment

1. `GROQ_API_KEY` is set on Render and in local `.env` files; CI uses the fake.

```mermaid
flowchart LR
  S[Server] --> G[Gemini Flash-Lite]
  S -. 429 or 5xx .-> GQ[Groq]
  CI[CI] --> F[fake llm]
```

### Testing

**Automated** (HTTP API with a fake `llm` per provider and a controllable clock in Pacific Time):

1. Gemini returns a 429 before the first token → the answer comes from Groq, and both calls are recorded.
2. Gemini returns a daily-quota 429 → the next question goes straight to Groq.
3. Both providers have used up their daily quota → passages with "Answers are unavailable until 00:00 PT"; both return 5xx → "Answers are unavailable right now".
4. A member's 31st answered question of the day → passages with "Daily question limit reached; resets at 00:00 PT"; "Not in the documents" replies below the threshold don't count; the count resets at 00:00 PT.
5. The usage endpoint's counts match the calls made; a member calling it → 403.

**Manual:** the Members page's counts change after asking a question.

```mermaid
flowchart LR
  T[pytest] --> C[test client]
  C --> PG[(Postgres container)]
  C --> FG[fake Gemini]
  C --> FQ[fake Groq]
  C --> CK[fixed clock, PT]
```

**Done when:** in production, after a few questions the Members page shows today's counts per provider and per user that match the questions asked, and each provider's remaining quota.

## P9: Google sign-in

**Status:** not started  
**Plan:** —  
**Description:** A user signs in with Google under the same allowlist rules as email and password.  
**Requirements:** FR-1 (Google)  
**Needs:** Q21

### Backend

1. A Google account's verified email matches its allowlist entry on first sign-in (Design Rules 6.1.5); no new code is expected.

```mermaid
sequenceDiagram
  participant B as Browser
  participant NA as Neon Auth
  participant G as Google
  participant S as Server
  B->>NA: Continue with Google
  NA->>G: OAuth redirect
  G-->>NA: verified email
  NA-->>B: session JWT
  B->>S: GET /me
  S-->>B: role, or 403
```

### Frontend

1. The Sign-in page has a "Continue with Google" button.

### Database

No changes.

### Storage

No changes.

### Deployment

1. Neon Auth on `dev` has Google sign-in on with Neon's shared credentials; Neon Auth on `main` has it on with the operator's own Google OAuth client (Q21).

```mermaid
flowchart LR
  D[Neon Auth dev] --> SC[shared credentials]
  M[Neon Auth main] --> OC[own OAuth client]
  OC --> GC[Google Cloud: redirect URI]
```

### Testing

**Automated** (HTTP API with a fake JWKS issuing Google-style tokens):

1. `GET /me` with a token from a Google sign-in, with a verified allowlisted email → 200 with the member's role.
2. The same with an email not on the allowlist → 403 "Ask an admin for access".

**Manual:** Google sign-in works locally against `dev`.

```mermaid
flowchart LR
  T[pytest] --> C[test client]
  C --> J[fake JWKS: Google tokens]
  C --> PG[(Postgres container)]
```

**Done when:** in production, an allowlisted user signs in with Google and sees the Ask page, while a Google account not on the allowlist sees "Ask an admin for access".

## P10: Release check

**Status:** not started  
**Plan:** —  
**Description:** The question set fixes the answer threshold and shows that AskDocs meets its quality, speed, capacity, cost, and privacy targets in production.  
**Requirements:** NFR-1, NFR-2, NFR-5, NFR-6, NFR-7, NFR-8, NFR-9, NFR-10

### Backend

1. The question set: 25 questions about the demo library (P5) with their expected answers and citations, including off-topic questions, stored in the app folder.
2. A script, run by hand because it spends real quota, sends the question set to a server and records each answer, its citations, and the time to the passages and to the first word.
3. Q19 is answered from the script's results; `ANSWER_THRESHOLD` is set, Design Rules 6.8 updated, and Q19 removed from Open Decisions.

```mermaid
flowchart LR
  QS[question set] --> SC[script]
  SC -->|POST /ask| PR[Production]
  PR --> RES[answers, citations, timings]
  RES --> Q19[set the threshold]
```

### Frontend

No changes.

### Database

No changes.

### Storage

No changes.

### Deployment

1. PROJECT.md records the question-set results and every measured NFR, and marks every requirement done.

```mermaid
flowchart LR
  PR[Production] --> LG[Render logs: NFR-10]
  PR --> BL[billing pages: NFR-9]
  PR --> SZ[database and storage size: NFR-8]
  PR --> US[usage counts: NFR-7]
  LG --> PJ[PROJECT.md]
  BL --> PJ
  SZ --> PJ
  US --> PJ
```

### Testing

**Automated:** no new tests; answer quality and the threshold are checked by hand (ARCHITECTURE.md, Testing).

**Manual:** the question-set run, the NFR measurements, and a search of a day of Render logs for question-set text.

```mermaid
flowchart LR
  RUN[question-set run] --> N1[NFR-1, NFR-2 timings]
  RUN --> N5[NFR-5 correct and cited]
  RUN --> N6[NFR-6 off-topic replies]
```

**Done when:** on an awake production server, the question set meets NFR-1, NFR-2, NFR-5, and NFR-6; the usage counts show one embedding and one model call per question, so 200 questions a day fit the free quotas (NFR-7); the database and storage sizes scaled to 1,000 documents fit the free limits (NFR-8); every provider's billing page shows $0 (NFR-9); and a day of Render logs contains no question-set text (NFR-10).
