# AskDocs: Phases

**Rules:**

- Every phase ends with lint, type checks, and its tests passing.

# 1. Order

Each phase ships to production before the next starts. A phase blocked by an open decision (PROJECT.md, Open Decisions) waits for its answer; P9 can run at any point after P1 once Q21 is answered.

| Phase | Name | Depends on | Blocked by |
| --- | --- | --- | --- |
| P1 | Walking skeleton | — | — |
| P2 | Members and roles | P1 | — |
| P3 | Document library | P2 | — |
| P4 | Indexing | P3 | Q20 |
| P5 | Search | P4 | — |
| P6 | Replacing documents | P5 | — |
| P7 | Cited answers | P5 | — |
| P8 | Quotas and fallback | P7 | — |
| P9 | Google sign-in | P1 | Q21 |
| P10 | Release check | P4 to P9 | — |

# 2. Phases

## P1: Walking skeleton

**Status:** done; manual checks in PROJECT.md 3.3  
**Plan:** [001](plans/001-project-setup-and-deployment.md)  
**Description:** An allowlisted user signs in to the deployed app and sees their role, with CI guarding every change.  
**Requirements:** FR-1 (email and password only), FR-2, FR-3, FR-28, NFR-4, NFR-11, NFR-13

**Outputs:**

1. The web app and server exist in `apps/ask-docs/web` and `apps/ask-docs/server`, each with a README of run commands.
2. A Docker Compose file runs Postgres with pgvector for local development.
3. The database has the `vector` extension and the `members` table (Data Model), created by migration.
4. The server answers `GET /health` without a session and `GET /me` with the user's role (Design Rules 6.1).
5. The web app has a Sign-in page (email and password with a verification code) and an Ask page that shows the user's email and role.
6. The web app shows "Starting the server…" while the server wakes up (Design Rules 6.10).
7. The web app runs on Vercel and the server on Render, both deployed from `main`, with Neon `main` behind production and `dev` behind local sign-in.
8. A CI workflow runs server and web checks on pull requests that change the app.

**Tests:**

1. `GET /health` with no token → 200.
2. `GET /me` with no token, an expired token, or a token signed by an unknown key → 401.
3. `GET /me` as an allowlisted user with a verified email → 200 with role `member`.
4. `GET /me` as an allowlisted user with an unverified email → 403 "Ask an admin for access".
5. `GET /me` as a user not on the allowlist → 403 "Ask an admin for access".
6. `GET /me` as an `ADMIN_EMAILS` user on first sign-in → 200 with role `admin`.
7. A request from an origin other than the web app's → no CORS allow header.

**Done when:** on the production URL, an `ADMIN_EMAILS` user signs up, verifies the code, and sees "admin" on the Ask page, while a user not on the allowlist sees "Ask an admin for access".

## P2: Members and roles

**Status:** not started  
**Plan:** —  
**Description:** An admin manages the allowlist and roles on a Members page, and members see only the pages they may use.  
**Requirements:** FR-4, FR-5, FR-6 (Members page)

**Outputs:**

1. The `members` module adds, removes, and changes the role of allowlist entries (Components); emails are stored lowercased.
2. Admin-only endpoints list, add, remove, and change the role of members; a member calling them gets 403 (Security 3).
3. Removing or demoting the last admin is refused with 409 "There must be at least one admin".
4. A removed user's next request gets 403 "Ask an admin for access" (Design Rules 6.1.4).
5. The web app has a navigation bar with Ask for everyone and Members for admins only.
6. The Members page lists each email, its role, and whether the user has signed in, with add, remove, and role controls.

**Tests:**

1. A member calls each members endpoint → 403.
2. An admin adds `New@X.com` → stored as `new@x.com` with role `member`; that user's `GET /me` → 200.
3. An admin adds an email already on the allowlist → 409, and no row is added.
4. An admin removes a user → that user's next `GET /me` → 403.
5. An admin promotes a member → their `GET /me` returns `admin`; demoting them returns `member`.
6. Demoting or removing the only admin → 409, and the row is unchanged.

**Done when:** in production, the admin adds a second email, that user signs up and sees the Ask page with no Members link, and after the admin removes them, their next page load shows "Ask an admin for access".

