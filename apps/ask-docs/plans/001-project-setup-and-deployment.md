# 001: Project setup and deployment

**Status:** done; manual checks left as notes in PROJECT.md 3.3  
**PRD:** 1.0 (tag `ask-docs/prd-v1.0`)  
**Requirements:** FR-1 (email and password only), FR-2, FR-3, FR-28, NFR-4, NFR-11, NFR-13  
**Phases:** P1 in PHASES.md  
**Started:** 2026-12-09  
**Finished:** 2026-12-10

# 1. Goal

An allowlisted user signs in to the deployed app and sees their email and role on an empty Ask page; everyone else is refused, and every later phase ships to this live setup.

Done when: open the production URL → sign up with an email from `ADMIN_EMAILS` → enter the emailed code → the Ask page shows the email and "admin" → sign in with an email that isn't allowlisted → "Ask an admin for access" appears.

# 2. Before starting

Only the docs and the CI workflow (`.github/workflows/ask-docs.yml`, added with this plan) exist; there is no code, Neon project, Vercel project, or Render service. The operator needs free Neon, Vercel, Render, and GitHub accounts, with Vercel and Render connected to the `jaylogalam/monorepo` repository. The work runs on branch `ask-docs/001-project-setup-and-deployment` from `dev` and merges into `dev` once the local and CI checks in 3.8 pass. Q21 (Google sign-in credentials) blocks only the Google button, which waits for a later phase; Q19 and Q20 aren't needed in P1.

# 3. Implementation

A checklist: tick `[x]` when an item is done and verified. When the plan changes or a bug turns up, add new `[ ]` items to the relevant subsection (or a new one) rather than rewriting done items.

## 3.1 Layout created

```
apps/ask-docs/
  docker-compose.yml          # local Postgres + pgvector
  web/                        # ask-docs-web (copy of templates/vite-react)
    vercel.json
    .env.example
    src/lib/auth.ts           # Neon Auth client
    src/lib/api-client.ts     # JWT header, wake-up banner
    src/pages/SignInPage.tsx
    src/pages/AskPage.tsx
    src/App.tsx               # routes and session guard
  server/                     # ask-docs-server (uv project)
    package.json              # pnpm scripts wrapping uv
    pyproject.toml, uv.lock, .python-version
    .env.example
    alembic.ini, alembic/versions/0001_baseline.py
    src/ask_docs/
      main.py                 # app factory, lifespan, CORS, routers
      config.py               # pydantic-settings
      db.py                   # async engine and session
      logging.py              # JSON logs, request middleware
      auth.py                 # JWT check, current_user dependency
      members.py              # Member model, operator admin seeding, lookup
      api/health.py, api/me.py
    tests/
      conftest.py             # Postgres fixture, fake JWKS, token factory
      test_health.py, test_me.py
.github/workflows/ask-docs.yml   # repo root, added with this plan
```

## 3.2 Local services

- [x] `docker-compose.yml`: one `pgvector/pgvector:pg17` service, user/password/db `ks`, port `5432`, named volume. MinIO joins when the storage module does.

## 3.3 Server

- [x] `uv init --package --name ask-docs-server` in `server/`, module `ask_docs`, `.python-version` = 3.13.
- [x] Dependencies: `fastapi`, `uvicorn[standard]`, `sqlalchemy[asyncio]>=2`, `alembic`, `psycopg[binary]>=3`, `pyjwt[crypto]`, `pydantic-settings`. Dev: `ruff`, `mypy`, `pytest`, `pytest-asyncio`, `httpx`.
- [x] `package.json` (name `ask-docs-server`, private) with scripts so `pnpm --filter ask-docs-server <script>` works:
   - `dev`: `uv run uvicorn ask_docs.main:app --reload --port 8000`
   - `lint`: `uv run ruff check . && uv run ruff format --check .`
   - `typecheck`: `uv run mypy src tests`
   - `test`: `uv run pytest`
   - `migrate`: `uv run alembic upgrade head`
