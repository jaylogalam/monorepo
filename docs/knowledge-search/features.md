# Features

## 1. Document upload

**STATUS:** Not Started

**DEPENDENCIES:** None

Add PDFs to the library.

- Pick files with a file picker or drag and drop them; several files can be added at once.
- Files are checked in the browser before upload: only PDFs are accepted, and files over 20 MB are rejected with an error message. The backend checks the same limit.
- Each file shows its upload progress. Files are stored in Cloudflare R2.
- Each document shows its upload status: `uploading` → `uploaded` / `failed`.
- A failed upload shows the reason and can be retried. A failed upload is shown only in the browser's upload list; nothing is saved to the library. Retry re-sends the file the browser still holds. After a page reload, the file has to be picked again.
- If the file is stored in R2 but saving its information to PostgreSQL fails, the backend deletes the file from R2, so no orphan file is left behind.

```mermaid
sequenceDiagram
  actor U as User
  participant FE as Frontend
  participant BE as Backend (FastAPI)
  participant R2 as Cloudflare R2
  participant PG as PostgreSQL

  U->>FE: Pick files or drag and drop
  FE->>FE: Check each file: PDF and 20 MB or less
  alt Check fails
    FE-->>U: Show error message (file is not uploaded)
  else Check passes
    FE-->>U: Status: uploading, show progress
    FE->>BE: Upload file
    BE->>BE: Check again: PDF and 20 MB or less
    alt Check fails
      BE-->>FE: Error with reason
    else Check passes
      BE->>R2: Store file
      R2-->>BE: OK
      BE->>PG: Save document info (name, size, upload date, file key)
      PG-->>BE: OK
      opt Saving to PostgreSQL fails
        BE->>R2: Delete the stored file
      end
      BE-->>FE: Document saved
    end
    alt Error from backend, R2, PostgreSQL, or network
      FE-->>U: Status: failed, show reason, offer retry
    else Success
      FE-->>U: Status: uploaded
    end
  end
```

Each file follows this flow on its own, so when several files are added at once, one failing does not stop the others.

## 2. Document library

**STATUS:** Not Started

