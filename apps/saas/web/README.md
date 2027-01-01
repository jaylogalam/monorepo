# SaaS Starter Web

React + TypeScript + Vite frontend for `apps/saas`.

- `src/main.tsx`: entry point.
- `src/App.tsx`: root component and client-side route dispatch.
- `src/components/`: reusable app components (`src/components/ui/` holds shadcn/ui primitives).
- `src/pages/`: route-level screen components.
- `src/lib/`: shared domain types, plan/role config, and pure helper functions.
- `src/prototype/`: temporary prototype-only config, seed data, in-memory state/action handlers, and UI controls. Remove this directory and its wiring in `src/App.tsx` once the backend is integrated and in production (see `src/prototype/index.ts`).
- `components.json`: shadcn/ui config.