- [x] `config.py` settings: `DATABASE_URL` (pooled, runtime), `DATABASE_URL_UNPOOLED` (migrations), `NEON_AUTH_URL`, `ADMIN_EMAILS` (comma-separated, lowercased), `WEB_ORIGIN`, `LOG_LEVEL` (default `INFO`). Locally both database URLs point at the compose Postgres.
- [x] `db.py`: async engine with `postgresql+psycopg://`; pass `prepare_threshold=None` because Neon's pooler runs PgBouncer in transaction mode.
- [x] Migration `0001_baseline`:
   - `CREATE EXTENSION IF NOT EXISTS vector`
   - `members`: `id uuid pk default gen_random_uuid()`, `email text not null unique` with `check (email = lower(email))`, `user_id uuid null unique` (Neon Auth user ID, no foreign key), `role text not null check (role in ('admin','member'))`, `created_at timestamptz not null default now()`.
   - `alembic/env.py` reads `DATABASE_URL_UNPOOLED`.
- [x] `auth.py`:
   - JWKS from `{NEON_AUTH_URL}/.well-known/jwks.json` through `jwt.PyJWKClient` with key caching; an unknown `kid` refetches.
   - `jwt.decode(token, key, algorithms=["EdDSA"], issuer=origin, audience=origin)`, where origin is the scheme and host of `NEON_AUTH_URL`; tokens expire after 15 minutes.
   - Token only from `Authorization: Bearer`; missing, bad, or expired → 401 `{"detail": "Sign in again"}`.
   - The key source is a dependency, so tests swap in an in-memory JWKS.
- [x] `members.py`:
   - Lifespan start: `INSERT … ON CONFLICT (email) DO NOTHING` each `ADMIN_EMAILS` entry as admin (Design Rule 6.1.3).
   - `current_member`: look up by `user_id = sub`; if none and the token's `emailVerified` is true, look up by `lower(email)` with `user_id is null` and store `sub` in `user_id`. No match → 403 `{"detail": "Ask an admin for access"}`. Matching by email only when verified stops someone from claiming an allowlisted email they don't own.
- [x] Routes: `GET /health` → 200 `{"status": "ok"}`, no auth, no database call (fast wake-up probe). `GET /me` → 200 `{"id", "email", "role"}`.
- [x] `main.py`: CORS allows only `WEB_ORIGIN`, methods `GET, POST, PUT, DELETE`, header `Authorization`, no credentials. `logging.py` writes one JSON line per request: request ID, route, status, latency ms, user ID; never bodies or headers (NFR-10).

## 3.4 Web

- [x] Copy `templates/vite-react` to `web/` (without `node_modules`), rename the package to `ask-docs-web`, and keep the template's `dev`, `build`, `lint`, and `typecheck` scripts.
- [x] Read `packages/ui/README.md`; add `button`, `input`, `label`, `card`, `alert` with `pnpm dlx shadcn@latest add … -c apps/ask-docs/web`.
- [x] Add `@neon/auth` and `react-router`. `src/lib/auth.ts`: `createAuthClient(import.meta.env.VITE_NEON_AUTH_URL, { adapter: BetterAuthReactAdapter({ fetchOptions: { credentials: "include" } }) })`.
- [x] `src/lib/api-client.ts`:
   - Gets the JWT from `authClient.getSession()` (`data.session.token`: Neon Auth swaps the opaque session token for the JWT from the `set-auth-jwt` header; `authClient.token()` returns the session, not a JWT) and sends `Authorization: Bearer`.
   - If no response arrives within 3 s, shows "Starting the server…" and polls `GET /health` every 5 s; when it answers, hides the banner and lets the pending request finish (FR-28, Design Rule 6.10.1).
   - 401 → sign out and go to `/sign-in`.
- [x] Pages:
   - `/sign-in`: email and password sign-in and sign-up, then the emailed verification code step. A failed sign-in shows "Wrong email or password" (FR-1).
   - `/` (Ask): guarded; calls `GET /me`; shows the email, role, and a sign-out button; 403 shows "Ask an admin for access" with a sign-out button.
