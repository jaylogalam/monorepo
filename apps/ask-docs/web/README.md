# ask-docs-web

React, TypeScript, and Vite web app for AskDocs; shared components come from `@workspace/ui`.

## Setup

```bash
cp .env.example .env    # VITE_API_URL and VITE_NEON_AUTH_URL (the dev branch)
```

## Commands

Run from the repo root with `pnpm --filter ask-docs-web <script>`: `dev` (port 5173), `build`, `lint`, `typecheck`.

Add shared components with `pnpm dlx shadcn@latest add <name> -c apps/ask-docs/web`.

Deployed on Vercel from `main` (`vercel.json` rewrites all paths to the SPA and turns off preview deployments).

## Auth prototype

A mock-backed prototype of the sign-in, sign-up, verification, password reset, and refusal screens lives in `src/features/auth/` (design in [`DESIGN.md`](src/features/auth/DESIGN.md)). Run `dev` and open `/dev/auth/sign-in`; the Scenarios button switches the fake responses. Production builds don't register the `/dev/auth/*` routes. App-wide design tokens are in `src/styles/theme.css`.
