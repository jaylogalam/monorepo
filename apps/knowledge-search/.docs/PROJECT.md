# Knowledge Search: Product Requirements Document

<!-- A PRD says why the project exists, what it must do, and what it
     is built with. It is the basis for implementation plans and
     phases. Keep every section short; detail goes in later docs.

     Conventions:
     - IDs: goals G-n, functional requirements FR-n, non-functional
       requirements NFR-n, open decisions Qn. Number in order, no gaps.
     - Only refer to earlier sections, never later ones.
     - Tables for items with IDs or several fields; numbered lists for
       short items; prose only in the Summary and Problem.
     - Anything undecided reads "Not decided yet" or "not set yet" and
       gets a row in Open Decisions. -->

# 1. Project Overview

<!-- Why the project exists and what it must achieve. Start with the
     header fields: product name, document version, the release this
     document covers (e.g. MVP), and the date. -->

**Product Name:** Knowledge Search  
**Version:** 1.0  
**Release:** MVP  
**Date:** December 5, 2026

## 1.1 Summary

<!-- One short paragraph: what the product is, who it is for, and the
     main value it delivers. A reader should understand the project
     from this alone. -->

Knowledge Search is a web app for a personal document library. The user uploads files, finds passages by meaning (not only exact keywords), and asks questions in plain language. Every answer cites the document and page, so the user can check it in the original.

## 1.2 Problem

<!-- Who has the problem, how they cope today, and what it costs
     them. One opening line, a few bullets on why current tools fail,
     and one closing line on the result. Describe the problem, not
     the solution. -->

PDFs (papers, contracts, manuals, statements, notes) pile up in folders. The only tools are filename search or opening files one by one.

- Filename and keyword search miss content. The user remembers _what_ a document said, not its name or exact words.
- Reading ten documents to answer one question is slow.
- General chat assistants don't know the user's documents, and their guesses can't be checked.

As a result, the user re-reads, re-searches, or acts on half-remembered information.

## 1.3 Scenarios

<!-- Numbered short stories: the situation, what the user does, and
     what they get. Cover the main uses of this release only, and
     include at least one case where the app can't help. -->

1. The user recalls a paper about X but not its title. They type a phrase and get ranked passages. One click opens the PDF at the right page.
2. The user asks, "What notice period does my contract require?" and gets a one-sentence answer that cites the clause's page.
3. The user has three reports on Y. They ask one question and get an answer that draws on all three, citing each.
4. The topic is not in the library. The app answers "not in your documents" instead of inventing an answer.

## 1.4 Goals

<!-- Table: ID (G-n) and goal. One outcome per goal, from the user's
     point of view. Numbers and targets belong in the requirements;
     Goal Coverage links each goal to them. -->

| ID  | Goal                                                                                   |
| --- | -------------------------------------------------------------------------------------- |
| G-1 | Find the right passage from a natural-language query, faster than opening files.       |
| G-2 | Answer from the user's own documents, with citations that can be checked in one click. |
| G-3 | Never present an unsupported answer as fact; say "not in your documents" instead.      |
| G-4 | Keep the library private to its owner and cheap to run for one user.                   |

## 1.5 Non-goals

<!-- Things the project will never build, even though someone might
     expect them, after the line "Never planned:". Bullets; add a
     short reason or alternative where it helps. Work that is only
     postponed goes in Out of Scope. -->

Never planned:

- A built-in PDF viewer or editor. Documents open in a new tab.
- Real-time collaboration or comments.
- Web crawling, or sync from cloud drives, email, or chat.
- Training or fine-tuning models on user data.
- Multi-tenant scale: running as a hosted service for many separate customers.

# 2. Project Scope

<!-- The boundary of this release: what is in, what is postponed,
     the fixed conditions, and what is assumed true. -->

## 2.1 In Scope

<!-- Numbered list of what this release covers: users, content types
     and limits, scale, and platforms. Features themselves are listed
     as functional requirements. -->

1. One user and no accounts; all documents belong to them.
2. PDFs with a text layer, up to 20 MB each.
3. No fixed limit on the number of documents. Speed targets must hold for a library of at least 1,000.
4. A web app for desktop and phone browsers.

