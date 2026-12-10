# 003: Members page

**Status:** draft  
**PRD:** 1.0 (tag `ask-docs/prd-v1.0`)  
**Requirements:** FR-4, FR-5, FR-6 (web side: navigation and the Members page)  
**Phases:** P2 in PHASES.md, outputs 5 and 6; outputs 1 to 4 and tests 1 to 6 are in plan 002 (`002-members-api.md`)  
**Started:** —  
**Finished:** —

# 1. Goal

An admin manages the allowlist and roles on a Members page, and the navigation bar shows Members only to admins. With plan 002, this finishes P2.

Done when: in production, the admin opens Members → adds a second email → that user signs up and sees the Ask page with no Members link → the admin removes them → their next page load shows "Ask an admin for access" (the P2 Done-when line).

# 2. Before starting

Plan 002 is implemented first, on the same branch (`ask-docs/002-members-api`, from `dev`, shared by both P2 implementations): this plan calls its `/members` endpoints and relies on its contract (`MemberOut` with `id`, `email`, `role`, `signed_in`, `operator`, `created_at`; 403 "Admins only" for members; the 409, 404, and 422 messages in its API table). That includes plan 002's CORS change (its 3.4): P1 allows only `GET, POST, PUT, DELETE` and the `Authorization` header, so without it the browser's preflight blocks `PATCH /members/{id}` and any JSON body. No open decision blocks this plan, and it needs no new account or secret.

# 3. Implementation

A checklist: tick `[x]` when an item is done and verified. When the plan changes or a bug turns up, add new `[ ]` items to the relevant subsection rather than rewriting done items.

## 3.1 Layout

```
apps/ask-docs/web/
  components.json             # fix tailwind.css path
  src/
    App.tsx                   # routes: shell layout route, RequireAdmin
    lib/api-client.ts         # + JSON bodies, 204 responses
    lib/me.tsx                # new: MeProvider, useMe
    lib/members.ts            # new: Member type, useMembers
    components/app-shell.tsx  # new: header, nav, refusal screen, <Outlet>
    components/require-admin.tsx  # new
    pages/AskPage.tsx         # Ask content only
    pages/MembersPage.tsx     # new
packages/ui/src/components/   # + table, alert-dialog, skeleton, spinner (new files only)
```

## 3.2 Setup and shared components

- [ ] `web/components.json`: `tailwind.css` becomes `../../../packages/ui/src/styles/globals.css`. The current `../../packages/...` resolves to `apps/packages/ui/...`, which doesn't exist (`shadcn info` shows the wrong `resolvedPaths.tailwindCss`).
- [ ] Read `packages/ui/README.md`. Check that `pnpm dlx shadcn@latest add table alert-dialog skeleton spinner -c apps/ask-docs/web --dry-run` writes only new files under `packages/ui/src/components/`, then run it without `--dry-run`. Existing files in `packages/ui` stay unchanged; if the CLI wants to overwrite one, stop and ask.
- [ ] Read each added file: the preset is `base-luma` on Base UI, so triggers use `render`, not `asChild`. Icons come from `lucide-react`.
- [ ] No new dependencies. The look stays the stock `base-luma` preset with semantic tokens only (`bg-muted`, `text-muted-foreground`, Badge and Button variants); no raw colors and no `dark:` overrides.

## 3.3 `api-client`

- [ ] `apiRequest` with a JSON body sets `Content-Type: application/json`. Callers pass `{ method, body: JSON.stringify(...) }`.
- [ ] A 204 response returns `undefined` instead of calling `response.json()`, so `DELETE /members/{id}` doesn't throw.
- [ ] `ApiError` keeps `status` and the server's `detail`; the Members page tells errors apart by status plus detail (403 "Admins only" vs 403 "Ask an admin for access").

## 3.4 Current user and app shell

- [ ] `src/lib/me.tsx`: `MeProvider` fetches `GET /me` once and provides `{ me, error, refresh }` through `useMe()`. `me` is `{ id, email, role }`; `error` is the `ApiError` on failure. `refresh()` refetches and replaces both.
- [ ] `src/components/app-shell.tsx`, the layout route inside `RequireSession`:
  - Wraps its children in `MeProvider`.
  - While `/me` loads: "Loading…" in a `role="status"` element.
  - On 403 "Ask an admin for access": the refusal screen moved from `AskPage` (message plus Sign out), with no nav.
  - Otherwise: the header, then `<Outlet>`.
