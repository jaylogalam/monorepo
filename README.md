# Introduction

A pnpm + Turborepo monorepo holding apps (`apps/`), shared workspace packages (`packages/`), and starters (`templates/`).

# Current projects

## Apps

Runnable projects.

- One folder per app, with a subfolder per part. (`web`, `server`, etc.)
- Package names are `<app>-<part>`, for example `<app>-web`.

1. [AskDocs](apps/ask-docs/README.md): ask questions about company documents and get cited answers.

## Packages

Shared workspace packages under `packages/`.

## Templates

Starters for new projects. They are copied or used as a guide, not run as apps.

1. [Vite React template](templates/vite-react/README.md)
2. [Express template](templates/express/README.md)
3. [Project doc templates](templates/docs/README.md): the four overview docs every app starts with: PRD, architecture, phases, and project status.
