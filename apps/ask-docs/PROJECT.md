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
| 001 | [Project setup and deployment](plans/001-project-setup-and-deployment.md) | 1.0 | FR-1, FR-2, FR-3, FR-28, NFR-4, NFR-11, NFR-13 | done; manual checks in 3.3 |

## 3.2 Requirements

| ID | Status | Plan | Notes |
| --- | --- | --- | --- |
| FR-1 | in progress | 001 | Email and password in 001; Google sign-in blocked by Q21. |
| FR-2 to FR-3 | done | 001 | Admin sign-in checked in production; the refusal is covered by server tests and is a manual check in production (3.3). |
| FR-4 to FR-14 | not started | — |  |
| FR-15 | not started | — | Blocked by Q20. |
| FR-16 to FR-19 | not started | — |  |
| FR-20 | not started | — | Blocked by Q20. |
| FR-21 to FR-24 | not started | — |  |
| FR-25 | not started | — | Blocked by Q19. |
| FR-26 to FR-27 | not started | — |  |
| FR-28 | done | 001 | Banner timing after idle not yet watched in production (3.3). |
| FR-29 | not started | — |  |
| NFR-1 to NFR-3 | not started | — |  |
| NFR-4 | done | 001 | Measured wake-up in production after idle: 38 s (one sample, under the 90 s limit). |
| NFR-5 | not started | — |  |
| NFR-6 | not started | — | Blocked by Q19. |
| NFR-7 to NFR-10 | not started | — |  |
| NFR-11 | done | 001 | `GET /me` without a token returns 401 in production. |
| NFR-12 | not started | — |  |
| NFR-13 | done | 001 | `main` requires the `server` and `web` CI checks. |

## 3.3 Manual checks

Checks the operator does by hand. They aren't tracked as plan tasks. Record each result here when it is done.

- **Safari sign-in (plan 001):** sign in at https://ask-docs-sigma.vercel.app in Safari. The session cookie belongs to the `neon.tech` Auth URL, which is third-party, and tracking prevention can block it. If the session is lost, add a Vercel rewrite `/auth/:path*` → `{NEON_AUTH_URL}/:path*`, set `VITE_NEON_AUTH_URL` to `https://ask-docs-sigma.vercel.app/auth`, and add that origin to Neon `main` trusted domains.
- **Refusal path (plan 001, FR-2):** sign up with an email that isn't in `ADMIN_EMAILS` and enter the emailed code. "Ask an admin for access" appears with a sign-out button.
- **Wake-up banner (plan 001, FR-28, NFR-4):** after 15 minutes idle, load the app while signed in. "Starting the server…" appears after 3 s, never covers a focused control, and the page loads within 90 s. Record the time if it differs from 38 s.
- **Keyboard through the code step (plan 001):** sign up with Tab, Shift+Tab, and Enter only. Focus moves to the code input on "Check your email" and stays visible.
- **Screen reader (plan 001):** with Orca or VoiceOver, the page title, the `h1`, field errors, the busy label, and "Starting the server…" are announced.
