# AskDocs: Phases

**Rules:**

- Every phase ends with lint, type checks, and its tests passing.
- Each phase is one small feature that one developer builds and ships to production in one agile iteration.
- A phase starts once every phase pointing to it in the Order chart is done.

# 1. Order

```mermaid
flowchart LR
  P1[P1 Walking skeleton] --> P2[P2 Email sign-in]
  P1 --> P3[P3 Wake-up banner]
  P2 --> P4[P4 Allowlist and operator admins]
  P4 --> P5[P5 Members page]
  P4 --> P8[P8 Google sign-in]
  P4 --> P9[P9 Document upload]
  P5 --> P6[P6 Adding and removing members]
  P5 --> P7[P7 Changing roles]
  P9 --> P10[P10 Opening documents]
  P9 --> P11[P11 Deleting documents]
  P9 --> P12[P12 Indexing worker]
  P12 --> P13[P13 Indexing progress]
  P12 --> P14[P14 Failed indexing and retry]
  P12 --> P15[P15 Embedding quota wait]
  P12 --> P16[P16 Hybrid search]
  P12 --> P17[P17 Demo library]
  P16 --> P18[P18 Full-text fallback]
  P16 --> P19[P19 Replacing documents]
  P16 --> P20[P20 Cited answers]
  P10 --> P20
  P20 --> P21[P21 Not in the documents]
  P20 --> P22[P22 Groq fallback]
  P20 --> P23[P23 Member daily limit]
  P22 --> P24[P24 Usage dashboard]
  P23 --> P24
  P2 --> P26[P26 Password reset]
  P3 & P6 & P7 & P8 & P11 & P13 & P14 & P15 & P17 & P18 & P19 & P21 & P24 & P26 --> P25[P25 Release check]
```

# 2. Phases

## P1: Walking skeleton

**Description:** The project is set up and deployed end to end with the unchanged web framework template, and a connection check shows that every service is reachable.  
**Requirements:** NFR-4, NFR-13

**Outputs:**

1. The server and the web app exist in `apps/ask-docs/server` and `apps/ask-docs/web`, each with a README of run commands; the web app is the unchanged framework template.
2. Docker Compose runs Postgres with pgvector and RustFS for local development.
3. The server answers a health check, and a connection check reports whether each service is reachable: Postgres, Neon Auth, object storage, Gemini, and Groq.
4. The web app runs on Vercel and the server on Render, both deployed from `main`, with Neon `main` behind production.
5. CI runs lint, type checks, and tests for the server and the web app on every pull request that changes the app.

**Tests:**

1. The health check with no session → 200.
2. The connection check with every service reachable → each service reported as connected.
3. The connection check with one service misconfigured (wrong URL or key) → that service reported as failing with the reason, and the others as connected.

**Done when:** the production web URL shows the template page, the sleeping server answers its health check within 90 s (NFR-4), and the connection check reports every production service as connected.

## P2: Email sign-in

**Description:** A user signs up and signs in with email and password and lands on an empty Ask page.  
**Requirements:** FR-1 (email and password)

**Outputs:**

1. The web app has a Sign-in page with sign-up, sign-in, and the emailed verification code, and an empty Ask page behind it.

**Tests:**

1. A wrong password → "Wrong email or password".
2. A server request with no session or an expired one → 401.

**Done when:** in production, a new user signs up, enters the emailed code, and sees the Ask page.

## P3: Wake-up banner

**Description:** The web app tells the user when the server is waking up and sends the pending request once it answers.  
**Requirements:** FR-28

**Outputs:**

1. The web app shows "Starting the server…" while the server doesn't answer, then hides it and finishes the pending request.

**Tests:**

1. A request with no reply within 3 s → the banner shows until the health check answers.

**Done when:** in production, opening the app after the server has slept shows the banner, then the page.

## P4: Allowlist and operator admins

**Description:** Only allowlisted users and the operator's admins get past sign-in, and the Ask page shows the user's role.  
**Requirements:** FR-2, FR-3, NFR-11

**Outputs:**

1. The server admits only allowlisted, verified emails and the operator's `ADMIN_EMAILS` (seeded/upgraded as `superadmin`), and reports the user's role.
2. The Ask page shows the user's email and role.

**Tests:**

1. An email not on the allowlist → "Ask an admin for access".
2. An operator email in `ADMIN_EMAILS` on startup → role "superadmin".

**Done when:** in production, an operator owner sees "superadmin" on the Ask page, and a user not on the allowlist sees "Ask an admin for access".

## P5: Members page

**Description:** The admin sees every allowlisted email with its role on a Members page that members can't reach.  
**Requirements:** FR-6 (Members page)

**Outputs:**

1. The navigation bar shows Members to admins only, and the Members page lists each email, its role, and whether the user has signed in.

**Tests:**

1. A member requests the member list → refused.

**Done when:** in production, the admin sees the Members page, and a member sees no Members link.

## P6: Adding and removing members

