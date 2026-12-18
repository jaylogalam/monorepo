# AskDocs: Product Requirements Document

# 1. Overview

## 1.1 Summary

AskDocs is a web app where a company's staff ask questions about its internal documents. Admins upload policies, handbooks, and manuals; members search them by meaning and get short answers that cite the document and page or section, so every answer can be checked.

## 1.2 Problem

Company knowledge sits in PDFs, Word files, and notes that staff search by file name or ask colleagues about.

- Keyword search misses passages that use different words than the question.
- Finding one rule means opening and skimming several long documents.
- General chat assistants don't know the company's documents, and their answers can't be checked against a source.

As a result, staff interrupt colleagues, act on half-remembered rules, or give up looking.

## 1.3 Solution

The admin uploads documents, replaces outdated versions, and deletes ones that no longer apply. The app indexes each document, shows its progress, and rejects files it can't read (e.g. scanned PDFs) with the reason. The admin also decides who can use the app by adding emails to the allowlist and setting each user's role.

The member types a question and gets a short answer, written out as it is generated, with citations and the passages it was based on. When the documents don't cover the question, the app replies "Not in the documents" instead of guessing. When answers are unavailable, the app still shows the matching passages.

## 1.4 Users

| Role | Who | Can |
| --- | --- | --- |
| Superadmin | An operator-seeded owner configured via `ADMIN_EMAILS`; cannot be demoted or removed. | Everything an Admin can, plus add, promote, demote, and remove Admins. |
| Admin | A person who maintains the company's document library and access. | Upload, replace, and delete documents; add and remove Members; see quota use. |
| Member | An employee who needs facts from company documents. | Ask questions, read passages, and open original documents. |
| Operator | The developer who deploys and runs the app. | Set the superadmins (`ADMIN_EMAILS`), connect the providers, and release new versions. |

## 1.5 Scenarios

1. A member asks "How many weeks of parental leave do I get?" and gets a two-sentence answer citing the leave policy's page, which opens in one click.
2. A member searches for a product code; the passages that contain that exact code come first.
3. An admin uploads a new travel policy as a replacement; members get answers from the old version until the new one is ready.
4. An admin uploads 40 handbook pages, keeps the Documents page open, and watches each document reach "ready".
5. A member asks about the cafeteria menu, which no document covers; the app replies "Not in the documents".

## 1.6 Goals

| ID | Goal |
| --- | --- |
| G-1 | Members find the passage that answers a question without opening files one by one. |
| G-2 | Every answer cites its sources, and each citation opens the original document. |
| G-3 | The app never presents an unsupported answer and says "Not in the documents" instead. |
| G-4 | Admins keep the library current and control who can use the app. |
| G-5 | The app runs on free services and keeps searching when its quotas run out. |

## 1.7 Non-goals

Never planned:

- Editing documents inside the app; admins edit the original and upload a replacement.
- Confidential or regulated documents; free providers may use submitted content for training.
- Anonymous or public access; every user signs in and is on the allowlist.
- Paid plans or uptime guarantees.

# 2. Project Scope

## 2.1 In Scope

1. Users: the admins and members of one company, invited by email, sharing one library.
2. Content: PDF files with a text layer, DOCX, TXT, and Markdown files, up to 20 MB each.
3. Scale: up to 1,000 documents (about 50 MB of extracted text), about 10 users, and about 200 questions a day.
4. Platforms: current desktop versions of Chrome, Firefox, Safari, and Edge.

## 2.2 Out of Scope

Deferred to a later release:

1. Follow-up questions that build on earlier answers (multi-turn chat).
2. Text recognition (OCR) for scanned PDFs and images.
3. Importing from Google Drive, Notion, Confluence, or other sources.
4. Summaries of whole documents.
5. Access rules per document or per department.
6. Usage analytics beyond daily quota counts.

## 2.3 Constraints

1. Cost: only free tiers of services and APIs; no account holds a payment card.
2. Data: documents must be non-confidential, because free model providers may use submitted content for training.
3. Location: users are outside the EEA, the UK, and Switzerland, where Gemini's terms require its paid plan.
4. Stack: the web app uses React, Vite, and shadcn/ui in this monorepo; the server uses FastAPI (Python, uv).
5. Services: Neon (Postgres with pgvector, Auth, Object Storage), Render (server), Vercel (web app), Gemini and Groq APIs.
6. Hosting: the server sleeps after 15 minutes without requests and takes about 1 minute to wake.