## 2.2 Out of Scope

<!-- Numbered list of things postponed to a later release, after the
     line "Deferred to a later release:". Include features cut from
     this release. Things that will never be built go in Non-goals. -->

Deferred to a later release:

1. Multiple users, accounts, sharing documents or collections, and team libraries. The design must not block them.
2. DOCX, Markdown, plain text, HTML, and URLs.
3. Scanned PDFs (OCR).
4. Native mobile or desktop apps. The web app must work in a phone browser until then.
5. Filters and collections: filtering the library and search results by upload date or tags, grouping documents into collections, and limiting a search or question to one collection.
6. Follow-up questions in a conversation that keeps earlier context.

## 2.3 Constraints

<!-- Numbered list of fixed conditions the project must work within,
     each written as "Topic: condition" (cost, models, infrastructure,
     stack, people and time). Write "not set yet" for unknowns. -->

1. Cost: cheap to run for one user. The monthly budget is not set yet.
2. Models: embedding and answer generation use hosted third-party APIs. No self-hosted models or GPUs.
3. Infrastructure: managed services only for the database (Neon) and file storage (R2).
4. Stack: a React web client and a FastAPI server.
5. People and time: team size and target date are not set yet.

## 2.4 Assumptions

<!-- Numbered list of things believed true but not verified. Each one
     ends with "If wrong:" and what changes in the plan. -->

1. The library is mostly text-based PDFs. If wrong: OCR (Out of Scope 3) moves into the MVP.
2. The documents are in languages the chosen embedding model supports. If wrong: the embedding model must be multilingual, or those documents search poorly.
3. The owner accepts that document text goes to third-party model APIs. If wrong: Constraint 2 no longer holds; models must be self-hosted, which raises cost and changes the model choices.
4. 1,000 documents covers the owner's library at launch. If wrong: the scalability target is raised and search speed is re-checked at the new size.

# 3. Project Requirements

<!-- What the system must do (functional) and how well (non-
     functional), for this release only. Each requirement has an ID,
     can be observed or measured, and can be tested. Describe
     behavior, not implementation. -->

## 3.1 Functional Requirements

<!-- One table: ID (FR-n), Section (feature area, e.g. Documents,
     Search), and Requirement. One behavior per row, written as what
     the user can do or what the app does. Keep rows of the same
     section together. -->

| ID   | Section   | Requirement                                                                                                                    |
| ---- | --------- | ------------------------------------------------------------------------------------------------------------------------------ |
| FR-1 | Documents | The user can upload one or more PDFs. Files that are not PDFs, have no text layer, or exceed 20 MB are rejected with a reason. |
| FR-2 | Documents | Each document shows its status: processing, ready, or failed (with the reason).                                                |
| FR-3 | Documents | The user can list, rename, and delete documents. Deleting removes the file and everything derived from it.                     |
| FR-4 | Documents | The user can open any document in a new tab at a given page.                                                                   |
| FR-5 | Search    | The user can search with a natural-language query and get ranked passages, each with document name, page, and snippet.         |
| FR-6 | Answers   | The user can ask a question in plain language and get an answer drawn only from their documents.                               |
| FR-7 | Answers   | Every answer cites the document and page it relies on. Each citation opens the PDF at that page.                               |
| FR-8 | Answers   | When no document supports an answer, the app replies "not in your documents".                                                  |

## 3.2 Non-functional Requirements

<!-- One table: ID (NFR-n), Section (quality area, e.g. Performance,
     Privacy, Cost), and Requirement. Give a measurable target where
     possible; mark guesses "(estimate)" and unknowns "to be set". -->

