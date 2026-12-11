# Auth prototype: Design

A frontend-only, clickable prototype of the AskDocs way in: sign-in, sign-up, email verification, forgotten and reset password, the access refusal, and the empty Ask page behind them. It runs on a mock auth layer; nothing here calls Neon Auth or the server.

**Covers:** P2 Email sign-in (FR-1), with the neighbouring auth screens from P3 (FR-28), P4 (FR-2, FR-3), P8 (FR-1, Google placeholder), and the new P26 Password reset (FR-30).  
**Out of scope:** any backend, database, or real auth call; search and answers; production routing.

# 1. Placement

| What | Where |
| --- | --- |
| Feature code | `apps/ask-docs/web/src/features/auth/` |
| App-wide design tokens | `apps/ask-docs/web/src/styles/theme.css`, imported in `main.tsx` after `@workspace/ui/globals.css` |
| Routes | `/dev/auth/*`, registered in `App.tsx` only when `import.meta.env.DEV` is true |
| Shared shadcn components | `packages/ui/src/components/`, added with `pnpm dlx shadcn@latest add <name> -c apps/ask-docs/web` |

Production (Vercel) and `src/pages/SignInPage.tsx` stay unchanged. Once the design is approved, a later task moves the real auth calls onto these pages and deletes `src/pages/SignInPage.tsx`.

```
features/auth/
  DESIGN.md           this file
  pages/              one file per screen
  components/         auth-only components
  mocks/              mock auth client, fixtures, scenario store, toolbar
  hooks/              useMockAuth, useResendCooldown, useMockServerWaking, useSession
  AuthPrototypeShell.tsx  frame for every page: wake-up banner, outlet, scenario toolbar
  copy.ts             interface text shared by pages
  paths.ts            route paths
  routes.tsx          the /dev/auth/* route tree
  index.ts            public exports (routes only)
```

# 2. Visual direction: card catalog

The library card catalog: ink on cool card stock, ruled lines, stamped index tabs. One bold element (the code field as stamped index tabs); everything else stays quiet.

## 2.1 Color

Tokens override the shadcn variables (`--background`, `--foreground`, `--primary`, `--muted`, `--border`, `--destructive`, `--ring`, …) in `theme.css`. Components use semantic classes only (`bg-primary`, `text-muted-foreground`), never raw values.

| Name       | Light     | Dark      | Role                               |
| ---------- | --------- | --------- | ---------------------------------- |
| Card stock | `#F3F5F7` | `#11161F` | `--background`                     |
| Index card | `#FFFFFF` | `#18202C` | `--card`, `--popover`              |
| Ink blue   | `#1F3A68` | `#8FB0E6` | `--primary`, `--ring`, brand panel |
| Graphite   | `#2B3038` | `#E6EAF0` | `--foreground`                     |
| Pencil     | `#5A6270` | `#A3ACBA` | `--muted-foreground`               |
| Ruled line | `#C9D3DE` | `#2C3644` | `--border`, `--input`              |
| Stamp red  | `#B3261E` | `#F2867E` | `--destructive`                    |

Every text pair meets 4.5:1 in both modes (lowest: Pencil on Ruled-line tint, 5.45:1 light).

## 2.2 Type

| Role | Typeface | Package |
| --- | --- | --- |
| Headings, wordmark, code digits | IBM Plex Sans Condensed 500, 600 | `@fontsource/ibm-plex-sans-condensed` |
| Body, labels, controls | IBM Plex Sans (variable) | `@fontsource-variable/ibm-plex-sans` |

Base size 16 px, body line-height 1.5, sentence case throughout, no all-caps labels, lines under 80 characters.

## 2.3 Layout

```
≥ 768 px                                   < 768 px
┌───────────────────┬──────────────────┐   ┌──────────────────┐
│ BrandPanel        │ AuthHeading      │   │ wordmark         │
│  wordmark         │ form fields      │   │ AuthHeading      │
│  one-line promise │ SubmitButton     │   │ form fields      │
│  index-card art   │ AuthSwitchLink   │   │ SubmitButton     │
│                   │                  │   │ AuthSwitchLink   │
└───────────────────┴──────────────────┘   └──────────────────┘
```

Form column left-aligned, max width about 24 rem. Desktop first, usable down to 375 px. Light and dark through the existing `components/theme-provider.tsx`.

## 2.4 Quality floor

Visible keyboard focus; focus moves to the step's `h1` on each route change; touch targets at least 44 px; field errors sit under their field (`data-invalid` on `Field`, `aria-invalid` on the control); `prefers-reduced-motion` respected; the only motion is the stamp on a completed code digit.

# 3. Pages