**DEPENDENCIES:** [Document upload](#1-document-upload)

See and manage the documents you uploaded.

- A list of documents showing name, size, upload date, and status.
- Sort the list by name or upload date. Default sort order, sort direction, and pagination are not decided yet.
- Open a document to view the PDF in a new browser tab. The app has no built-in PDF viewer.
- Delete a document after confirming. The document's information is deleted from PostgreSQL first, then its file from R2. If removing the file from R2 fails, the document is already gone from the library and the leftover file is cleaned up later.
- A message is shown when the library is empty, with a prompt to upload.

```mermaid
sequenceDiagram
  actor U as User
  participant FE as Frontend
  participant BE as Backend (FastAPI)
  participant R2 as Cloudflare R2
  participant PG as PostgreSQL

  Note over U,PG: View and sort the list
  U->>FE: Open the library or change the sort
  FE->>BE: List documents (sort by name or upload date)
  BE->>PG: Get document info in that order
  PG-->>BE: Documents
  BE-->>FE: Documents
  alt No documents
    FE-->>U: Empty message with a prompt to upload
  else Has documents
    FE-->>U: List with name, size, upload date, and status
  end

  Note over U,PG: Open a document
  U->>FE: Open a document
  FE->>BE: Request the file in a new browser tab
  BE->>PG: Look up the file key
  PG-->>BE: File key
  BE->>R2: Get the file
  R2-->>BE: PDF
  BE-->>U: PDF shown in the new tab

  Note over U,PG: Delete a document
  U->>FE: Delete a document
  FE-->>U: Ask to confirm
  U->>FE: Confirm
  FE->>BE: Delete document
  BE->>PG: Delete the document info
  BE->>R2: Delete the file
  alt Error
    BE-->>FE: Error with reason
    FE-->>U: Show reason, document stays in the list
  else Success
    BE-->>FE: Deleted
    FE-->>U: Remove the document from the list
  end
```

## 3. Ingestion

**STATUS:** Not Started

**DEPENDENCIES:** [Document upload](#1-document-upload)

Extract text from uploaded PDFs, split it into chunks, and create embeddings. Until this exists, uploaded PDFs are stored but not processed.

- Starts automatically after a document finishes uploading.
- Reads the PDF from R2 and extracts its text, keeping page numbers so later answers can cite pages.
- Splits the text into chunks. Chunk size and overlap are not decided yet.
- Creates an embedding for each chunk and stores the chunks and embeddings in PostgreSQL + pgvector.
- Adds processing statuses after upload: `uploaded` → `processing` → `ready` / `failed`.
- A failed ingestion shows the reason and can be retried without uploading the file again. Retry is rejected while the document is `processing`.
- Scanned PDFs with no text layer would need OCR. Whether to support them is not decided yet.
- Deleting a document also deletes its chunks and embeddings. If the document is `processing`, the run is discarded.
- How ingestion runs in the background (queue, worker), how a run that is interrupted by a restart recovers, and how to re-embed after an embedding model change are not decided yet.

```mermaid
sequenceDiagram
  actor U as User
  participant FE as Frontend
  participant BE as Backend (FastAPI)
  participant R2 as Cloudflare R2
  participant EMB as Embedding model
  participant PG as PostgreSQL + pgvector

  Note over BE: Starts in the background after a file is uploaded
  BE->>PG: Set status to processing
  BE->>R2: Get the PDF
  R2-->>BE: PDF
  BE->>BE: Extract text with page numbers
  BE->>BE: Split the text into chunks
  BE->>EMB: Create an embedding for each chunk
  EMB-->>BE: Embeddings
  BE->>PG: Store chunks and embeddings, set status to ready
  opt Any step fails
    BE->>PG: Set status to failed with the reason
  end

  FE->>BE: Get document statuses
  BE->>PG: Get statuses
  PG-->>BE: Statuses
  BE-->>FE: Statuses
  FE-->>U: Show processing, ready, or failed with the reason

  opt Retry a failed document
    U->>FE: Retry
    FE->>BE: Restart ingestion
    Note over BE,PG: Runs the same steps again, using the file already in R2
  end
```

## 4. Semantic search

**STATUS:** Not Started

**DEPENDENCIES:** [Ingestion](#3-ingestion)

Search documents by meaning. Depends on the embedding model, which is not chosen yet.

- A search box that takes a question or phrase in plain language.
- Results are matching passages, ranked from most to least relevant.
- Each result shows the document name, page number, and the passage text, with the matching part visible.
- Clicking a result opens the PDF in a new browser tab, at the result's page.
- The number of results and the minimum relevance for a match are not decided yet.
- Only documents with status `ready` are searched.
- A message is shown when nothing matches.

```mermaid
sequenceDiagram
  actor U as User
  participant FE as Frontend
  participant BE as Backend (FastAPI)
  participant EMB as Embedding model
  participant PG as PostgreSQL + pgvector
  participant R2 as Cloudflare R2

  U->>FE: Type a question or phrase
  FE->>BE: Search
  BE->>EMB: Create an embedding for the search text
  EMB-->>BE: Embedding
  BE->>PG: Find the closest chunks in ready documents
  PG-->>BE: Passages ranked by relevance
  BE-->>FE: Results with document name, page, and passage
  alt No matches
    FE-->>U: No results message
  else Matches
    FE-->>U: Ranked results with the matching part visible
  end

  opt Open a result
    U->>FE: Click a result
    FE->>BE: Request the file in a new browser tab
    BE->>R2: Get the file
    R2-->>BE: PDF
    BE-->>U: PDF shown in the new tab
  end
```

## 5. File types other than PDF

**STATUS:** Not Started

**DEPENDENCIES:** [Ingestion](#3-ingestion)

Support DOCX, Markdown, plain text, HTML, and URLs.

- Each new type gets its own text extraction; the rest of ingestion, search, and question answering stays the same.
- URLs: enter a web address and the app fetches the page and stores its content as a document.
- Upload checks and the size limit extend to the new types. The limit for each type is not decided yet.
- Citations point to a section or heading for formats without page numbers.
- Opening a document in a new tab works for every type. For URLs it opens the original web address; the stored copy is used for ingestion.
- The backend fetches only public `http`/`https` addresses. Private and internal addresses are rejected.

```mermaid
sequenceDiagram
  actor U as User
  participant FE as Frontend
  participant BE as Backend (FastAPI)
  participant WEB as Website
  participant R2 as Cloudflare R2
  participant PG as PostgreSQL

  alt Upload a file (DOCX, Markdown, plain text, HTML)
    U->>FE: Pick files or drag and drop
    FE->>FE: Check file type and the size limit for that type
    FE->>BE: Upload file
    BE->>BE: Check type and size again
    BE->>R2: Store file
    BE->>PG: Save document info with its file type
  else Add a URL
    U->>FE: Enter a web address
    FE->>BE: Add URL
    BE->>WEB: Fetch the page
    WEB-->>BE: Page content
    BE->>R2: Store the page content
    BE->>PG: Save document info with the original URL
  end
  BE-->>FE: Document saved
  FE-->>U: Status: uploaded
  Note over BE,PG: Ingestion runs with the text extractor for that file type
  Note over U,PG: Errors are handled the same way as in Document upload
```

## 6. Filters

**STATUS:** Not Started

**DEPENDENCIES:** [Document library](#2-document-library). Filtering search results also needs [Semantic search](#4-semantic-search), and limiting questions to a collection needs [Question answering](#8-question-answering-with-citations-rag).

Filter documents by file type, date, tags, and collections.

- Filter the document library and search results by:
  - File type (once [other file types](#5-file-types-other-than-pdf) exist).
  - Upload date range.
  - Tags: free-form labels you add to documents.
  - Collections: named groups of documents.
- Several filters can be combined.
- Add and remove tags, and create, rename, and delete collections. A document can be in more than one collection.
- Search and question answering can be limited to a collection.

```mermaid
sequenceDiagram
  actor U as User
  participant FE as Frontend
  participant BE as Backend (FastAPI)
  participant PG as PostgreSQL

  Note over U,PG: Manage tags and collections
  U->>FE: Add or remove a tag, or create, rename, or delete a collection
  FE->>BE: Save the change
  BE->>PG: Update tags or collections
  PG-->>BE: OK
  BE-->>FE: Saved
  FE-->>U: Show the updated tags or collections

  Note over U,PG: Filter the library or search
  U->>FE: Choose filters (file type, date range, tags, collections)
  FE->>BE: List or search with the filters
  BE->>PG: Get only documents that match every filter
  PG-->>BE: Matching documents or passages
  BE-->>FE: Results
  FE-->>U: Filtered library or search results
  Note over BE,PG: For search and questions, the similarity search runs only on the matching documents
```

## 7. Authentication and per-user libraries

**STATUS:** Not Started

**DEPENDENCIES:** [Document library](#2-document-library)

Accounts and login, with a separate library for each user. Until this exists, the app has no accounts and does not use `@workspace/auth`.

- Sign up, log in, and log out using `@workspace/auth`.
- Each user sees only their own documents, conversations, tags, and collections. Tags, collections, and conversations are scoped per user once [Filters](#6-filters) and [Multi-turn chat](#10-multi-turn-chat) exist.
- The backend checks every request belongs to the logged-in user, including file access in R2.
- Deleting an account deletes all of that user's documents and data.
- Moving the existing single-user library to the first account is not decided yet.

```mermaid
sequenceDiagram
  actor U as User
  participant FE as Frontend
  participant BE as Backend (FastAPI)
  participant PG as PostgreSQL
  participant R2 as Cloudflare R2

  Note over U,R2: Sign up or log in
  U->>FE: Enter email and password
  FE->>BE: Sign up or log in
  BE->>PG: Create the user, or check the password hash
  PG-->>BE: User
  alt Email already used, or wrong email or password
    BE-->>FE: Error
    FE-->>U: Show error
  else OK
    BE-->>FE: Session (type not decided)
    FE-->>U: Show the user's library
  end

  Note over U,R2: Every request
  FE->>BE: Request with the session
  BE->>BE: Check the session and find the user
  BE->>PG: Read or change only that user's data
  BE->>R2: Read or change only that user's files
  BE-->>FE: Result

  Note over U,R2: Log out or delete the account
  alt Log out
    U->>FE: Log out
    FE->>BE: End the session
  else Delete account
    U->>FE: Delete account
    FE->>BE: Delete account
    BE->>R2: Delete all of the user's files
    BE->>PG: Delete the user and all their data
  end
```

## 8. Question answering with citations (RAG)

**STATUS:** Not Started

**DEPENDENCIES:** [Ingestion](#3-ingestion), [Semantic search](#4-semantic-search)

Ask a question and get an answer that cites the source documents. The LLM provider and RAG framework are not chosen yet.

- Ask a question in plain language and get a written answer built from your documents.
- The answer cites its sources: document name and page for each claim.
- Clicking a citation opens the source PDF in a new browser tab.
- The answer appears as it is generated (streamed), not all at once at the end.
- If the documents don't contain the answer, the app says so instead of guessing.
- Uses the same retrieval as semantic search.
- If the embedding model, search, or LLM fails, the app shows an error and the question can be asked again. If the failure happens while the answer is streaming, the partial answer is marked as incomplete.

```mermaid
sequenceDiagram
  actor U as User
  participant FE as Frontend
  participant BE as Backend (FastAPI)
  participant EMB as Embedding model
  participant PG as PostgreSQL + pgvector
  participant LLM as LLM provider
  participant R2 as Cloudflare R2

  U->>FE: Ask a question
  FE->>BE: Ask
  BE->>EMB: Create an embedding for the question
  EMB-->>BE: Embedding
  BE->>PG: Find the closest chunks in ready documents
  PG-->>BE: Relevant passages with document name and page
  alt No relevant passages
    BE-->>FE: No answer found
    FE-->>U: The documents don't contain the answer
  else Passages found
    BE->>LLM: Question and passages, answer only from these and cite them
    loop While the answer is generated
      LLM-->>BE: Next part of the answer
      BE-->>FE: Next part of the answer
      FE-->>U: Show the answer as it arrives
    end
    BE-->>FE: Citations (document name and page)
    FE-->>U: Answer with citations
  end

  opt Embedding, search, or LLM fails
    BE-->>FE: Error with reason
    FE-->>U: Show error, offer to ask again
  end

  opt Open a citation
    U->>FE: Click a citation
    FE->>BE: Request the file in a new browser tab
    BE->>R2: Get the file
    R2-->>BE: PDF
    BE-->>U: PDF shown in the new tab
  end
```

## 9. Sharing and team libraries

**STATUS:** Not Started

**DEPENDENCIES:** [Authentication and per-user libraries](#7-authentication-and-per-user-libraries), [Filters](#6-filters)

Share documents and libraries with other users.

- Share a single document or a whole collection with other users.
- Two access levels: view (read, search, and ask questions) and edit (also upload, tag, and delete).
- Team libraries: a shared library that every member of a team can use.
- The owner can remove access at any time.
- Search and question answering include shared documents the user has access to.
- When access is removed, those documents disappear from the user's library and results. Citations to them in saved conversations are shown as unavailable.

```mermaid
sequenceDiagram
  actor O as Owner
  participant FE as Frontend
  participant BE as Backend (FastAPI)
  participant PG as PostgreSQL
  actor M as Other user

  Note over O,M: Share
  O->>FE: Share a document or collection with a user, as view or edit
  FE->>BE: Share
  BE->>PG: Check the owner and find the other user by email
  alt User not found
    BE-->>FE: Error
    FE-->>O: Show error
  else Found
    BE->>PG: Save the share with its access level
    BE-->>FE: Shared
    FE-->>O: Show who has access
  end

  Note over O,M: Team library
  O->>FE: Create a team library and add members
  FE->>BE: Create team and add members
  BE->>PG: Save the team and its members

  Note over O,M: Use shared documents
  M->>FE: Open the library, search, or ask
  FE->>BE: Request
  BE->>PG: Include shared and team documents the user can access
  BE->>BE: Allow changes only with edit access
  BE-->>FE: Results
  FE-->>M: Own and shared documents

  Note over O,M: Remove access
  O->>FE: Remove a user's access
  FE->>BE: Remove access
  BE->>PG: Delete the share
```

## 10. Multi-turn chat

**STATUS:** Not Started

**DEPENDENCIES:** [Question answering with citations (RAG)](#8-question-answering-with-citations-rag)

Continue a conversation with follow-up questions.

- Follow-up questions use the earlier questions and answers in the same conversation, so "what about the second one?" works.
- Each answer cites its sources, the same as [Question answering](#8-question-answering-with-citations-rag).
- Start a new conversation at any time.
- Citations to documents that were later deleted are shown as unavailable in saved conversations.
- Past conversations are saved and can be reopened, renamed, and deleted.

```mermaid
sequenceDiagram
  actor U as User
  participant FE as Frontend
  participant BE as Backend (FastAPI)
  participant PG as PostgreSQL + pgvector
  participant LLM as LLM provider

  Note over U,LLM: Ask a follow-up
  U->>FE: Ask a follow-up question
  FE->>BE: Ask in this conversation
  BE->>PG: Get earlier questions and answers
  PG-->>BE: Conversation history
  BE->>LLM: Rewrite the follow-up as a standalone question
  LLM-->>BE: Standalone question
  Note over BE,LLM: Same steps as Question answering: find passages, then stream the answer with citations
  BE-->>FE: Answer with citations (streamed)
  FE-->>U: Answer with citations
  BE->>PG: Save the question and answer

  Note over U,LLM: Manage conversations
  U->>FE: Start new, reopen, rename, or delete a conversation
  FE->>BE: Request
  BE->>PG: Create, read, rename, or delete the conversation
  BE-->>FE: Result
  FE-->>U: Updated conversation list
```