| ID     | Section         | Requirement                                                                                                                   |
| ------ | --------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| NFR-1  | Performance     | Search results appear within 2 s.                                                                                             |
| NFR-2  | Performance     | An answer starts appearing within 5 s.                                                                                        |
| NFR-3  | Performance     | A 20 MB PDF is searchable within 2 min of upload.                                                                             |
| NFR-4  | Scalability     | NFR-1 and NFR-2 hold for a library of at least 1,000 documents.                                                               |
| NFR-5  | Accuracy        | At least 95% of citations point to a passage that supports their claim, measured on a fixed set of test questions (estimate). |
| NFR-6  | Reliability     | A failed ingestion keeps the uploaded file and can be retried. Half-processed documents never appear in results.              |
| NFR-7  | Privacy         | Only the owner can reach the library, files, and answers, even before accounts exist.                                         |
| NFR-8  | Privacy         | Document text goes only to the chosen model providers, under terms that exclude training on it.                               |
| NFR-9  | Security        | Provider keys and storage credentials stay on the server.                                                                     |
| NFR-10 | Usability       | Every feature works in desktop and phone browsers (360 px wide and up).                                                       |
| NFR-11 | Cost            | Running cost for one user stays within a monthly budget (amount to be set).                                                   |
| NFR-12 | Maintainability | The embedding model and LLM can be replaced without changing the rest of the system; re-embedding the library is acceptable.  |
| NFR-13 | Maintainability | Lint, type checks, and tests pass before every merge. Database changes go through migrations.                                 |

## 3.3 Goal Coverage

<!-- Links each goal to the requirements that prove it. One intro
     line, then a table: Goal (ID and short name), Met when (plain
     words, no numbers, so targets live only in the requirements), and
     Requirements (IDs). Every goal needs at least one requirement. -->

Each goal from 1.4 is met when its requirements pass.

| Goal                                 | Met when                                                                                                                     | Requirements         |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| G-1: Find the right passage          | A plain-language query returns ranked passages with document and page, within the search speed target.                       | FR-5, NFR-1          |
| G-2: Answer with checkable citations | Answers use only the user's documents, and every answer cites a document and page that opens in one click.                   | FR-6, FR-7           |
| G-3: No unsupported answers          | Citations meet the accuracy target, and questions the library can't answer get "not in your documents".                      | FR-8, NFR-5          |
| G-4: Private and cheap               | Only the owner can reach the library, document text goes only to the chosen providers, and running cost stays within budget. | NFR-7, NFR-8, NFR-11 |

# 4. System Architecture

<!-- How the system is built: the tools, the parts and how they
     connect, and the order of steps in the core flows. -->

## 4.1 Tech Stack

<!-- Table: layer, choice, and version. Add a reason only for a
     non-obvious choice. Write "Not decided yet" for open choices. -->

| Layer           | Choice                                                             | Version                                    |
| --------------- | ------------------------------------------------------------------ | ------------------------------------------ |
| Frontend        | React, TypeScript, Vite, Tailwind, Shadcn, Base UI `@workspace/ui` | React 19, TypeScript 7, Vite 8, Tailwind 4 |
| Backend         | FastAPI (Python 3.13+), uv                                         | FastAPI 0.165+, Python 3.13+               |
| Database access | SQLAlchemy, Alembic, psycopg                                       | SQLAlchemy 2.1+, Alembic 1.20+, psycopg 3  |
| Database        | PostgreSQL (Neon) + pgvector                                       | Not pinned                                 |
| File Storage    | Cloudflare R2                                                      | S3-compatible API                          |
| Embedding Model | Not decided yet                                                    |                                            |
| LLM Provider    | Not decided yet                                                    |                                            |
| RAG Framework   | Not decided yet                                                    |                                            |
| Authentication  | Not decided yet                                                    |                                            |
| Background Jobs | Not decided yet                                                    |                                            |
| Hosting         | Not decided yet                                                    |                                            |
| Monitoring      | Not decided yet                                                    |                                            |
| Checks          | oxlint, TypeScript (web); Ruff, mypy, pytest (server)              |                                            |

## 4.2 System Overview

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

## 4.3 Main Flows

<!-- One subsection per core flow, each with a Mermaid flowchart
     (failure branches included) and one line naming the requirements
     it covers. Order of steps only; detail goes in later design
     docs. -->

### Ingestion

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

### Search and answers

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

# 5. Open Decisions