| Route | Page | States | FR / phase |
| --- | --- | --- | --- |
| `/dev/auth/sign-in` | `SignInPage` | idle, busy, "Wrong email or password", unverified account → verify with a new code, "Password changed" alert, Google placeholder | FR-1 · P2, P8 |
| `/dev/auth/sign-up` | `SignUpPage` | idle, busy, email already registered, password rule | FR-1 · P2 |
| `/dev/auth/verify?email=` | `VerifyEmailPage` | idle, busy, wrong code, expired code, too many tries (input locked), resend cooldown | FR-1 · P2 |
| `/dev/auth/forgot` | `ForgotPasswordPage` | idle, busy, network error | FR-30 · P26 |
| `/dev/auth/reset?email=` | `ResetPasswordPage` | sent notice, busy, wrong / expired / too many tries, resend cooldown, new-password rule | FR-30 · P26 |
| `/dev/auth/refused` | `AccessRefusedPage` | "Ask an admin for access" with Sign out | FR-2 · P4 |
| `/dev/auth/ask` | `AskLandingPage` | admin or member badge, `Empty` state | FR-3 · P2, P4 |

Every page: the "Starting the server…" banner (FR-28 · P3) and the network-error alert.

## 3.1 Flows

```mermaid
flowchart LR
  SI[sign-in] -->|admin or member| ASK[ask]
  SI -->|not on allowlist| RF[refused]
  SI -->|unverified| VE[verify]
  SI --> SU[sign-up]
  SU --> VE
  VE --> ASK
  SI --> FG[forgot]
  FG --> RS[reset]
  RS -->|password changed| SI
  RF -->|sign out| SI
  ASK -->|sign out| SI
```

## 3.2 Copy

| Where | Text |
| --- | --- |
| Sign-in error | Wrong email or password |
| Refused | Ask an admin for access |
| Wake-up banner | Starting the server… |
| Password helper | At least 8 characters |
| Reset notice (top of `/reset`) | A code was sent to **<email>**. Enter it below to set a new password. It expires in 5 minutes. |
| After reset (sign-in alert) | Password changed. Sign in with your new password. |
| Ask empty state | No questions yet. Search and answers arrive once documents are uploaded. |
| Google helper | Coming soon |

Busy labels name the action: "Signing in…", "Creating account…", "Verifying…", "Sending code…", "Changing password…".

The forgot step shows the reset notice for every email, whether or not it has an account, so the form never reveals which emails are registered.

**To confirm:** the 5-minute code lifetime is Better Auth's default `expiresIn` (300 s) from memory; developers must confirm what Neon Auth actually uses before the copy ships.

## 3.3 Rules

- Password: 8 to 128 characters; show/hide toggle; no confirm field on sign-up or reset.
- Codes: 6 digits; paste fills every slot; resend has a cooldown shown as a countdown.
- Sign-in after reset lands with the email prefilled.

# 4. Components

## 4.1 From `@workspace/ui`

| Status | Components |
| --- | --- |
| Installed | `button`, `field`, `input`, `label`, `alert`, `badge`, `separator` |
| To add | `input-otp` (code steps), `input-group` (password toggle), `spinner` (busy buttons), `empty` (Ask page), `popover`, `select`, `toggle-group` (scenario toolbar) |

## 4.2 Auth feature (`features/auth/components/`)

| Component | Job | Built from |
| --- | --- | --- |
| `AuthLayout` | Split screen with a form slot; sets `document.title` | `BrandPanel` |
| `BrandPanel` | Wordmark, one-line promise, index-card art | — |
| `AuthHeading` | `h1` and description; takes focus on route change | — |
| `EmailField` | Email input with field-level error | `Field`, `Input` |
| `PasswordField` | Show/hide toggle and the rule as helper text | `Field`, `InputGroup`, `Button` |
| `CodeField` | 6-digit code as stamped index tabs | `Field`, `InputOTP` |
| `ResendCodeButton` | "Resend code" with countdown | `Button`, `useResendCooldown` |
| `SubmitButton` | Busy label and spinner, disabled while busy | `Button`, `Spinner` |
| `FormAlert` | Form-level error or success | `Alert` |
| `GoogleButton` | "Continue with Google", disabled, "Coming soon" | `Button` |
| `AuthSwitchLink` | Links between sign-in, sign-up, and forgot | `Button` (link variant) |
| `ServerWakingBanner` | "Starting the server…", `role="status"` | — |
| `AppHeader` | Wordmark, email, role badge, Sign out | `Badge`, `Button` |

## 4.3 Mocks (`features/auth/mocks/`)

| Part | Job |
| --- | --- |
| `mockAuthClient` | Same call shapes as the real client (sign in, sign up, verify, send reset code, reset, sign out), answered from the active scenario |
| `fixtures` | Sample users: admin, member, unverified, not allowlisted |
| `scenarioStore` | Active scenario and delay, kept in `sessionStorage` |
| `ScenarioToolbar` | Dev-only popover that picks the scenario and delay |

Scenarios:

| Area | Scenarios |
| --- | --- |
| Sign-in | wrong email or password; unverified; not on allowlist; admin; member |
| Sign-up | email already registered |
| Code steps (verify and reset) | wrong code; expired code; too many tries; resend cooldown |
| Everywhere | server waking (no reply for 3 s, then the banner); network error |
| Delay | none; normal; slow |

## 4.4 Hooks (`features/auth/hooks/`)

| Hook | Job |
| --- | --- |
| `useMockAuth` | Calls `mockAuthClient`, tracks busy and error, navigates on success |
| `useResendCooldown` | Countdown state for `ResendCodeButton` |
| `useMockServerWaking` | Drives `ServerWakingBanner` from the server-waking scenario |
