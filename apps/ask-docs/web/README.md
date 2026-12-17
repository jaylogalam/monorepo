# ask-docs-web

React, TypeScript, and Vite web app for AskDocs; its shadcn/ui components live in `src/components/ui/` (not the shared `@workspace/ui`), styled by `src/styles/globals.css`.

## Setup

```bash
cp .env.example .env    # VITE_API_URL and VITE_NEON_AUTH_URL (the dev branch)
```

## Commands

Run from the repo root with `pnpm --filter ask-docs-web <script>`: `dev` (port 5173), `build`, `lint`, `typecheck`, `test` (Vitest unit tests), `test:e2e` (headless Playwright), `test:e2e:ui` (interactive Playwright UI).

Add shadcn components with `pnpm dlx shadcn@latest add <name> -c apps/ask-docs/web`; they land in `src/components/ui/`. Check that the `cn` import points to `@/lib/utils`: the CLI may write `from "cn"` instead.

Deployed on Vercel from `main` (`vercel.json` rewrites all paths to the SPA and turns off preview deployments).

## Auth

The sign-in, sign-up, verification, password reset, and refusal screens live in `src/features/auth/` (design in [`DESIGN.md`](src/features/auth/.docs/DESIGN.md)) at `/sign-in`, `/sign-up`, `/verify`, `/forgot`, `/reset`, and `/refused`. They call Neon Auth (`VITE_NEON_AUTH_URL`) for accounts and emailed codes, and the server (`VITE_API_URL`) for `GET /me`, which decides between `/` and the refusal. Without a running server, sign-in works up to that check and then shows the "Starting the server…" banner while it waits.

## Ask

The Ask workspace lives in `src/features/ask/` at `/` inside `AppShell` (role-aware top navigation with `Ask` and `Documents` for members plus `Members` and `Usage` for admins; `Members` and `Usage` currently show a placeholder). It supports SSE answer streaming, inline citations and document "Open" links (`#page=N` for PDFs), a conversation history drawer (`/?c=<id>`), Vitest unit tests (`src/features/ask/__tests__/`), and Playwright state tests (`e2e/ask.spec.ts`).

## Documents

The Documents workspace lives in `src/features/documents/` at `/documents` inside `AppShell`. Members can view, filter, and open ready documents; admins also see upload (multi-file XHR progress and validation), single-file replacement, retry for failed indexing, delete confirmation, active-indexing polling, and the FR-17 indexing notice toast. Covered by Vitest unit tests (`src/features/documents/__tests__/`) and Playwright state tests (`e2e/documents.spec.ts`).

The whole look (Tailwind setup, design tokens, fonts, radii, and the overrides that restyle the shadcn components) is in `src/styles/globals.css`; the visual spec is in `DESIGN.md` §2.
