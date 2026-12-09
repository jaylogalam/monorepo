# Knowledge Search: Phases

**Rules:**

- Every phase ends with lint, type checks, and its tests passing.

# 1. Order

P1 is the only phase so far; later plans append theirs in order.

# 2. Phases

## P1: Walking skeleton

**Status:** not started  
**Plan:** [001](plans/001-project-setup-and-deployment.md)  
**Description:** An allowlisted user signs in to the deployed app and sees their role, with CI guarding every change.  
**Requirements:** FR-1 (email and password only), FR-2, FR-3, FR-28, NFR-4, NFR-11, NFR-13

**Outputs:**

1. The web app and server exist in `apps/knowledge-search/web` and `apps/knowledge-search/server`, each with a README of run commands.
2. A Docker Compose file runs Postgres with pgvector for local development.
3. The database has the `vector` extension and the `members` table (Data Model), created by migration.
4. The server answers `GET /health` without a session and `GET /me` with the user's role (Design Rules 6.1).
5. The web app has a Sign-in page (email and password with a verification code) and an Ask page that shows the user's email and role.
6. The web app shows "Starting the server…" while the server wakes up (Design Rules 6.10).
7. The web app runs on Vercel and the server on Render, both deployed from `main`, with Neon `main` behind production and `dev` behind local sign-in.
8. A CI workflow runs server and web checks on pull requests that change the app.

**Tests:**

1. `GET /health` with no token → 200.
2. `GET /me` with no token, an expired token, or a token signed by an unknown key → 401.
3. `GET /me` as an allowlisted user with a verified email → 200 with role `member`.
4. `GET /me` as an allowlisted user with an unverified email → 403 "Ask an admin for access".
5. `GET /me` as a user not on the allowlist → 403 "Ask an admin for access".
6. `GET /me` as an `ADMIN_EMAILS` user on first sign-in → 200 with role `admin`.
7. A request from an origin other than the web app's → no CORS allow header.

**Done when:** on the production URL, an `ADMIN_EMAILS` user signs up, verifies the code, and sees "admin" on the Ask page, while a user not on the allowlist sees "Ask an admin for access".