- [ ] Header: "AskDocs" as text, `<nav aria-label="Main">` with `NavLink`s to Ask (`/`) and, for admins only, Members (`/members`); `NavLink` sets `aria-current="page"`. On the other side: the email (`break-all`), the role as a `Badge`, and Sign out. The row wraps at 320 px; no hamburger and no sidebar. Links and Sign out are at least 44 px tall below `sm` (`min-h-11 sm:min-h-0`).
- [ ] Each page renders its own `<main>` with one `h1`; the header sits outside `<main>`.
- [ ] `src/components/require-admin.tsx`: `RequireAdmin` renders its children for admins and `<Navigate to="/" replace />` for members.
- [ ] `App.tsx` routes: `/sign-in`; then `RequireSession` → `AppShell` with `/` → `AskPage` and `/members` → `RequireAdmin` → `MembersPage`; `*` → `/`. The wake-up banner stays above the routes.
- [ ] `AskPage.tsx`: drop its `/me` fetch, header, refusal, and sign-out code; keep `<main>`, `h1` "Ask", and the "Ask – AskDocs" title.

## 3.5 Members data (`src/lib/members.ts`)

- [ ] `type Member = { id: string; email: string; role: "admin" | "member"; signed_in: boolean; operator: boolean; created_at: string }`.
- [ ] `useMembers()` returns `{ members, loading, error, reload, add(email), setRole(id, role), remove(id) }`.
  - Load: `GET /members`, kept in server order (by email).
  - `add`: `POST /members`; insert the returned member in email order.
  - `setRole`: `PATCH /members/{id}`; replace the row with the response.
  - `remove`: `DELETE /members/{id}`; drop the row.
  - No change is applied before the server answers, and the list doesn't reload after a change.
  - Each mutation returns or throws the `ApiError`, so the page decides what to show.
- [ ] Any members call that gets 403 "Admins only" (the user was demoted elsewhere) calls `refresh()` from `useMe`; `RequireAdmin` then redirects to `/`.

## 3.6 Members page (`src/pages/MembersPage.tsx`)

- [ ] `document.title` "Members – AskDocs"; `<main>` with `h1` "Members".
- [ ] Add form above the table:
  - `<form noValidate>` with `FieldGroup` → `Field` → `FieldLabel` "Email" and `Input` `type="email"` `autoComplete="off"`; button "Add member". `noValidate` keeps the browser's own popups away, so the server's wording is the only one shown.
  - On 422 or 409: the server's message ("Enter a valid email address", "Already on the allowlist") shows under the field in `FieldError`, with `data-invalid` on the `Field` and `aria-invalid` plus `aria-describedby` on the input. The typed text stays.
  - On success: the input clears and keeps focus, and the status line says "Added a@x.com".
  - While the request runs: the button is disabled with `aria-busy` and shows a `Spinner` (`data-icon="inline-start"`).
- [ ] Table (shadcn `Table`), columns:
  - **Member:** the email (`break-all`), with "(you)" on the user's own row, and a muted line underneath: "Signed in" or "Not signed in yet".
  - **Role:** a `Badge`.
  - **Actions:** "Make admin" or "Make member" (`variant="outline"`) and "Remove" (`variant="destructive"`), both `size="sm"` with `min-h-11 sm:min-h-0`. Each button's accessible name includes the email through a visually hidden span ("Remove a@x.com"). Operator admins show the text "Set by operator" instead of buttons.
  - No "Added" column, no search, no pagination.
- [ ] Row requests: while one runs, that row's buttons are disabled with `aria-busy`, and the clicked one shows a `Spinner`.
- [ ] Confirmations (`AlertDialog`, with `AlertDialogTitle`):
  - Remove, always: "Remove a@x.com?" with "They lose access on their next page load." Buttons Cancel and Remove.
  - Demoting yourself: "Make yourself a member?" with "You'll lose access to the Members page." Buttons Cancel and Make member.
  - Removing yourself: "Remove yourself?" with "You'll lose access to AskDocs." Buttons Cancel and Remove.
  - Promoting or demoting someone else: no dialog.
  - Focus: after a removal, focus moves to the Email input; on Cancel, it returns to the button that opened the dialog.
