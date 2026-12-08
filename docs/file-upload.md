# Todo: Document upload

Tracks the work for [Document upload](features.md#1-document-upload). The behavior and the flow are defined there; the MVP requirement it covers is FR-1 in the [PRD](../apps/knowledge-search/PRD.md#31-functional-requirements).

## 1. Setup

- [x] Create a private R2 bucket for dev (no public access).
  - Dev uses its own bucket. No local S3 stand-in (MinIO).
- [x] Create an R2 API token with read/write access to that bucket.
- [x] Set up a PostgreSQL database for dev: Neon.
  - Copy the connection string from the Neon dashboard (Connect) into `DATABASE_URL`. Use the direct (non-pooled) one for now; it must include `?sslmode=require`.
  - pgvector is not needed until ingestion. Neon supports it: `create extension vector;`.
- [x] Create `apps/knowledge-search/server/.env` (gitignored) with:
  - `DATABASE_URL`
  - `CLOUDFLARE_R2_ACCOUNT_ID`, `CLOUDFLARE_R2_ACCESS_KEY_ID`, `CLOUDFLARE_R2_SECRET_ACCESS_KEY`, `CLOUDFLARE_R2_BUCKET`

## 2. Database

- [x] Add the `Document` model in `apps/knowledge-search/server/src/models.py` and the first Alembic revision `alembic/versions/0001_create_documents.py` (see [Data Model](../apps/knowledge-search/ARCHITECTURE.md#4-data-model) and [Migrations](../apps/knowledge-search/server/README.md#migrations)). It creates the `knowledge_search` schema and this table:

  ```sql
  create table knowledge_search.documents (
    id          uuid primary key,
    name        text not null,
    size_bytes  bigint not null check (size_bytes > 0),
    file_key    text not null unique,
    uploaded_at timestamptz not null default now()
  );
  ```

  - Only successful uploads get a row. `uploading` and `failed` exist only in the browser, so there is no `status` column yet. [Ingestion](features.md#3-ingestion) adds one.
  - The backend generates `id` before the R2 upload so the file key can use it.
  - Models are SQLAlchemy 2.1, migrations are Alembic, and the driver is `psycopg` 3.

- [ ] Apply it from `apps/knowledge-search/server`: `uv run alembic upgrade head`. Then `downgrade -1` and `upgrade head` once to check both directions. `DATABASE_URL` must be the direct (non-pooled) Neon string.

## 3. Backend (`apps/knowledge-search/server`)

- [ ] Add dependencies: `uv add boto3`. Already added: `sqlalchemy`, `alembic`, `psycopg[binary]`.
  - `fastapi[standard]` already includes `python-multipart` for file uploads.
- [ ] `src/storage.py`: R2 client with `put(key, file)` and `delete(key)`.
  - `boto3.client("s3", endpoint_url=f"https://{CLOUDFLARE_R2_ACCOUNT_ID}.r2.cloudflarestorage.com", region_name="auto", ...)`
  - `put_object(..., ContentType="application/pdf")`.
  - Key: `knowledge-search/documents/{id}.pdf`. The bucket is shared by all apps, so each app uses its own prefix. The original file name is stored only in PostgreSQL, so user input never ends up in a key.
- [x] `src/db.py`: SQLAlchemy engine from `DATABASE_URL` and `insert_document(id, name, size_bytes, file_key)` returning the `Document`.
- [ ] `src/documents.py`: `APIRouter` with `POST /documents`.
  - Request: `multipart/form-data` with one `file` field. One request per file.
  - Use a sync `def` handler so the blocking `boto3` / `psycopg` calls run in FastAPI's thread pool.
  - Steps:
    1. `file.size > 20 * 1024 * 1024` → `413` `"File is larger than 20 MB"`.
    2. First 5 bytes are not `%PDF-` → `415` `"Only PDF files are accepted"`. Seek back to 0. (Checks the contents, not what the browser says the file is.)
    3. `id = uuid4()`, `key = f"knowledge-search/documents/{id}.pdf"`.
    4. `storage.put(key, file.file)`. On failure → `502` `"Could not store the file"`.
    5. `db.insert_document(...)`. On failure → `storage.delete(key)`, then `500` `"Could not save the document"`. If the delete also fails, log the key at error level so it can be removed by hand.
    6. `201` with `{ id, name, size_bytes, uploaded_at }`.
  - Errors use FastAPI's default `{"detail": "..."}` body; the frontend shows it as the reason.
  - Known limit: Starlette reads the whole body before the handler runs, so oversized files are received in full before being rejected. Fine for one user; cap the request size in a reverse proxy if the app goes public.
- [ ] Register the router in `src/main.py`.
- [ ] `tests/test_documents.py` (`pytest` + `TestClient`, `storage` and `db` replaced by fakes):
  - [ ] Non-PDF content, even named `.pdf` → `415`, nothing stored.
  - [ ] File over 20 MB → `413`, nothing stored.
  - [ ] Database insert fails → R2 object deleted, `500`.
  - [ ] Valid PDF → `201`, one stored object, one row with the same key.

## 4. Frontend (`apps/knowledge-search/web`)

- [ ] `vite.config.ts`: add `server.proxy` sending `/api/*` to `http://localhost:8000` (strip `/api`).
  - Same origin in dev, so no CORS. Production routing is not decided yet.
- [ ] Add a progress bar to `packages/ui`: `pnpm dlx shadcn@latest add progress` from `apps/knowledge-search/web` (`components.json` points at the shared package).
- [ ] `src/features/upload/validate.ts`: `MAX_BYTES = 20 * 1024 * 1024` and `isPdf(file)`.
  - PDF if MIME type is `application/pdf` or the name ends in `.pdf`.
- [ ] `src/features/upload/upload-file.ts`: `(file, onProgress) => Promise<Document>` using `XMLHttpRequest`.
  - `fetch` has no upload progress, so use `xhr.upload.onprogress`.
  - Posts `FormData` with `file` to `/api/documents`.
  - `2xx` → resolve. `4xx` / `5xx` → reject with `detail` from the JSON body (fall back to the status text). `onerror` / `ontimeout` → reject with `"Network error"`.
- [ ] Upload state with `useState` in `App` (or a `useUploads` hook in `features/upload`), no store library:

  ```ts
  type Upload = {
    id: string // crypto.randomUUID()
    file: File // kept so Retry can re-send it
    status: "invalid" | "uploading" | "uploaded" | "failed"
    progress: number // 0–100
    error?: string
  }
  ```

  - `invalid`: rejected by the browser check. Shows the reason, no Retry (the same file would fail again).
  - Each file uploads on its own, so one failure doesn't stop the others.
  - The list is lost on reload, as the feature says.

- [ ] `src/features/upload/upload-dropzone.tsx`: a `<label>` wrapping a hidden `<input type="file" accept="application/pdf,.pdf" multiple>`, plus `onDragOver` / `onDrop`.
  - Must be reachable by keyboard (the `<label>` + `<input>` handles this).
- [ ] `src/features/upload/upload-list.tsx`: one row per file with name, size, status (`Badge`), progress bar, error reason, and a Retry `Button` for `failed`.
  - Status is shown as text, not color alone.
  - Retry sets the entry back to `uploading` with progress 0 and re-sends the same `File`.
- [ ] `src/App.tsx`: replace the starter page with the dropzone and the list.

## 5. Check

- [ ] Backend tests pass: `uv run pytest`.
- [ ] Frontend `pnpm typecheck` and `pnpm lint` pass.
- [ ] Manual checks:
  - [ ] Real PDF → `uploaded`, file in R2, row in PostgreSQL.
  - [ ] Non-PDF renamed to `.pdf` → `failed` with the backend's reason.
  - [ ] Non-PDF file → `invalid` in the browser, no request sent.
  - [ ] 21 MB PDF → `invalid` in the browser, no request sent.
  - [ ] Several files at once, one bad → the others still upload.
  - [ ] Backend stopped → `failed` with `"Network error"`; start it, Retry → `uploaded`.
- [ ] Set **STATUS** for feature 1 in `docs/features.md`.

## Not decided yet

- Production routing between the app and the backend (same domain behind a proxy, or CORS).
- How the app is protected from public access without login (open question in the [scope](scope.md#users), Q1 in [Open Decisions](../apps/knowledge-search/PROJECT.md#2-open-decisions)). Until then, the upload endpoint is open to anyone who can reach it.