<!-- Choices not made yet. Table: ID (Qn), Decision, Options, and
     Blocks (the work, milestone, or other decision waiting on it).
     Decide each before the work it blocks starts, then write the
     answer into the section it belongs to and remove the row. -->

| ID  | Decision                                                              | Options                                                                                                              | Blocks                                |
| --- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Q1  | How is the app protected before accounts exist (NFR-7)?               | Gate at the host (e.g. Cloudflare Access); a single password or token in the app; an auth provider with one account. | First deploy                          |
| Q2  | Embedding model. Must support the library's languages (assumption 2). | OpenAI, Voyage, Cohere, Google.                                                                                      | Ingestion, search                     |
| Q3  | LLM provider.                                                         | OpenAI, Anthropic, Google.                                                                                           | Question answering                    |
| Q4  | RAG framework, or none.                                               | Plain code; LlamaIndex; LangChain.                                                                                   | Ingestion, search, question answering |
| Q5  | Authentication for multiple users.                                    | Hosted auth provider; built into the FastAPI server.                                                                 | Multiple users (later release)        |
| Q6  | Hosting for the web client and the server.                            | Static host for the web client; container or app host for the server.                                                | First deploy                          |
| Q7  | How ingestion runs in the background (NFR-3, NFR-6).                  | In-process tasks; a Postgres-backed job queue; a Redis-backed job queue.                                             | Ingestion                             |
| Q8  | Monthly running budget (NFR-11).                                      | An amount in USD.                                                                                                    | Q2, Q3, Q6                            |
| Q9  | Logging and error monitoring.                                         | Host's built-in logs; an error tracker (e.g. Sentry).                                                                | First deploy                          |
| Q10 | Team size and target date for the MVP.                                | Solo or team; a date.                                                                                                | Phase planning                        |

# 6. Risks

<!-- What could make the project fail or miss its goals. Table: Risk,
     Impact (what happens if it occurs), and Mitigation (how to make
     it less likely or less harmful). Name the requirement or
     decision a mitigation relies on. -->

| Risk                                                                 | Impact                                                              | Mitigation                                                                                                                                      |
| -------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Answers state things the cited passages don't support.               | The user acts on wrong information they trust.                      | Answer only from retrieved passages; reply "not in your documents" when support is weak (FR-8); measure NFR-5 on a fixed set of test questions. |
| Text extraction fails on some PDFs (tables, columns, headers).       | Passages or page numbers are wrong or missing.                      | Test extraction on real sample PDFs early; mark bad documents as failed (FR-2).                                                                 |
| Search misses the right passage.                                     | Search and answers fail even though the document is in the library. | Keep a set of test queries with known answers; tune chunking and ranking against it.                                                            |
| Model API costs grow with library size or usage.                     | Running cost exceeds the budget (NFR-11).                           | Embed each document once; track cost per request; choose models with the budget in mind (Q8).                                                   |
| A model provider changes prices or retires a model.                  | Forced switch and re-embedding of the library.                      | Keep providers replaceable (NFR-12); store which model produced each embedding.                                                                 |
| Documents or keys are exposed (public URL, open bucket, leaked key). | Private documents leak.                                             | Access protection before the first deploy (Q1); private file storage; keys only on the server (NFR-9).                                          |
| Managed service limits or cold starts.                               | Slow first requests; NFR-1 or NFR-2 missed.                         | Check plan limits before choosing a plan; measure response times after deploy.                                                                  |

# 7. Glossary

<!-- Terms that have a specific meaning in this document. Table: Term
     and Meaning, one plain-language sentence each. Add a term when
     a reader new to the project might not know it. -->

| Term            | Meaning                                                                                       |
| --------------- | --------------------------------------------------------------------------------------------- |
| Library         | All documents the owner has uploaded.                                                         |
| Document        | One uploaded PDF.                                                                             |
| Ingestion       | Turning an upload into searchable passages.                                                   |
| Passage (chunk) | A short piece of a document's text with its page number. The unit that is searched and cited. |
| Embedding       | A vector that represents the meaning of a passage or query, used to find passages by meaning. |
| Citation        | A reference from an answer to a document and page; opens the PDF at that page.                |
