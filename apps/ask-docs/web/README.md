# ask-docs-web

React, TypeScript, and Vite web app for AskDocs; shared components come from `@workspace/ui`.

## Setup

```bash
cp .env.example .env    # VITE_API_URL and VITE_NEON_AUTH_URL (the dev branch)
```

First time on a new machine, install the Chromium browser that the UI state tests use (from the repo root):

```bash
pnpm --filter ask-docs-web exec playwright install chromium
```

## Commands

Run from the repo root with `pnpm --filter ask-docs-web <script>`: `dev` (port 5173), `build`, `lint`, `typecheck`, `states`, `test:states`.

Add shared components with `pnpm dlx shadcn@latest add <name> -c apps/ask-docs/web`.

Deployed on Vercel from `main` (`vercel.json` rewrites all paths to the SPA and turns off preview deployments).

## Auth prototype

A mock-backed prototype of the sign-in, sign-up, verification, password reset, and refusal screens lives in `src/features/auth/` (design in [`DESIGN.md`](src/features/auth/DESIGN.md)). Run `dev` and open `/dev/auth/sign-in`; the Scenarios button switches the fake responses. Production builds don't register the `/dev/auth/*` routes. App-wide design tokens are in `src/styles/theme.css`.

### Viewing UI states

`src/features/auth/e2e/auth-states.spec.ts` holds one Playwright test per prototype state (wrong password, expired code, server waking, admin Ask page, and so on), each run in light and dark. Each test seeds the scenario, fills the form, and stops on that screen.

- `states` opens Playwright UI mode: pick a state from the list to play it in Chromium and step through its timeline.
- `test:states` runs them all headless and fails when a state no longer renders.

Both start `dev` if it isn't already running. To add a state, add a test that calls `open()` (or the `signIn`/`verify`/`reset` helpers) with the scenario you want.