**Description:** Admins add and remove allowlist members, while only superadmins can add or remove admins (and superadmins cannot be removed).  
**Requirements:** FR-4

**Outputs:**

1. The Members page has add and remove controls scoped by role (`superadmin` can add/remove `member` and `admin`; `admin` can add/remove `member` only).

**Tests:**

1. An admin adds a member → that user gets in; a regular admin adding or removing an admin → refused.
2. Removing a user → that user's next request is refused.

**Done when:** in production, the admin adds an email, that user signs in, and after removal their next page load shows "Ask an admin for access".

## P7: Changing roles

**Description:** Superadmins promote a member to admin or demote an admin to member.  
**Requirements:** FR-5

**Outputs:**

1. The Members page provides role controls to `superadmin` users for non-superadmin rows.

**Tests:**

1. A superadmin promotes a member → that user's role is "admin".
2. A regular admin changes a role, or anyone attempts to demote a superadmin or the last admin → refused.

**Done when:** in production, the admin promotes a member, who then sees the Members link.

## P8: Google sign-in

**Description:** A user signs in with Google under the same allowlist rules as email and password.  
**Requirements:** FR-1 (Google)  
**Needs:** Q21

**Outputs:**

1. The Sign-in page has a "Continue with Google" button.

**Tests:**

1. A Google sign-in with an allowlisted email → let in; with any other email → "Ask an admin for access".

**Done when:** in production, an allowlisted user signs in with Google.

## P9: Document upload

**Description:** The admin uploads documents, and every user sees them listed on a Documents page.  
**Requirements:** FR-6 (document controls), FR-7, FR-9, FR-10, FR-11

**Outputs:**

1. The admin uploads PDF, DOCX, TXT, and Markdown files up to 20 MB, which are stored and listed as "queued".
2. The Documents page lists every document with its title, type, page count, upload date, and status, and shows the upload control to admins only.

**Tests:**

1. An oversized, unsupported, or duplicate file, or an upload to a full library → rejected with the reason.
2. A member uploads → refused.

**Done when:** in production, the admin uploads a PDF, and a member sees it listed as "queued".

## P10: Opening documents

**Description:** A user opens a document's original file from the document list.  
**Requirements:** FR-12 (from the document list)

**Outputs:**

1. Each listed document has an Open button that shows the original file in a new tab.

**Tests:**

1. Open → the file's bytes, through a link that expires.

**Done when:** in production, a member opens an uploaded PDF in the browser.

## P11: Deleting documents

**Description:** The admin deletes a document, and it leaves the list and storage at once.  
**Requirements:** FR-14

**Outputs:**

1. The Documents page has a delete control for admins.

**Tests:**

1. An admin deletes a document → it is gone from the list and from storage.
2. A member deletes → refused.

**Done when:** in production, the admin deletes a document, and it disappears from the list.

## P12: Indexing worker

**Description:** The server indexes each uploaded document in the background and resumes after a restart.  
**Requirements:** FR-15 (background indexing), FR-16, NFR-3, NFR-12

**Outputs:**

1. The server parses, chunks, and embeds each queued document, one at a time, and marks it "ready".
2. After a restart, unfinished indexing resumes without redoing finished parts.

**Tests:**

1. A PDF, a DOCX, a TXT, and a Markdown file → each reaches "ready".
2. A restart during indexing → the job finishes without repeating finished batches.

**Done when:** in production, a 20-page text PDF reaches "ready" within 2 minutes (NFR-3), and the server stays under 512 MB while a 20 MB PDF indexes (NFR-12).

## P13: Indexing progress

**Description:** The Documents page shows each document's indexing progress and asks the user to keep it open.  
**Requirements:** FR-15 (progress), FR-17

**Outputs:**

1. The Documents page shows progress per document and the FR-17 notice while indexing runs, and refreshes until every document is ready.

**Tests:**

1. A document mid-indexing → its progress is reported.

**Done when:** in production, the progress of an indexing document rises on screen, and the notice disappears when it is ready.

## P14: Failed indexing and retry

**Description:** A document that can't be indexed shows why, and the admin retries it.  
**Requirements:** FR-8, FR-18

**Outputs:**

1. A failed document shows "failed" with the reason, and admins get a Retry control.

**Tests:**

1. A scanned PDF → "failed" with "This PDF has no text; scanned PDFs aren't supported".
2. An admin retries a failed document → "queued"; a member retries → refused.

**Done when:** in production, a scanned PDF shows "failed" with the reason.

## P15: Embedding quota wait

**Description:** Indexing pauses when the embedding quota runs out and resumes after the reset.  
**Requirements:** FR-19

**Outputs:**

1. A document waiting on the quota shows "Waiting for quota" instead of failing.

**Tests:**

1. A daily-quota error → "Waiting for quota", then "ready" after the reset.

**Done when:** a daily-quota error from the embeddings during local indexing shows "Waiting for quota", and indexing continues after the reset.

## P16: Hybrid search

**Description:** A user asks a question and sees the best-matching passages, by meaning and by exact term.  
**Requirements:** FR-20, FR-21