## 2.4 Assumptions

1. Free quotas stay near their 9 December 2026 levels (Gemini Flash-Lite 500 requests a day, Gemini embeddings 1,000 a day, Groq 100 a day). If wrong: the daily question capacity (NFR-7) and the per-member limit (FR-27) shrink.
2. Documents and questions are in English. If wrong: exact-term matching (FR-21) misses word forms and needs a setting per language.
3. Neon Auth's free plan supports Google sign-in. If wrong: the operator registers a Google OAuth client (Q21), or Google sign-in (FR-1) is dropped.
4. About 50 Markdown pages from the GitLab Handbook stand in for company documents in the demo and the question set. If wrong: the "Not in the documents" threshold (Q19) is tuned on unrepresentative data.
5. An admin keeps the Documents page open while documents index. If wrong: indexing pauses until someone opens the app (FR-17).

# 3. Project Requirements

## 3.1 Functional Requirements

| ID | Section | Requirement |
| --- | --- | --- |
| FR-1 | Access | The user can sign in with email and password or with Google; a wrong password shows "Wrong email or password". |
| FR-2 | Access | The app lets in only users whose email is on the allowlist; others see "Ask an admin for access". |
| FR-3 | Access | Each email the operator lists in `ADMIN_EMAILS` becomes a `superadmin` on startup, without being manually added to the allowlist; superadmins cannot be demoted or removed. |
| FR-4 | Access | Admins can add and remove regular members; only a `superadmin` can add or remove admins; a removed user is refused from their next request. |
| FR-5 | Access | Only a `superadmin` can promote a member to admin or demote an admin to member; the app refuses to demote or remove a `superadmin` or the last admin. |
| FR-6 | Access | Members see only Ask and Documents; upload, replace, delete, Members, and Usage are shown to admins and superadmins only. |
| FR-7 | Documents | The admin can upload PDF, DOCX, TXT, and Markdown files up to 20 MB; other files are rejected with the reason. |
| FR-8 | Documents | The app rejects a PDF with no text layer with "This PDF has no text; scanned PDFs aren't supported". |
| FR-9 | Documents | The app rejects a file whose content matches an existing document with "Already uploaded as <title>". |
| FR-10 | Documents | The app rejects uploads past 1,000 documents with "The library is full (1,000 documents)". |
| FR-11 | Documents | The user can see every document with its title, type, page count, upload date, and status (queued, indexing, ready, failed). |
| FR-12 | Documents | The user can open a document's original file in the browser from the document list or a citation. |
| FR-13 | Documents | The admin can replace a document; the old version stays searchable until the new one is ready, and remains if indexing fails. |
| FR-14 | Documents | The admin can delete a document; it disappears from the list, search, and answers at once. |
| FR-15 | Indexing | The app indexes each uploaded document in the background and shows its progress on the Documents page. |
| FR-16 | Indexing | After a server restart, the app resumes unfinished indexing without redoing finished parts. |
| FR-17 | Indexing | While indexing runs, the Documents page shows "Indexing pauses when no one has this page open; keep it open until all documents are ready." |
| FR-18 | Indexing | A document that fails to index shows "failed" with the reason, and the admin can retry it. |
| FR-19 | Indexing | When the embedding quota runs out, indexing pauses, the document shows "Waiting for quota", and indexing resumes after the reset. |
| FR-20 | Search | The user can enter a question or phrase and see up to 8 ranked passages, each with its document and page or heading. |
| FR-21 | Search | Search matches both meaning and exact terms (product codes, acronyms), so a passage containing the exact term ranks near the top. |
| FR-22 | Search | When the embedding quota runs out, search matches exact words only and shows "Search by meaning is unavailable until 00:00 PT". |
| FR-23 | Answers | The app answers each question in a few sentences, using only the passages found, and shows the text as it is written. |
| FR-24 | Answers | Each answer cites document and page (PDF) or document and heading (other types); a PDF citation opens at that page. |
| FR-25 | Answers | When the passages don't support an answer, the app replies "Not in the documents" and still shows the closest passages. |
| FR-26 | Answers | When no answer model is available, the app shows the passages with "Answers are unavailable until 00:00 PT", or "right now" for outages. |
| FR-27 | Answers | A member can get 30 answers a day; past that the app shows passages with "Daily question limit reached; resets at 00:00 PT". |
| FR-28 | Answers | While the server is waking up, the app shows "Starting the server…" until it responds, then sends the pending request. |
| FR-29 | Admin | The admin can see today's request counts per provider and per user, and each provider's remaining daily quota. |
| FR-30 | Access | The user can reset a forgotten password with a code sent to their email; the request reveals nothing about whether the email has an account. |

