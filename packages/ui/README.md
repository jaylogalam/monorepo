# `@workspace/ui`

Shared shadcn/ui components, hooks, helpers, and styles used by every app.

- `src/components/`: UI components.
- `src/hooks/`: shared React hooks.
- `src/lib/`: helpers.
- `src/styles/`: shared styles.

## Adding components

To add components to your app, run the following command at the root
of your `web` app:

```bash
pnpm dlx shadcn@latest add button -c apps/knowledge-search/web
```

This will place the ui components in the `packages/ui/src/components`
directory.

## Using components

To use the components in your app, import them from the `ui` package.

```tsx
import { Button } from "@workspace/ui/components/button"
```