## P3: Document library

**Status:** not started  
**Plan:** —  
**Description:** An admin uploads and deletes documents, and every user sees the library and opens the original files.  
**Requirements:** FR-6 (document controls), FR-7, FR-9, FR-10, FR-11, FR-12 (from the document list), FR-14

**Outputs:**

1. MinIO runs in Docker Compose and CI; the `storage` module wraps the S3 API, and production uses Neon Object Storage.
2. The database has `documents` and `document_versions` tables (title, file type, size, page count, SHA-256, storage key, status), created by migration (Design Rules 6.2).
3. Upload checks run in order: size before reading the body (413), type from content signature and extension (415 with the reason), library count (409), duplicate hash (409 "Already uploaded as <title>") (Limits and Quotas, Security 6).
4. A new upload is stored and listed as "queued"; PDFs get their page count at upload.
5. Any user gets the document list and a signed link to the original file, valid for 5 minutes (Security 5).
6. An admin deletes a document: its rows and stored file go in one step, and a failed storage delete is retried at the next start (Design Rules 6.2.4).
7. The web app has a Documents page for every user with title, type, page count, upload date, and status, an open link per document, and upload and delete controls for admins only.

**Tests:**

1. An admin uploads a PDF, a DOCX, a TXT, and a Markdown file → each 201 and listed as "queued".
2. A 20 MB + 1 byte file → 413 "Files must be 20 MB or smaller", and nothing is stored.
3. An `.exe` file, and a PDF renamed to `.docx` → 415 with the reason.
4. A file with the same content as an existing document under another name → 409 "Already uploaded as <title>".
5. An upload with 1,000 documents already in the library → 409 "The library is full (1,000 documents)".
6. A member uploads or deletes → 403; a member lists documents and opens a file → 200.
7. The file link returns the uploaded bytes and carries a 5-minute expiry.
8. An admin deletes a document → it is gone from the list, and its file is gone from storage.

**Done when:** in production, the admin uploads a PDF and a Markdown file, a member sees both as "queued" and opens the PDF in the browser, and the admin deletes the Markdown file.

## P4: Indexing

**Status:** not started  
**Plan:** —  
**Description:** Uploaded documents index in the background with visible progress, survive restarts, and wait out embedding quotas.  
**Requirements:** FR-8, FR-15, FR-16, FR-17, FR-18, FR-19, NFR-3, NFR-12

**Outputs:**

1. The database has `jobs` and `chunks` tables, created by migration; each chunk has its text, page or heading, a vector of the Q20 size, and a full-text column with the `english` configuration, with vector and full-text indexes. Documents left "queued" by P3 get jobs.
2. The `parsing`, `chunking`, and `embeddings` modules follow Design Rules 6.3 to 6.5, with Gemini embeddings in production and a fake in tests.
3. The `ingest` worker runs in the server process, one job at a time, saving state after each batch, resuming at start, and waiting out quota errors (Design Rules 6.6).
4. A PDF with no text layer fails with "This PDF has no text; scanned PDFs aren't supported"; other failures show their reason, and an admin can retry a failed document.
5. The document list reports each document's status ("Waiting for quota" included) and how many of its chunks are embedded.
6. The Documents page shows progress, shows the FR-17 notice while any job is unfinished, polls every 10 s until all jobs finish (Design Rules 6.10.2), and shows a retry control to admins.
7. The Gemini API key is set on Render and in local `.env` files; CI uses the fake.

**Tests:**

1. A PDF, a DOCX, a TXT, and a Markdown file each reach "ready"; every PDF chunk has one page, every DOCX and Markdown chunk one heading, and no chunk crosses either (Design Rules 6.4.2).
2. An image-only PDF → "failed" with "This PDF has no text; scanned PDFs aren't supported".
3. A corrupt DOCX → "failed" with the reason; an admin retries it → "queued"; a member retries it → 403.
4. The worker stops after the second of three batches and restarts → the job reaches "ready" with one more embedding call, for the third batch.
5. A job left in "parsing" at start → back to "queued", then "ready".
6. The fake embeddings return a daily-quota 429 → the document shows "Waiting for quota", not "failed"; a per-minute 429 → the job continues after the retry time.
7. Two uploads → indexed one at a time, oldest first.