## 3.2 Non-functional Requirements

| ID | Section | Requirement |
| --- | --- | --- |
| NFR-1 | Performance | On an awake server, the first words of an answer appear within 3 s of asking, for 95% of questions in the question set. |
| NFR-2 | Performance | On an awake server, passages appear within 2 s of asking, for 95% of questions in the question set. |
| NFR-3 | Performance | A 20-page text PDF is ready within 2 minutes of upload while the server stays awake (estimate). |
| NFR-4 | Availability | A sleeping server answers its first request within 90 s. |
| NFR-5 | Quality | On the question set of 25 questions, at least 80% of answers are correct and cite the right page or heading (estimate). |
| NFR-6 | Quality | For the off-topic questions in the question set, the app replies "Not in the documents" at least 90% of the time (estimate). |
| NFR-7 | Capacity | The app serves 200 answered questions a day across all users within free quotas. |
| NFR-8 | Capacity | 1,000 documents (about 50 MB of text) fit within the free database (1 GB) and file storage (5 GB). |
| NFR-9 | Cost | Running the app costs $0 a month, measured on each provider's billing page. |
| NFR-10 | Privacy | Logs never contain document text, questions, or answers, checked by searching a day of logs for question-set text. |
| NFR-11 | Security | Every request except the health check needs a valid session from an allowlisted user; others get no data. |
| NFR-12 | Resources | The server stays under 512 MB of memory while indexing a 20 MB file, measured on Render's metrics. |
| NFR-13 | Maintainability | Every pull request that changes the app passes lint, type checks, and tests in CI before merging. |

## 3.3 Goal Coverage

Each goal is met when its requirements are done.

| Goal | Met when | Requirements |
| --- | --- | --- |
| G-1 Find passages | A member finds the answering passage from a question in plain words. | FR-20, FR-21, NFR-1, NFR-2 |
| G-2 Cited answers | Every answer names its sources, and each opens the original. | FR-12, FR-23, FR-24, NFR-5 |
| G-3 No unsupported answers | Questions the documents don't cover get "Not in the documents". | FR-25, NFR-6 |
| G-4 Library and access | Admins manage documents and users without the operator's help. | FR-1 to FR-11, FR-13 to FR-18, FR-29, FR-30, NFR-3, NFR-11 |
| G-5 Free and resilient | The app costs nothing and keeps searching when quotas run out. | FR-19, FR-22, FR-26 to FR-28, NFR-4, NFR-7 to NFR-9, NFR-12 |

# 4. Main Flows

## 4.1 Sign-in and access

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

## 4.2 Upload and indexing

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

## 4.3 Asking a question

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

## 4.4 Waking the server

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

# 5. Glossary

| Term | Meaning |
| --- | --- |
| Allowlist | The list of emails the admins allow to use the app. |
| Library | All documents uploaded to the app, shared by every user. |
| Passage | A short piece of a document, a few paragraphs long, that the app returns for a question. |
| Citation | A link from an answer to the document and page or heading it came from. |
| Indexing | The app's processing of an uploaded document so that it can be searched. |
| Quota | The number of requests a free provider allows per minute or per day. |
| Text layer | The selectable text inside a PDF; scanned PDFs contain only images of text. |
| Question set | 25 questions with known answers about the demo documents, used to measure answer quality. |

# 6. Revision History

| Version | Date | Change | Affects | Reason |
| --- | --- | --- | --- | --- |
| 1.0 | 2026-12-09 | Initial plan. | All | — |
| 1.1 | 2026-12-11 | Add FR-30 password reset. | FR-30, G-4 | Users who forget their password need a way back in without an admin. |
| 1.2 | 2026-12-17 | Add `superadmin` role for operator-seeded owners (`ADMIN_EMAILS`). | Users, FR-3 to FR-6 | Keep operator owners immutable and restrict admin creation/role changes to superadmins. |