- [x] `vercel.json`: SPA rewrite of all paths to `/index.html`, and `"git": { "deploymentEnabled": { "main": true, "*": false } }` to turn off previews.
- Note: the Safari check (the third-party `neon.tech` session cookie under tracking prevention) is a manual check, kept in PROJECT.md 3.3 with the fix to apply if the session is lost.
- [x] UI/UX and accessibility fixes (WCAG 2.2 AA), all inside `web/`; `packages/ui` stays unchanged:
   - `src/components/theme-provider.tsx`: remove the keydown handler that switches the theme on a bare `d` (WCAG 2.1.4, character key shortcuts). The theme follows the system setting until a later plan adds a visible toggle.
   - `index.html`: title "AskDocs". Each page sets `document.title`: "Sign in – AskDocs", "Ask – AskDocs" (2.4.2).
   - Both pages render inside `<main>`. `SignInPage.tsx` wraps the title text in an `<h1>` inside `CardTitle` (the shared `CardTitle` renders a `<div>`), so every page has one top-level heading (1.3.1).
   - `SignInPage.tsx` focus: when the step changes, focus the first field of the new step (the code input on "Check your email", the email input on sign-in and sign-up), so focus never falls to `<body>` after the clicked button unmounts (2.4.3).
   - `SignInPage.tsx` form layout: keep `Label` and a `div` per field (the shared `field` component failed `tsc -b` while `web` and `packages/ui` resolved different React types; the versions are aligned now, but `Field` is not adopted yet). On an error, set `data-invalid` on the field's `div` and `aria-invalid` plus `aria-describedby` (pointing at the error) on its input; the error stays in the `Alert` above the fields (3.3.1).
   - `SignInPage.tsx` submit button: while busy, keep it disabled, set `aria-busy`, and change the label to "Signing in…", "Creating account…", or "Verifying…" (4.1.3).
   - `App.tsx` `RequireSession`: while the session loads, show "Checking your session…" in a `role="status"` element instead of a blank screen (4.1.3).
   - `App.tsx` wake-up banner: render "Starting the server…" with `role="status"` (polite) instead of the `Alert`'s `role="alert"`, as a full-width bar in the page flow above the routes rather than a fixed overlay, so it never covers the Ask page's Sign out button (2.4.11).
   - Targets: the sign-in/sign-up toggle and the Sign out button are at least 44 px tall below the `sm` breakpoint (`min-h-11 sm:min-h-0`) (2.5.8, touch).
   - `AskPage.tsx` header: show the email and role as separate elements (the role as a `Badge`) instead of the "email · role" string; the row wraps instead of overflowing at 320 px.
- [x] Bug fixes found while checking the UI/UX work in a browser:
   - `web/package.json`: `react`, `react-dom`, `@types/react`, `@types/react-dom` pinned to the versions `packages/ui` resolves (`~19.2.6`, `~19.2.6`, `~19.2.15`, `~19.2.3`). `web` had 19.3.x, so the shared components ran with a second copy of React: the page rendered blank and `tsc -b` failed on `field.tsx`. `pnpm-lock.yaml` updated.
   - `SignInPage.tsx`: Neon Auth throws on a failed sign-in and on a wrong code instead of returning `error`, so no error ever showed. `signIn()` and `verify()` now catch it, and an unverified email (code `email_not_confirmed`, status 422, not 403) moves to the code step.
   - `src/lib/auth.ts`: `getJwt()` reads `getSession().data.session.token`. `authClient.token()` returns the session, not a JWT, so `/me` went out without `Authorization`, got 401, and the app signed the user out.

## 3.5 CI

`.github/workflows/ask-docs.yml`, on `pull_request` and pushes to `main` with `paths: apps/ask-docs/**` and the workflow file:

- [x] `server` job: service `pgvector/pgvector:pg17`; install uv (`astral-sh/setup-uv`); `uv sync --frozen`; ruff, mypy, `alembic upgrade head`, pytest. Tests use the fake JWKS; no Neon or provider secrets.
- [x] `web` job: pnpm and Node from `packageManager`; `pnpm install --frozen-lockfile`; `pnpm --filter ask-docs-web lint`, `typecheck`, `build`.


