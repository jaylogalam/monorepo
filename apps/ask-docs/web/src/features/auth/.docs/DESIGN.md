# Auth: Design

The AskDocs way in: sign-in, sign-up, email verification, forgotten and reset password, and the access refusal. Pages use React Hook Form + Zod (`api/schemas.ts`) for forms, `api/auth-actions.ts` for Neon Auth calls, TanStack Query (`api/session.ts`) for `GET /me` and sign-out, and Sonner (`components/ui/sonner.tsx`) for outcome toasts. The Ask page behind sign-in is not part of this feature; `/` renders `src/components/HomePlaceholder.tsx` until it exists.

**Covers:** P2 Email sign-in (FR-1), P3 wake-up banner integration (FR-28), P4 allowlist refusal/role check (FR-2, FR-3), and P26 Password reset (FR-30).  
**Out of scope:** search and answers; "Continue with Google" (P8) until Q21 is resolved.

# 1. Placement and Architecture

Imports flow strictly downward: `src/lib/{auth,api}.ts` → `api/` → `components/` → `pages/` → `routes.tsx` → `index.ts`.

| What | Where |
| --- | --- |
| Feature code | `apps/ask-docs/web/src/features/auth/` |
| App-wide styles & tokens | `apps/ask-docs/web/src/styles/globals.css`, imported in `main.tsx` |
| Toast host & theme wrapper | `apps/ask-docs/web/src/components/ui/sonner.tsx` |
| Routes | `/sign-in`, `/sign-up`, `/verify`, `/forgot`, `/reset`, `/refused` (`authRoutes`), mounted in `App.tsx` with `/` behind `RequireMember` |
| Neon Auth and server clients | `apps/ask-docs/web/src/lib/auth.ts`, `apps/ask-docs/web/src/lib/api.ts` |
| E2E smoke tests | `apps/ask-docs/web/e2e/auth.spec.ts` (`pnpm --filter ask-docs-web test:e2e`, `test:e2e:ui`) |

```text
features/auth/
  .docs/DESIGN.md     this file
  api/
    auth-actions.ts   explicit Neon Auth wrappers & error mapping
    pending-email.ts  sessionStorage fallback ("askdocs:pending-auth-email")
    schemas.ts        Zod v4 schemas and inferred form value types
    session.ts        useAuthSession, useMember (TanStack Query), useSignOut
  components/
    AuthLayout.tsx         2-column desktop split + compact mobile header
    CitationPreview.tsx    sample citation card on the Sign In brand panel
    OtpCodeField.tsx       6-digit InputOTP field with error & locked states
    PasswordField.tsx      password input with Show/Hide toggle (RHF register)
    RedirectIfSignedIn.tsx redirects authenticated users away from /sign-in & /sign-up
    RequireMember.tsx      fail-closed route guard backed by GET /me
    ResendCodeButton.tsx   60s resend cooldown button
  pages/
    SignInPage.tsx, SignUpPage.tsx, VerifyEmailPage.tsx,
    ForgotPasswordPage.tsx, ResetPasswordPage.tsx, AccessRefusedPage.tsx
  routes.tsx          authRoutes route fragment
  index.ts            public exports: SessionUser, useSignOut, RequireMember, authRoutes
```

# 2. Visual Direction: Reading Room

Warm paper (`--background`), slate-blue ink (`--primary`), and Libre Baskerville serif headings with PT Sans body and PT Mono OTP slots. Desktop (`lg:grid-cols-2`) pairs a muted paper brand panel on the left with a centered form column (`max-w-md`) over a faint dot grid (`.auth-dots`) on the right; smaller screens switch to a compact mobile wordmark header.

Form validation errors render inline below each control (`FieldError`). Server and Neon Auth outcomes render via `sonner` in top-right left-accent toast cards (`error`, `warning`, `info`, `success`) matching `web/design/auth-pages.html`.

Each route moves initial keyboard focus to its sole `<h1>` via `PageHeading`, except `/verify`, where `PageHeading` sets `autoFocus={false}` so `OtpCodeField` receives initial focus.

# 3. Pages, Flows, and Rules

| Route | Page | Behavior |
| --- | --- | --- |
| `/sign-in` | `SignInPage` | RHF + `signInSchema`. Unverified email (`EMAIL_NOT_VERIFIED`) sends a fresh verification code and navigates to `/verify`. Redirects signed-in users to `/`. |
| `/sign-up` | `SignUpPage` | RHF + `signUpSchema`. Saves pending email + password in router state (email also persisted in `sessionStorage`), then navigates to `/verify`. |
| `/verify` | `VerifyEmailPage` | RHF + `verifyEmailSchema`. Auto-submits on the 6th digit (with deduplication), starts a 60s resend cooldown, and locks OTP input on `TOO_MANY_ATTEMPTS` until a new code is resent. Signs in automatically if the password is in memory, or sends to `/sign-in`. |
| `/forgot` | `ForgotPasswordPage` | RHF + `forgotPasswordSchema`. Enforces FR-30 anti-enumeration by advancing to `/reset` with `"A code was sent to <email>. It expires in 5 minutes."` for both registered and unregistered emails. |
| `/reset` | `ResetPasswordPage` | RHF + `resetPasswordSchema`. Verifies OTP + sets new password, clears pending email, and navigates to `/sign-in` with a success toast. Locks OTP input on `TOO_MANY_ATTEMPTS` until resent. |
| `/refused` | `AccessRefusedPage` | Shown on `GET /me` `403`. Displays the signed-in email and a Sign out button. |

## Session, Caching, and Fail-Closed Guard

- `lib/auth.ts` caches the session JWT in memory until 30s before its decoded `exp` claim (60s fallback TTL) with single-flight promise deduplication (`inFlightJwt`).
- `lib/api.ts` retries a `401` response once after `clearJwtCache()` + `getJwt({ forceRefresh: true })`; if still `401`, it clears cached state, signs out, and redirects to `/sign-in`.
- `RequireMember` fails closed: unauthenticated visits redirect to `/sign-in`, `403` redirects to `/refused`, transient errors show a Retry / Sign out card (with retries disabled in `useMember` for `401`/`403`), and `useSignOut` clears the JWT cache, pending email, and `QueryClient` cache.