**Outputs:**

1. The Ask page shows up to 8 ranked passages per question, each with its document and page or heading.

**Tests:**

1. A question in different words → the matching passage ranks among the results.
2. An exact term in one passage only → that passage ranks near the top.

**Done when:** in production, a member finds a passage by meaning, and an exact term puts its passage first.

## P17: Demo library

**Description:** Production holds a demo library for trying AskDocs and for the release check.  
**Requirements:** none (PRD Assumption 4)

**Outputs:**

1. About 50 GitLab Handbook Markdown pages are kept in the app folder and uploaded and indexed in production.

**Tests:** none; the files are content, not code.

**Done when:** in production, every demo library document is "ready".

## P18: Full-text fallback

**Description:** Search keeps working on exact words when the embedding quota runs out.  
**Requirements:** FR-22

**Outputs:**

1. With the embedding quota used up, search returns full-text matches with "Search by meaning is unavailable until 00:00 PT".

**Tests:**

1. A daily-quota error on the question → exact-word passages and the notice.

**Done when:** with the embedding quota forced to fail locally, a search returns exact-word passages and the notice.

## P19: Replacing documents

**Description:** The admin replaces a document, and search keeps using the old version until the new one is ready.  
**Requirements:** FR-13

**Outputs:**

1. The Documents page has a Replace control for admins; the new version becomes current once it is ready.

**Tests:**

1. During indexing → search returns the old version; after "ready" → the new one.
2. The replacement fails → the old version stays current.

**Done when:** in production, a search during a replacement returns the old text, and after "ready" the new text.

## P20: Cited answers

**Description:** A member gets a short streamed answer from the passages, with citations that open the source.  
**Requirements:** FR-12 (from a citation), FR-23, FR-24

**Outputs:**

1. The Ask page streams an answer built only from the passages, with citations that open the cited page or heading.

**Tests:**

1. A supported question → an answer whose citations point to the right documents.
2. A question's log lines → no question, passage, or answer text.

**Done when:** in production, a member clicks an answer's citation, and the PDF opens at the cited page.

## P21: Not in the documents

**Description:** A question the documents don't cover gets "Not in the documents" with the closest passages.  
**Requirements:** FR-25

**Outputs:**

1. The app replies "Not in the documents" when no passage is close enough or the model finds no answer.

**Tests:**

1. No passage is close enough → "Not in the documents", and the model isn't called.

**Done when:** in production, an off-topic question gets "Not in the documents" with the closest passages.

## P22: Groq fallback

**Description:** Answers come from Groq when Gemini fails or runs out of quota.  
**Requirements:** FR-26

**Outputs:**

1. The server falls back to Groq, and shows the passages with the FR-26 notice when neither model is available.

**Tests:**

1. Gemini fails → the answer comes from Groq.
2. Both providers fail → passages with "Answers are unavailable right now".

**Done when:** with Gemini forced to fail locally, an answer arrives from Groq.

## P23: Member daily limit

**Description:** Each member gets 30 answers a day.  
**Requirements:** FR-27

**Outputs:**

1. Past 30 answers in a day, a member gets the passages with "Daily question limit reached; resets at 00:00 PT".

**Tests:**

1. A member's 31st answer of the day → passages with the notice; the count resets at 00:00 PT.

**Done when:** with the limit lowered locally, a member reaches it and sees the notice.

## P24: Usage dashboard

**Description:** The admin sees today's requests per provider and per user, and each provider's remaining quota.  
**Requirements:** FR-29

**Outputs:**

1. An admin-only view shows today's counts per provider and per user, and each provider's remaining daily quota.

**Tests:**

1. The counts match the calls made; a member requests them → refused.

**Done when:** in production, the counts match the questions asked.

## P25: Release check

**Description:** A question set fixes the answer threshold and shows that AskDocs meets its quality, speed, capacity, cost, and privacy targets.  
**Requirements:** NFR-1, NFR-2, NFR-5 to NFR-10

**Outputs:**

1. A question set of 25 questions about the demo library, with expected answers, and a script that runs it against a server.
2. Q19 is answered, and PROJECT.md records every measured NFR.

**Tests:** no new automated tests; the question-set run is manual.

**Done when:** on an awake production server, the question set meets NFR-1, NFR-2, NFR-5, and NFR-6, and the measurements meet NFR-7 to NFR-10.

## P26: Password reset

**Description:** A user who forgot their password gets a code by email and sets a new password.  
**Requirements:** FR-30

**Outputs:**

1. The Sign-in page has a "Forgot password?" link to a page that sends a 6-digit code to the entered email.
2. A reset page takes the code and a new password, then returns to sign-in with "Password changed. Sign in with your new password."

**Tests:**

1. A registered and an unregistered email → the same "A code was sent to <email>" notice.
2. A wrong or expired code → refused with the reason; the password stays unchanged.
3. A valid code and new password → the old password fails and the new one signs in.

**Done when:** in production, a user resets their password with the emailed code and signs in with the new one.
