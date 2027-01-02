# AskDocs

A web app where a company's staff ask questions about its internal documents and get answers that cite the document and page or heading. Built only on free services.

## Docs

Four overview docs, written in this order, guide the build. Detailed docs come later.

1. [PRD.md](PRD.md): what the app does and why, and its main flows.
2. [ARCHITECTURE.md](ARCHITECTURE.md): how it is built.
3. [PHASES.md](PHASES.md): build order as small features, and which run in parallel.
4. [PROJECT.md](PROJECT.md): open decisions, requirement status, and manual checks.

## Parts

| Part    | Folder    | Package                |
| ------- | --------- | ---------------------- |
| Web app | `web/`    | `ask-docs-web`         |
| Server  | `server/` | `ask-docs` (Python/uv) |

## Run it locally

You need Docker, [uv](https://docs.astral.sh/uv/), pnpm, and the Neon Auth URL of the `dev` branch.

After the one-time `.env` setup in steps 2 and 3, `pnpm dev:ask-docs` from the repo root starts Postgres and RustFS, runs migrations, and launches both the server and web app. The steps below run the database, server, and web app on their own.

### 1. Start local services

From `apps/ask-docs/`, start Postgres (with pgvector) on port 5432 and RustFS on port 9000 (console on port 9001, `ask-docs` bucket auto-created):

```bash
docker compose up -d
```

### 2. Start the server

Copy `server/.env.example` to `server/.env`. The database and RustFS S3 URLs already point at the local services; fill in:

- `NEON_AUTH_URL`: the Neon Auth URL of the `dev` branch.
- `ADMIN_EMAILS`: your email, so you sign in as an admin.

`GEMINI_API_KEY` and `GROQ_API_KEY` are optional locally; without provider keys, exact-word search and FTS-only document indexing still work.

Then, from `apps/ask-docs/server/`, create the tables and start the server on http://localhost:8000:

```bash
uv run alembic upgrade head
uv run uvicorn main:app --app-dir src --reload --port 8000
```

### 3. Start the web app

In a second terminal inside `apps/ask-docs/web/`, copy `.env.example` to `.env` and set `VITE_NEON_AUTH_URL` to the same Neon Auth URL. Then start the web app:

```bash
pnpm dev
```

### 4. Sign in

Open http://localhost:5173, sign up with the email from `ADMIN_EMAILS`, and enter the code sent to it. `/` loads the Ask page with the question composer and the account menu (showing your email and role) in the top bar.

For tests, linting, and other commands, see [server/README.md](server/README.md), [web/README.md](web/README.md), and the Ask test guide in [tests/ASK.md](tests/ASK.md).
