# Knowledge Search: Product Requirements Document

<!-- A PRD says why the project exists and what it must do: the
     agreed plan for a release. ARCHITECTURE.md says how it is built;
     PROJECT.md tracks progress, open decisions, and risks; plans/
     holds one implementation plan per increment.

     Conventions:
     - IDs: goals G-n, functional requirements FR-n, non-functional
       requirements NFR-n. Number in order. After version 1.0, never
       renumber or reuse an ID; a removed item keeps its row, reading
       "Removed in <version>: <reason>".
     - Only refer to earlier sections, never later ones. Other docs
       refer to this one by ID.
     - Tables for items with IDs or several fields; numbered lists for
       short items; prose only in the Summary and Problem.
     - Anything undecided reads "Not decided yet" or "not set yet" and
       gets a row in Open Decisions in PROJECT.md.
     - Changing a goal, scope item, requirement, or term bumps the
       version (major: new release; minor: anything else) and adds a
       Revision History row. Wording fixes don't. -->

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

# 4. Glossary

<!-- Terms that have a specific meaning in the project docs. Table:
     Term and Meaning, one plain-language sentence each. Add a term
     when a reader new to the project might not know it. -->

| Term            | Meaning                                                                                       |
| --------------- | --------------------------------------------------------------------------------------------- |
| Library         | All documents the owner has uploaded.                                                         |
| Document        | One uploaded PDF.                                                                             |
| Ingestion       | Turning an upload into searchable passages.                                                   |
| Passage (chunk) | A short piece of a document's text with its page number. The unit that is searched and cited. |
| Embedding       | A vector that represents the meaning of a passage or query, used to find passages by meaning. |
| Citation        | A reference from an answer to a document and page; opens the PDF at that page.                |

# 5. Revision History

<!-- One row per version, oldest first: what changed, the IDs or
     sections it affects, and why. The exact text of each version is
     the git tag `<app>/prd-v<version>`, made after the commit that
     bumps the version. -->

| Version | Date       | Change        | Affects | Reason |
| ------- | ---------- | ------------- | ------- | ------ |
| 1.0     | 2026-12-05 | Initial plan. | All     | —      |