## 3.6 Tests (server, pytest against the compose or CI Postgres)

Each test signs tokens with a throwaway Ed25519 key served by the fake JWKS.

- [x] `GET /health` without a token → 200.
- [x] `GET /me` without a token → 401.
- [x] `GET /me` with an expired token, a wrong issuer, or a token signed by another key → 401.
- [x] `GET /me` from an allowlisted, verified email on first sign-in → 200 with role `member`, and `user_id` is stored.
- [x] `GET /me` from a user whose `user_id` is stored, after an email change in the token → 200 with the same member.
- [x] `GET /me` from an allowlisted email with `emailVerified` false → 403 "Ask an admin for access".
- [x] `GET /me` from an email not on the allowlist → 403 "Ask an admin for access".
- [x] Server start with `ADMIN_EMAILS=a@x.com` → `GET /me` as `a@x.com` returns role `admin`; a second start adds no duplicate row.
- [x] A CORS preflight from an origin other than `WEB_ORIGIN` → no `Access-Control-Allow-Origin` header.

## 3.7 Docs at commit

- [x] Each part's README: prerequisites, `.env` setup, run, test, and migrate commands.
- [x] App README: local setup order (`docker compose up -d` → server migrate and dev → web dev).
- [x] ARCHITECTURE.md: fill Code Layout, Data Model (`members`), API (`/health`, `/me`), Configuration; add the verified-email rule to Design Rules 6.1.
- [x] PROJECT.md: plan status and requirement statuses.
- [x] PROJECT.md: record the measured NFR-4 wake-up time.

## 3.8 Verification

- [x] `pnpm --filter ask-docs-server lint`, `typecheck`, `test`; `pnpm --filter ask-docs-web lint`, `typecheck`, `build`.
- [x] CI green on the pull request.
- [x] Production Done-when, allowlisted path: on https://ask-docs-sigma.vercel.app the Ask page shows the admin email and the `admin` badge; `h1` "Ask" inside `<main>`, title "Ask – AskDocs".
- [x] NFR-4: first `GET /health` on the sleeping Render service answered in 38 s (one sample, limit 90 s).
- [x] Keyboard on the Ask page: Tab reaches Sign out, Enter signs out to `/sign-in`, and focus lands on the email input. Sign-in page: Tab/Enter, focus after step changes, visible focus ring on Sign in.
- [x] axe-core 4 (WCAG 2.0/2.1/2.2 A/AA) on `/sign-in` and on `/` while signed in: no violations.
- [x] Both pages at 320 px wide and at 200% zoom: no horizontal scrolling, nothing clipped.
- Note: the refusal path (non-allowlisted email → "Ask an admin for access"), the Safari check, the screen reader pass, the banner timing after 15 minutes idle, and the keyboard pass through the code step are manual; they are listed in PROJECT.md 3.3. The server side of the refusal is covered by the tests in 3.6.
- [x] After the UI/UX fixes in 3.4: `pnpm --filter ask-docs-web lint`, `typecheck`, `build` pass again.

# 4. Developer steps

A checklist, ticked as each step is done. Done by the developer, by hand, in this order; the implementation in section 3 comes first. Free plans only. Design background: ARCHITECTURE.md, Deployment.

## 4.1 Neon

