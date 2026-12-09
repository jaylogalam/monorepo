# knowledge-search-web

React, TypeScript, and Vite web app for Knowledge Search; shared components come from `@workspace/ui`.

## Setup

```bash
cp .env.example .env    # VITE_API_URL and VITE_NEON_AUTH_URL (the dev branch)
```

## Commands

Run from the repo root with `pnpm --filter knowledge-search-web <script>`: `dev` (port 5173), `build`, `lint`, `typecheck`.

Add shared components with `pnpm dlx shadcn@latest add <name> -c apps/knowledge-search/web`.

Deployed on Vercel from `main` (`vercel.json` rewrites all paths to the SPA and turns off preview deployments).