**Done when:** in production, the admin uploads a 20-page text PDF with the Documents page open and sees it reach "ready" within 2 minutes (NFR-3), a scanned PDF shows "failed" with the reason, and Render's metrics stay under 512 MB while a 20 MB PDF indexes (NFR-12).

## P5: Search

**Status:** not started  
**Plan:** —  
**Description:** A user types a question and sees the best-matching passages, by meaning and by exact term, even when the embedding quota is used up.  
**Requirements:** FR-20, FR-21, FR-22

**Outputs:**

1. The `retrieval` module runs vector and full-text search over current versions only and fuses them with Reciprocal Rank Fusion (Design Rules 6.7).
2. `POST /ask` streams Server-Sent Events: a `passages` event with up to 8 passages (document, title, page or heading, text), then `done`.
3. When the embedding quota is used up, search runs on full text only and sends "Search by meaning is unavailable until 00:00 PT" as a notice event.
4. The web app's `api-client` reads the event stream, and the Ask page has a question box and a passage list; each passage names its document and page or heading and opens the original file.

**Tests:**

1. With fixed vectors, the chunk nearest the question's vector ranks first, and at most 8 passages return.
2. A product code in one chunk only, with a neutral vector → that chunk ranks in the top 3.
3. A daily-quota 429 on the question's embedding → full-text passages plus the notice.
4. Chunks of a deleted document are never returned.
5. `POST /ask` with no token → 401; as a member → 200.

**Done when:** in production, a member asks about a passage of an indexed document in different words and sees it among the passages, and a search for a product code puts the passage containing it first.

## P6: Replacing documents

**Status:** not started  
**Plan:** —  
**Description:** An admin replaces a document, and search keeps using the old version until the new one is ready.  
**Requirements:** FR-13

**Outputs:**

1. An admin-only replace endpoint runs the P3 upload checks, stores the file as a new version, and queues its job (Design Rules 6.2.3).
2. The document's current version switches when the new version's job reaches "ready"; the old version's chunks and file are then deleted.
3. A failed replacement leaves the old version current; the document shows the failure and the retry control.
4. The Documents page has a Replace control for admins and shows the new version's status next to the current one.

**Tests:**

1. While the replacement indexes, search returns only the old version's passages, and the file link opens the old file.
2. After the replacement is "ready", search returns only the new version's passages, and the old file is gone from storage.
3. The replacement fails → the old version stays searchable and its file opens; the document shows the reason.
4. A member calls the replace endpoint → 403.

**Done when:** in production, the admin replaces a document, a search during indexing returns the old text, and after "ready" the same search returns the new text.

## P7: Cited answers

**Status:** not started  
**Plan:** —  
**Description:** A member gets a short streamed answer from the passages, with citations that open the source, or "Not in the documents".  
**Requirements:** FR-12 (from a citation), FR-23, FR-24, FR-25

**Outputs:**

1. The `llm` module streams answers from Gemini Flash-Lite, with a fake in tests.
2. The `answers` module applies the similarity threshold, builds the prompt, and maps cited passage numbers to document and page or heading (Design Rules 6.8); the threshold is a server setting until Q19 fixes its value in P10.
3. After the `passages` event, `POST /ask` sends `token` events, then a `citations` event, or a `not_in_documents` event when the threshold or the model's `NOT_IN_DOCUMENTS` reply says so.
4. The Ask page writes the answer as it arrives and shows citations as links; a PDF citation opens at its page, and other citations open the file and name the heading.
5. Logs from `POST /ask` contain no question, passage, or answer text (NFR-10).

**Tests:**

1. The fake model returns tokens citing passages 1 and 3 → `token` events in order, then citations with those passages' documents and pages or headings.
2. The best similarity is below the threshold → `not_in_documents` after the passages, and the model is not called.
3. The fake model replies `NOT_IN_DOCUMENTS` → `not_in_documents`, and no citations.
4. A cited number outside the passage list → left out of the citations.
5. The log lines written during `POST /ask` contain neither the question nor any passage text.