- [x] Create project `ask-docs` (Postgres 17, region nearest Render's region). It gets branch `main`; create branch `dev` from it.
- [x] Neon Auth on both branches: Settings → Better Auth → enable Auth, enable "Sign-up with Email" and "Verify at Sign-up" with verification codes (works with the shared email sender). Set Application Name to "AskDocs". On `dev`, keep "Allow Localhost" on.
- [x] Copy per branch: the pooled connection string, the direct connection string, and the Auth URL (`https://ep-….neon.tech/neondb/auth`). Write the database strings with the `postgresql+psycopg://` scheme instead of `postgresql://`.

## 4.2 Local run (checks sign-in against the `dev` branch)

- [x] `docker compose up -d` in `apps/ask-docs/`.
- [x] `server/.env` from `.env.example`: keep the compose database URLs; set `NEON_AUTH_URL` to the `dev` Auth URL, `ADMIN_EMAILS` to your email, `WEB_ORIGIN=http://localhost:5173`.
- [x] `web/.env` from `.env.example`: `VITE_API_URL=http://localhost:8000`, `VITE_NEON_AUTH_URL` = the `dev` Auth URL.
- [x] `pnpm --filter ask-docs-server migrate`, then `pnpm --filter ask-docs-server dev` and `pnpm --filter ask-docs-web dev`.
- [x] Open http://localhost:5173, sign up with your `ADMIN_EMAILS` address, enter the emailed code. The Ask page shows your email and "admin".

## 4.3 Merge to `main`

Render and Vercel deploy only from `main`, so the code must be there first:

- [x] Merge the plan branch into `dev` once the user approves.
- [x] Open a pull request `dev` → `main`; wait for both CI jobs (`server`, `web`); merge.

## 4.4 Render (server)

New Web Service from the repo:

| Setting | Value |
| --- | --- |
| Plan | Free |
| Runtime | Python |
| Branch | `main` |
| Root directory | `apps/ask-docs/server` |
| Build filter | `apps/ask-docs/server/**` |
| Build command | `uv sync --frozen --no-dev` |
| Start command | `uv run alembic upgrade head && uv run uvicorn ask_docs.main:app --host 0.0.0.0 --port $PORT` |
| Health check path | `/health` |

Env: `DATABASE_URL` (`main` pooled), `DATABASE_URL_UNPOOLED` (`main` direct), `NEON_AUTH_URL` (`main` Auth URL), `ADMIN_EMAILS`, `WEB_ORIGIN` (set in 4.5). Add `PYTHON_VERSION=3.13` if Render does not pick up `.python-version`.

## 4.5 Vercel (web)

- [x] New project from the repo: root directory `apps/ask-docs/web`, framework Vite, production branch `main`.
- [x] Env: `VITE_API_URL` (Render URL), `VITE_NEON_AUTH_URL` (`main` Auth URL).
- [x] Deploy, then set `WEB_ORIGIN` on Render to the Vercel production URL (no trailing slash) and redeploy Render.

## 4.6 Neon `main` Auth and GitHub

- [x] Neon `main` Auth: add the Vercel production domain to trusted domains and turn off "Allow Localhost".
- [x] GitHub: Settings → Branches → rule for `main` requiring the `server` and `web` checks (3.5).

## 4.7 Troubleshooting

| Symptom | Check |
| --- | --- |
| Browser blocks API calls (CORS); "Starting the server…" never clears | `WEB_ORIGIN` on Render equals the exact Vercel origin, scheme included: `https://ask-docs-sigma.vercel.app`, no trailing slash. A bare hostname fails the preflight with 400. |
| `AuthApiError: Invalid origin` on sign-in or sign-up | Neon `main` Auth trusted domains include the Vercel origin with its scheme. |
| Always "Sign in again" | `NEON_AUTH_URL` on Render is the same branch as `VITE_NEON_AUTH_URL` on Vercel. |
| Sign-in works, then "Ask an admin for access" | The email is in `ADMIN_EMAILS` and verified. |
| Render fails on migrate | `DATABASE_URL_UNPOOLED` is the direct string, not the pooled one. |

Object Storage and the Gemini and Groq keys wait for the phases that use them.

After 4.5 and 4.6, run the production checks in 3.8.

# 5. Outcome

Done on 2026-12-10. The app runs at https://ask-docs-sigma.vercel.app (web, Vercel) and https://monorepo-nt1c.onrender.com (server, Render free), with Neon `main` for the database and Auth. An allowlisted admin signs in and sees their email and role on the Ask page. CI runs both jobs on every pull request, and `main` requires them.

Found during deployment: `WEB_ORIGIN` on Render was set without `https://`, and the Vercel origin was missing from Neon's trusted domains. Both were fixed in the dashboards and added to 4.7.

Manual checks that remain (Safari, screen reader, refusal path, banner timing after idle, keyboard through the code step) are listed in PROJECT.md 3.3.