- [ ] Feedback, all on the page (no toasts, nothing that disappears on a timer, WCAG 2.2.1):
  - Row errors (409 "There must be at least one admin", 409 "This admin is set by the operator", 404 "Member not found") show in an `Alert` with `role="alert"` above the table, replaced by the next action.
  - Successes show in one `role="status"` line: "Added a@x.com", "a@x.com is now an admin", "a@x.com is now a member", "Removed a@x.com".
- [ ] Your own changes: after demoting yourself, call `refresh()`; `RequireAdmin` sends you to `/` and the Members link is gone. After removing yourself, `refresh()` gets 403 "Ask an admin for access", and the app shell shows the refusal screen.
- [ ] Loading: 3 `Skeleton` rows inside the table. Load failure: an `Alert` with the error message and a "Try again" button that calls `reload()`. No empty state: the list always holds at least one admin, the viewer.

## 3.7 Docs at commit

- [ ] ARCHITECTURE.md:
  - Code Layout: `web/src/lib/` (`auth.ts`, `api-client.ts`, `me.tsx`, `members.ts`), `src/components/` (app shell, `RequireAdmin`), `src/pages/` (SignInPage, AskPage, MembersPage).
  - Design Rules: a web rule that the app shell loads `/me` once and hides admin pages and links from members, with the server's 403 as the real check; and that remove and self-demotion always ask for confirmation.
- [ ] PHASES.md P2: **Status** "done" once the production Done-when passes, **Plan** "[002](plans/002-members-api.md), [003](plans/003-members-page.md)".
- [ ] PROJECT.md 3.1: row 003. 3.2: FR-4 and FR-5 "done"; FR-6 "in progress" (Ask and Members gated; Documents controls come in P3).
- [ ] `web/README.md`: note that `shadcn add` writes into `packages/ui`; confirm the rest still reads right.

## 3.8 Verification

- [ ] `pnpm --filter ask-docs-web lint`, `typecheck`, `build`.
- [ ] Local run against plan 002's server (`docker compose up -d`, `migrate`, both `dev` servers), signed in as an admin:
  - Add `New@X.com` → listed as `new@x.com`, "member", "Not signed in yet"; add it again → "Already on the allowlist" under the field; add `not-an-email` → "Enter a valid email address".
  - Promote and demote another member; remove them through the dialog.
  - As the only admin with `ADMIN_EMAILS` empty, demote yourself → "There must be at least one admin" in the alert.
  - With `ADMIN_EMAILS` set, the operator row shows "Set by operator" and no buttons.
  - With two admins, demote yourself → redirected to `/`, no Members link; remove yourself → "Ask an admin for access".
- [ ] As a member: no Members link; opening `/members` directly lands on `/`.
- [ ] Network tab: `PATCH` and JSON `POST` pass the CORS preflight (needs plan 002's CORS change, section 2).
- [ ] Keyboard on `/members`: Tab reaches the nav, the form, and every row button in order; Enter opens each dialog; Escape cancels and focus returns to the opener; visible focus throughout.
- [ ] axe-core 4 (WCAG 2.0/2.1/2.2 A/AA) on `/` and `/members` as an admin, and on `/` as a member: no violations.
- [ ] `/` and `/members` at 320 px wide and at 200% zoom: no horizontal scrolling, nothing clipped, buttons at least 44 px tall below `sm`.
- [ ] Wake-up banner still shows above the header when the server is stopped and a page loads.
- [ ] CI green on the pull request into `dev`.

# 4. Developer steps

## 4.1 Merge and deploy (after 3.8)

- [ ] After plan 002's 3.8 and this plan's 3.8 pass and the user approves, merge `ask-docs/002-members-api` (both implementations) into `dev` with `git merge --no-ff`.
- [ ] Open a pull request `dev` → `main` (it carries plans 002 and 003); wait for both CI jobs (`server`, `web`); merge. Render and Vercel deploy from `main`.

## 4.2 Production check

- [ ] On https://ask-docs-sigma.vercel.app, run the Done-when in section 1 with a second email you control.
- [ ] Repeat the axe-core and 320 px checks on `/members` in production.

# 5. Outcome

Not finished.