**Done when:** in production, a member asks a question an indexed PDF answers, sees the answer written out with a citation, and clicks it to open the PDF at the cited page; a question no document covers gets "Not in the documents" with the closest passages.

## P8: Quotas and fallback

**Status:** not started  
**Plan:** —  
**Description:** Answers fall back to Groq, members stay within a daily limit, and admins see quota use.  
**Requirements:** FR-26, FR-27, FR-29

**Outputs:**

1. The database has a `usage` table of daily counts per provider and per user (days in Pacific Time), created by migration.
2. The `quotas` module records every provider call and every member answer; a question counts toward the limit only when a model is called (Design Rules 6.8.1).
3. The `llm` module falls back to Groq on a 429 or 5xx before the first token, and skips a provider with a used-up daily quota until its reset (Design Rules 6.9).
4. Past the member limit, or with no model available, `POST /ask` sends the passages and the FR-26 or FR-27 notice instead of an answer.
5. An admin-only usage endpoint returns today's counts per provider and per user and each provider's remaining daily quota (Limits and Quotas); the Members page shows them.
6. The Groq API key is set on Render and in local `.env` files; CI uses the fake.

**Tests:**

1. Gemini returns a 429 before the first token → the answer comes from Groq, and both calls are recorded.
2. Gemini returns a daily-quota 429 → the next question goes straight to Groq.
3. Both providers have used up their daily quota → passages with "Answers are unavailable until 00:00 PT"; both return 5xx → "Answers are unavailable right now".
4. A member's 31st answered question of the day → passages with "Daily question limit reached; resets at 00:00 PT"; "Not in the documents" replies below the threshold don't count; the count resets at 00:00 PT.
5. The usage endpoint's counts match the calls made; a member calling it → 403.

**Done when:** in production, after a few questions the Members page shows today's counts per provider and per user that match the questions asked, and each provider's remaining quota.

## P9: Google sign-in

**Status:** not started  
**Plan:** —  
**Description:** A user signs in with Google under the same allowlist rules as email and password.  
**Requirements:** FR-1 (Google)

**Outputs:**

1. Neon Auth on the `main` and `dev` branches has Google sign-in on, with the credentials Q21 chooses.
2. The Sign-in page has a "Continue with Google" button.
3. A Google account's verified email matches its allowlist entry on first sign-in (Design Rules 6.1.5).

**Tests:**

1. `GET /me` with a token from a Google sign-in, with a verified allowlisted email → 200 with the member's role.
2. The same with an email not on the allowlist → 403 "Ask an admin for access".

**Done when:** in production, an allowlisted user signs in with Google and sees the Ask page, while a Google account not on the allowlist sees "Ask an admin for access".

## P10: Release check

**Status:** not started  
**Plan:** —  
**Description:** The question set fixes the answer threshold and shows that AskDocs meets its quality, speed, capacity, cost, and privacy targets in production.  
**Requirements:** NFR-1, NFR-2, NFR-5, NFR-6, NFR-7, NFR-8, NFR-9, NFR-10

**Outputs:**

1. Production holds the demo library: a subset of the GitLab Handbook (Assumption 4).
2. The question set: 25 questions with their expected answers and citations, including off-topic questions, stored in the app folder.
3. A script, run by hand because it spends real quota, sends the question set to a server and records each answer, its citations, and the time to the passages and to the first word.
4. Q19 is answered from the script's results; the threshold is set, Design Rules 6.8 updated, and Q19 removed from Open Decisions.
5. PROJECT.md records the question-set results and every measured NFR, and marks every requirement done.

**Tests:** no new automated tests; answer quality and the threshold are checked by hand (ARCHITECTURE.md, Testing).

**Done when:** on an awake production server, the question set meets NFR-1, NFR-2, NFR-5, and NFR-6; the usage counts show one embedding and one model call per question, so 200 questions a day fit the free quotas (NFR-7); the database and storage sizes scaled to 1,000 documents fit the free limits (NFR-8); every provider's billing page shows $0 (NFR-9); and a day of Render logs contains no question-set text (NFR-10).
