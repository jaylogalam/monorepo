# AskDocs: Project

# 1. Project Overview

**Product Name:** AskDocs  
**Version:** 1.0  
**Release:** MVP  
**Date:** December 9, 2026

# 2. Open Decisions

| ID | Decision | Options | Blocks | Answer goes to |
| --- | --- | --- | --- | --- |
| Q19 | Similarity threshold for "Not in the documents" | Cosine 0.5; 0.6; 0.7; value tuned with the question set (default `0.55` implemented with hybrid pre-LLM cosine gate + LLM refusal check) | FR-25, NFR-6 | `ANSWER_THRESHOLD` setting |
| Q21 | Google sign-in credentials | Neon Auth's shared credentials on `dev` and the operator's own Google OAuth client in production; either one everywhere | FR-1 | ARCHITECTURE.md Security |

# 3. Status

## 3.1 Requirements

| ID | Status | Notes |
| --- | --- | --- |
| FR-1 | in progress | Email and password screens in `web/src/features/auth/` (React Hook Form + Zod + Sonner) call Neon Auth and are covered by mocked Playwright smoke tests (`test:e2e`). Live production sign-up through the code step not yet checked (3.2). Google sign-in blocked by Q21. |
| FR-2 to FR-3 | in progress | Server auth & allowlist in `server/src/ask_docs/auth/` + `core/` (atomic first-sign-in linking, `ADMIN_EMAILS` seeded/upgraded to `superadmin` via migration `0004`, 503 outage handling; pytest passing). Web app sends `403` from `GET /me` and live requests to "Ask an admin for access" (`/refused`); live production check pending (3.2). |
| FR-4 to FR-5 | in progress | Implemented in `server/src/ask_docs/members/` (`GET`/`POST` `/members`, `PATCH`/`DELETE` `/members/{id}` with `superadmin` role protection & last-admin guard) and `web/src/features/members/` (`/members` search, add dialog, remove alertdialog, role actions); covered by pytest and Playwright (`members.spec.ts`); live production check pending. |
| FR-6 | in progress | Role-aware top-bar navigation (`Ask` + `Documents` for members; `+ Members`, `Usage` for `admin`/`superadmin`), admin route guards, live `403` `"Admin access required"` redirect to `/`, and full Members and Usage pages; live production check pending. |
| FR-7 to FR-11 | in progress | Implemented in `server/src/ask_docs/documents/` and `web/src/features/documents/` (type/size/count/duplicate validation, S3/RustFS upload, `/documents` list & search), covered by pytest, Vitest, and Playwright state tests; live `S3StorageClient` round-trip verified against local RustFS; full app upload check pending. |
| FR-12 | in progress | `GET /documents/{document_id}/file` presigned URLs (503 when S3 unconfigured), citation/passage "Open" links (`#page=N` for PDFs), and opening files from `/documents` table and admin row menu; live presigned URL fetch verified against local RustFS; browser check pending. |
| FR-13 to FR-19 | in progress | Implemented in `server/src/ask_docs/documents/` (`parser.py`, `worker.py`, `router.py`, migration `0003`) and `web/src/features/documents/` (replace keeping old version searchable, delete, resumable indexing, progress polling, FR-17 toast, failure retry, quota wait), covered by pytest, Vitest, and Playwright state tests; live verification pending. |
| FR-20 to FR-27 | in progress | Implemented in `server/src/ask_docs/ask/` and `web/src/features/ask/` (hybrid vector+FTS RRF search, SSE streaming, citations, pre-LLM + LLM `"Not in the documents"` gate, Gemini→Groq fallback, 30/day PT quota, exact-word-only fallback, persistent multi-turn conversations) with pytest, Vitest, and Playwright state tests; live provider/S3 checks pending. |
| FR-28 | in progress | The banner is rendered app-wide from `useServerWaking`; timing after idle not yet watched in production (3.2). |
| FR-29 | in progress | Implemented in `server/src/ask_docs/usage/` (`GET /usage` reporting PT daily provider counts, limits, remaining quota, and active member counts) and `web/src/features/usage/` (`/usage` quota strip & per-user table); covered by pytest, Vitest, and Playwright (`usage.spec.ts`); live production check pending. |
| FR-30 | in progress | Forgot and reset use RHF + Zod + Neon Auth email OTP (`auth-actions.ts`), verified in mocked Playwright smoke test for `/forgot` → `/reset`. Live password reset and P26 end-to-end verification in production not yet checked. |
| NFR-1 to NFR-3 | not started |  |
| NFR-4 | done | Measured wake-up in production after idle: 38 s (one sample, under the 90 s limit). |
| NFR-5 | not started |  |
| NFR-6 | not started | Blocked by Q19. |
| NFR-7 to NFR-9 | not started |  |
| NFR-10 | in progress | Request, provider, and indexing-worker logging omits document, question, answer, and passage text, verified in pytest; production log check pending. |
| NFR-11 | done | `GET /me` without a token returns 401 in production. |
| NFR-12 | not started |  |
| NFR-13 | done | `main` requires the `server` and `web` CI checks. |

## 3.2 Manual checks

- **Safari sign-in (FR-1):** sign in at https://ask-docs-sigma.vercel.app in Safari. The session cookie belongs to the `neon.tech` Auth URL, which is third-party, and tracking prevention can block it. If the session is lost, add a Vercel rewrite `/auth/:path*` → `{NEON_AUTH_URL}/:path*`, set `VITE_NEON_AUTH_URL` to `https://ask-docs-sigma.vercel.app/auth`, and add that origin to Neon `main` trusted domains.
- **Refusal path (FR-2):** sign up with an email that isn't in `ADMIN_EMAILS` and enter the emailed code. "Ask an admin for access" appears with a sign-out button.
- **Wake-up banner (FR-28, NFR-4):** after 15 minutes idle, load the app while signed in. "Starting the server…" appears after 3 s, never covers a focused control, and the page loads within 90 s. Record the time if it differs from 38 s.
- **Keyboard through the code step (FR-1):** sign up with Tab, Shift+Tab, and Enter only. Focus moves to the code input on "Check your email" and stays visible.
- **Screen reader (FR-1):** with Orca or VoiceOver, the page title, the `h1`, field errors, the busy label, and "Starting the server…" are announced.
