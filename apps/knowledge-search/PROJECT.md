# Knowledge Search: Project

# 1. Project Overview

**Product Name:** Knowledge Search  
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

None yet.

## 3.2 Requirements

| ID              | Status      | Plan | Notes                          |
| --------------- | ----------- | ---- | ------------------------------ |
| FR-1            | not started | —    | Google sign-in blocked by Q21. |
| FR-2 to FR-14   | not started | —    |                                |
| FR-15           | not started | —    | Blocked by Q20.                |
| FR-16 to FR-19  | not started | —    |                                |
| FR-20           | not started | —    | Blocked by Q20.                |
| FR-21 to FR-24  | not started | —    |                                |
| FR-25           | not started | —    | Blocked by Q19.                |
| FR-26 to FR-29  | not started | —    |                                |
| NFR-1 to NFR-5  | not started | —    |                                |
| NFR-6           | not started | —    | Blocked by Q19.                |
| NFR-7 to NFR-13 | not started | —    |                                |
