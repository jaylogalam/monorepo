# AskDocs: Project

# 1. Project Overview

**Product Name:** AskDocs  
**Version:** 1.0  
**Release:** MVP  
**Date:** December 9, 2026

# 2. Open Decisions

| ID | Decision | Options | Blocks | Answer goes to |
| --- | --- | --- | --- | --- |
| Q19 | Similarity threshold for "Not in the documents" | Cosine 0.5; 0.6; 0.7; value tuned with the question set | FR-25, NFR-6 | ARCHITECTURE.md Design Rules 6.8 |
| Q20 | Embedding model and vector size | `gemini-embedding-001` at 768; `gemini-embedding-2` at 768; either at 1,536 | FR-15, FR-20, the first migration with vectors | ARCHITECTURE.md Tech Stack |
| Q21 | Google sign-in credentials | Neon Auth's shared credentials; the operator's own Google OAuth client | FR-1 | ARCHITECTURE.md Security |

# 3. Status

## 3.1 Plans

| # | Plan | PRD | Requirements | Status |
| --- | --- | --- | --- | --- |
| 001 | [Project setup and deployment](plans/001-project-setup-and-deployment.md) | 1.0 | FR-1, FR-2, FR-3, FR-28, NFR-4, NFR-11, NFR-13 | implemented; production and Ask-page accessibility checks pending |

## 3.2 Requirements

| ID | Status | Plan | Notes |
| --- | --- | --- | --- |
| FR-1 | in progress | 001 | Email and password in 001; Google sign-in blocked by Q21. |
| FR-2 to FR-3 | in progress | 001 |  |
| FR-4 to FR-14 | not started | — |  |
| FR-15 | not started | — | Blocked by Q20. |
| FR-16 to FR-19 | not started | — |  |
| FR-20 | not started | — | Blocked by Q20. |
| FR-21 to FR-24 | not started | — |  |
| FR-25 | not started | — | Blocked by Q19. |
| FR-26 to FR-27 | not started | — |  |
| FR-28 | in progress | 001 |  |
| FR-29 | not started | — |  |
| NFR-1 to NFR-3 | not started | — |  |
| NFR-4 | in progress | 001 | Wake-up time not yet measured in production. |
| NFR-5 | not started | — |  |
| NFR-6 | not started | — | Blocked by Q19. |
| NFR-7 to NFR-10 | not started | — |  |
| NFR-11 | in progress | 001 |  |
| NFR-12 | not started | — |  |
| NFR-13 | in progress | 001 |  |
