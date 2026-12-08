# Knowledge Search: Project

<!-- Where the project stands: the plans, the status of each
     requirement, the decisions still open, and the risks. Updated with
     every increment. It refers to PRD.md (G-n, FR-n, NFR-n) and
     ARCHITECTURE.md by ID or section, and never restates them. -->

# 1. Status

## 1.1 Plans

<!-- One row per plan in plans/, including dropped ones. Status:
     draft, active, done, or dropped. PRD: the version the plan
     targets. Numbers are never reused. -->

None yet.

## 1.2 Requirements

<!-- One row per FR and NFR in PRD.md. Status: not started, in
     progress, done, or removed. Notes: measurements, known gaps, and
     links to risks; never the requirement's text. -->

| ID     | Status      | Plan | Notes                                                                               |
| ------ | ----------- | ---- | ----------------------------------------------------------------------------------- |
| FR-1   | in progress | —    | `documents` table and migration `0001` written, not applied; no endpoint or UI yet. |
| FR-2   | not started | —    |                                                                                     |
| FR-3   | not started | —    |                                                                                     |
| FR-4   | not started | —    | Phone browsers may ignore the page (Risks).                                         |
| FR-5   | not started | —    |                                                                                     |
| FR-6   | not started | —    |                                                                                     |
| FR-7   | not started | —    | Phone browsers may ignore the page (Risks).                                         |
| FR-8   | not started | —    |                                                                                     |
| NFR-1  | not started | —    |                                                                                     |
| NFR-2  | not started | —    |                                                                                     |
| NFR-3  | not started | —    |                                                                                     |
| NFR-4  | not started | —    |                                                                                     |
| NFR-5  | not started | —    |                                                                                     |
| NFR-6  | not started | —    |                                                                                     |
| NFR-7  | not started | —    | Blocked by Q1.                                                                      |
| NFR-8  | not started | —    | Blocked by Q2, Q3.                                                                  |
| NFR-9  | not started | —    |                                                                                     |
| NFR-10 | not started | —    |                                                                                     |
| NFR-11 | not started | —    | Budget not set (Q8).                                                                |
| NFR-12 | not started | —    |                                                                                     |
| NFR-13 | not started | —    | Web has lint and type checks; server has none; no CI (Risks).                       |

# 2. Open Decisions

<!-- Choices not made yet. Table: ID (Qn), Decision, Options, Blocks
     (the work or other decision waiting on it), and Answer goes to.
     Decide each before the work it blocks starts. A technical answer
     moves the row to Decisions in ARCHITECTURE.md (same Qn) and
     updates its Tech Stack. A product answer is written into PRD.md
     as a new version, and the row is removed. IDs are never reused;
     the next decision is Q11. -->

| ID  | Decision                                                              | Options                                                                                                              | Blocks                                | Answer goes to                |
| --- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ----------------------------- |
| Q1  | How is the app protected before accounts exist (NFR-7)?               | Gate at the host (e.g. Cloudflare Access); a single password or token in the app; an auth provider with one account. | First deploy                          | ARCHITECTURE.md               |
| Q2  | Embedding model. Must support the library's languages (assumption 2). | OpenAI, Voyage, Cohere, Google.                                                                                      | Ingestion, search                     | ARCHITECTURE.md               |
| Q3  | LLM provider.                                                         | OpenAI, Anthropic, Google.                                                                                           | Question answering                    | ARCHITECTURE.md               |
| Q4  | RAG framework, or none.                                               | Plain code; LlamaIndex; LangChain.                                                                                   | Ingestion, search, question answering | ARCHITECTURE.md               |
| Q5  | Authentication for multiple users.                                    | Hosted auth provider; built into the FastAPI server.                                                                 | Multiple users (later release)        | ARCHITECTURE.md               |
| Q6  | Hosting for the web client and the server.                            | Static host for the web client; container or app host for the server.                                                | First deploy                          | ARCHITECTURE.md               |
| Q7  | How ingestion runs in the background (NFR-3, NFR-6).                  | In-process tasks; a Postgres-backed job queue; a Redis-backed job queue.                                             | Ingestion                             | ARCHITECTURE.md               |
| Q8  | Monthly running budget (NFR-11).                                      | An amount in USD.                                                                                                    | Q2, Q3, Q6                            | PRD.md (Constraint 1, NFR-11) |
| Q9  | Logging and error monitoring.                                         | Host's built-in logs; an error tracker (e.g. Sentry).                                                                | First deploy                          | ARCHITECTURE.md               |
| Q10 | Team size and target date for the MVP.                                | Solo or team; a date.                                                                                                | Dates in plans                        | PRD.md (Constraint 5)         |

# 3. Risks

<!-- What could make the project fail or miss its goals. Table: Risk,
     Impact (what happens if it occurs), and Mitigation (how to make
     it less likely or less harmful). Name the requirement or
     decision a mitigation relies on. Remove a risk once it can no
     longer happen. -->

| Risk                                                                    | Impact                                                              | Mitigation                                                                                                                                      |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Answers state things the cited passages don't support.                  | The user acts on wrong information they trust.                      | Answer only from retrieved passages; reply "not in your documents" when support is weak (FR-8); measure NFR-5 on a fixed set of test questions. |
| Text extraction fails on some PDFs (tables, columns, headers).          | Passages or page numbers are wrong or missing.                      | Test extraction on real sample PDFs early; mark bad documents as failed (FR-2).                                                                 |
| Search misses the right passage.                                        | Search and answers fail even though the document is in the library. | Keep a set of test queries with known answers; tune chunking and ranking against it.                                                            |
| Model API costs grow with library size or usage.                        | Running cost exceeds the budget (NFR-11).                           | Embed each document once; track cost per request; choose models with the budget in mind (Q8).                                                   |
| A model provider changes prices or retires a model.                     | Forced switch and re-embedding of the library.                      | Keep providers replaceable (NFR-12); store which model produced each embedding.                                                                 |
| Documents or keys are exposed (public URL, open bucket, leaked key).    | Private documents leak.                                             | Access protection before the first deploy (Q1); private file storage; keys only on the server (NFR-9).                                          |
| Managed service limits or cold starts.                                  | Slow first requests; NFR-1 or NFR-2 missed.                         | Check plan limits before choosing a plan; measure response times after deploy.                                                                  |
| Phone browsers ignore `#page=N` or download the PDF instead of opening. | FR-4 and FR-7 fail on phones (NFR-10).                              | Test on a real phone early; show the page number next to every link; raise a PRD change if it fails.                                            |
| No CI in the repo.                                                      | NFR-13 is a convention only.                                        | Run checks before every commit; CI lives outside the project folder and needs the owner's go-ahead.                                             |
