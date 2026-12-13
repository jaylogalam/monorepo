# Auth: Design

The AskDocs way in: sign-in, sign-up, email verification, forgotten and reset password, and the access refusal. Pages talk only to `api/`, which calls Neon Auth for accounts and codes and the server's `GET /me` for the allowlist. The Ask page behind sign-in is not part of this feature; `/` shows `src/components/HomePlaceholder.tsx` until it exists.

**Covers:** P2 Email sign-in (FR-1), with the neighbouring auth screens from P3 (FR-28), P4 (FR-2, FR-3), P8 (FR-1, Google placeholder), and the new P26 Password reset (FR-30).  
**Out of scope:** search and answers; Google sign-in until Q21 is answered.

# 1. Placement

| What | Where |
| --- | --- |
| Feature code | `apps/ask-docs/web/src/features/auth/` |
| App-wide styles | `apps/ask-docs/web/src/styles/globals.css`, imported in `main.tsx`: Tailwind setup, tokens, fonts, radii, shadcn component overrides |
| Routes | `/sign-in`, `/sign-up`, `/verify`, `/forgot`, `/reset`, `/refused` (`authRoutes`), mounted in `App.tsx` with `/` behind `RequireMember` |
| shadcn components | `apps/ask-docs/web/src/components/ui/`, added with `pnpm dlx shadcn@latest add <name> -c apps/ask-docs/web` |
| Neon Auth and server clients | `apps/ask-docs/web/src/lib/auth.ts`, `apps/ask-docs/web/src/lib/api.ts` |

```
features/auth/
  .docs/DESIGN.md     this file
  pages/              one file per screen; interface text and route paths are written inline
  components/         auth-only components
  api/                one file per Neon Auth or server call, exported through api/index.ts
  hooks/              one file per hook, exported through hooks/index.ts
  types/              one file per type, exported through types/index.ts
  routes.tsx          the auth route elements
  index.ts            public exports: authRoutes, RequireMember, useSignOut, SessionUser
```

# 2. Visual direction: reading room

Warm paper, slate-blue ink, serif headings. A split screen: a quiet paper-toned brand panel on the left (hidden below `lg`, replaced by a compact wordmark header), the form on a faint dot grid on the right. Form-level messages are top-right toasts with a coloured left edge.

## 2.1 Color

Tokens are the shadcn variables in `globals.css` (`:root` and `.dark`), mapped to Tailwind colours in `@theme inline`. Components use semantic classes only (`bg-primary`, `text-muted-foreground`), never raw values. Source of truth is the approved Stitch export in `web/design/`: `auth-pages.html` (every screen) and `style-and-components.html` (tokens and components).

| Name | Light | Dark | Role |
| --- | --- | --- | --- |
| Paper | `#FAF8F5` | `#111317` | `--background` |
| Panel | `#F4F1EA` | `#181A1F` | `--accent`, brand panel |
| Surface | `#FFFFFF` | `#0C0E11` | `--card`, inputs |
| Slate blue | `#3B5F7D` | `#A6CAED` | `--primary`, `--ring` |
| Ink | `#1A1C1F` | `#E6E4DF` | `--foreground` |
| Secondary ink | `#4A4E54` | `#B8BCC4` | `--muted-foreground` |
| Rule | `#D4CFC4` | `#32353D` | `--border`, `--input` |
| Clay | `#984636` | `#FFB4A5` | `--destructive` |
| Green / Amber | `#166534` / `#92400E` | `#86EFAC` / `#FBBA73` | `--success`, `--warning` (toasts) |

## 2.2 Type

| Role | Typeface | Package |
| --- | --- | --- |
| Headings, wordmark | Libre Baskerville 400, 700 | `@fontsource/libre-baskerville` |
| Body, labels, controls | PT Sans | `@fontsource/pt-sans` |
| Code digits | PT Mono | `@fontsource/pt-mono` |

Base size 16 px, body line-height 1.5, sentence case throughout, no all-caps labels, lines under 80 characters.

## 2.3 Component overrides

The shadcn components in `src/components/ui/` are kept as the CLI installs them, so they can be updated with `shadcn add`. `globals.css` restyles them for AskDocs through the radius scale in `@theme inline` and unlayered `[data-slot]` rules, which beat the generated utilities:

| Rule | Effect |
| --- | --- |
| `--radius-4xl`, `--radius-3xl` → 8 px; `--radius-2xl` → 10 px; `--radius-xl` → 12 px (in `@theme inline`) | Replaces the pill radii on buttons, inputs, selects, alerts |
| `[data-slot="button"]` | Primary hover uses `--primary-container`; destructive is solid (`--destructive` on `--on-destructive`) |
| `input`, `textarea`, `select-trigger`, `input-group` | White (`--card`) fill, `--input` border, 40 px high, 1 px focus ring, clay border when invalid |
| `badge` | Plain mono uppercase text, no pill; the caller sets the colour (not installed yet; the rule applies once it is) |
| `card` | Flat, 1 px border, no shadow (not installed yet; the rule applies once it is) |

Every token has a utility (`text-success`, `border-l-warning`, `bg-primary-container`); a new token needs its `--color-*` line in `@theme inline`.

## 2.4 Layout

```
≥ 1024 px                                  < 1024 px
┌───────────────────┬──────────────────┐   ┌────────────────────┐
│ BrandPanel        │ PageHeading      │   │ wordmark + tagline │
│  wordmark         │ form fields      │   │ PageHeading        │
│  promise          │ SubmitButton     │   │ form fields        │
│  per-page line    │ Divider, Google  │   │ SubmitButton       │
│  footer note      │ AuthPrompt       │   │ AuthPrompt         │
└───────────────────┴──────────────────┘   └────────────────────┘
```

Form column centred on a dot grid (`.auth-dots`), max width 28 rem. Desktop first, usable down to 375 px. Light and dark through the existing `components/theme-provider.tsx`.

## 2.5 Quality floor

Visible keyboard focus; focus moves to the step's `h1` on each route change; field errors sit under their field (`data-invalid` on `Field`, `aria-invalid` on the control); form-level messages are toasts in an `aria-live` region (`role="alert"` for errors) with a dismiss button; `prefers-reduced-motion` respected.

# 3. Pages

| Route | Page | States | FR / phase |
| --- | --- | --- | --- |
| `/sign-in` | `SignInPage` | idle, busy, "Wrong email or password", unverified account → verify with a new code, "Password changed" and "Email verified" success toasts, Google placeholder | FR-1 · P2, P8 |
| `/sign-up` | `SignUpPage` | idle, busy, email already registered, password rule | FR-1 · P2 |
| `/verify?email=` | `VerifyEmailPage` | idle, busy, wrong code, expired code, too many tries (input locked), resend cooldown | FR-1 · P2 |
| `/forgot` | `ForgotPasswordPage` | idle, busy, network error | FR-30 · P26 |
| `/reset?email=` | `ResetPasswordPage` | sent notice, busy, wrong / expired / too many tries, resend cooldown, new-password rule | FR-30 · P26 |
| `/refused?email=` | `AccessRefusedPage` | "Ask an admin for access" with Sign out | FR-2 · P4 |

Every page: the "Starting the server…" banner (FR-28 · P3, rendered by `App.tsx` from `useServerWaking`) and the network-error toast. After Neon Auth signs the user in, `GET /me` decides the next page: 200 → `/`, 403 → `/refused`. `/` itself runs the same check through `RequireMember`, so a signed-out visit goes to `/sign-in` and a refused one to `/refused`.

The verify step signs in with the password from sign-up (or from a sign-in that hit an unverified email), kept in memory only. After a reload it is gone, so a verified code returns to `/sign-in` with the email prefilled and "Email verified. Sign in to continue."

## 3.1 Flows

```mermaid
flowchart LR
  SI[sign-in] -->|GET /me 200| APP["/ (HomePlaceholder)"]
  SI -->|GET /me 403| RF[refused]
  SI -->|unverified| VE[verify]
  SI --> SU[sign-up]
  SU --> VE
  VE -->|password in memory| APP
  VE -->|after a reload| SI
  SI --> FG[forgot]
  FG --> RS[reset]
  RS -->|password changed| SI
  RF -->|sign out| SI
```

## 3.2 Copy

| Where | Text |
| --- | --- |
| Sign-in error | Wrong email or password |
| Refused | Ask an admin for access; shows the signed-in email, passed as `?email=` |
| Wake-up banner | Starting the server… |
| Password helper | At least 8 characters |
| Reset notice (toast on `/reset`) | A code was sent to <email>. It expires in 5 minutes. |
| After reset (sign-in alert) | Password changed. Sign in with your new password. |
| After a verified code without the password (sign-in alert) | Email verified. Sign in to continue. |
| Unexpected failure | Something went wrong. Try again in a moment. |

Busy labels name the action: "Signing in…", "Creating account…", "Verifying…", "Sending code…", "Changing password…". Headings: "Sign in", "Create account", "Check your email", "Forgot password?", "Reset password".

The forgot step shows the reset notice for every email, whether or not it has an account, so the form never reveals which emails are registered.

**To confirm:** the 5-minute code lifetime is Better Auth's default `expiresIn` (300 s) from memory; developers must confirm what Neon Auth actually uses before the copy ships.

## 3.3 Rules

- Password: 8 to 128 characters; show/hide toggle; no confirm field on sign-up or reset.
- Codes: 6 digits; paste fills every slot; resend shows "Resend code in m:ss" until the cooldown ends.
- Sign-in after reset lands with the email prefilled.

# 4. Components

## 4.1 From `src/components/ui/` (shadcn)

| Status | Components |
| --- | --- |
| Used | `button`, `field`, `input`, `label`, `input-otp` (code steps), `input-group` (password toggle), `spinner` (busy buttons) |

## 4.2 Auth feature (`features/auth/components/`)

App-wide pieces live in `src/components/`: `Wordmark`, `PageHeading` (`h1` and description; takes focus when the page opens), `Divider` ("or" rule between a form and the Google button), `ServerWakingBanner` ("Starting the server…", `role="status"`), and `HomePlaceholder` (the signed-in page at `/` until the Ask page exists).

| Component | Job | Built from |
| --- | --- | --- |
| `AuthLayout` | Split screen with a form slot and a `description` for the brand panel; sets `document.title` | `BrandPanel` |
| `BrandPanel` | Wordmark, promise, per-page line, footer note | — |
| `EmailField` | Email input with field-level error | `Field`, `Input` |
| `PasswordField` | Show/hide toggle, the rule as helper text, optional `labelAside` (sign-in "Forgot password?") | `Field`, `InputGroup`, `Button` |
| `CodeField` | 6-digit code as six digit boxes | `Field`, `InputOTP` |
| `ResendCodeButton` | Countdown text, then a "Resend code" link | `useResendCooldown` |
| `SubmitButton` | Busy label and spinner, disabled while busy | `Button`, `Spinner` |
| `FormAlert`, `Toasts` | Dismissible top-right toast (error, notice, success) and its stack | — |
| `GoogleButton` | "Continue with Google", disabled placeholder | `Button` |
| `AuthSwitchLink`, `AuthPrompt` | Inline link; centred "prompt + link" line | `Link` |
| `RequireMember` | Route guard for signed-in pages: loading, `/sign-in` when signed out, `/refused` when `GET /me` answers 403, else renders its child with the user | `useMember` |

## 4.3 API (`features/auth/api/`)

One file per call, named after the function it exports; hooks import them through `api/index.ts` only. Each call returns a `Result`, never throws.

| File | Calls |
| --- | --- |
| `signIn.ts` | Neon Auth `signIn.email`; "unverified" when the email isn't confirmed (Neon Auth sends a new code) |
| `signUp.ts` | Neon Auth `signUp.email` |
| `verifyEmail.ts` | Neon Auth `emailOtp.verifyEmail` |
| `sendCode.ts` | Neon Auth `emailOtp.sendVerificationOtp`, for email verification or a password reset |
| `resetPassword.ts` | Neon Auth `emailOtp.resetPassword` |
| `signOut.ts` | Neon Auth `signOut` |
| `getMe.ts` | Server `GET /me`: the member with their role, or refused on a 403 |
| `toAuthErrorCode.ts` | Shared by the Neon Auth calls: maps a Neon Auth failure to an `AuthErrorCode` (not exported from `index.ts`) |
| `index.ts` | Re-exports every call |

The Neon Auth calls run through `attempt` from `src/lib/auth.ts`, which turns a returned or thrown Neon Auth error into a `NeonAuthFailure` (also defined there, with `has` and `isNetwork`). `useMember` reads the session straight from `authClient.useSession()` in `src/lib/auth.ts`.

Neon Auth failures map to `AuthErrorCode` by their Better Auth code: `INVALID_EMAIL_OR_PASSWORD` → wrong credentials, `USER_ALREADY_EXISTS` → email taken, `EMAIL_NOT_VERIFIED` → the verify step, `INVALID_OTP` / `OTP_EXPIRED` / `TOO_MANY_ATTEMPTS` → the code errors, a failed fetch → network, anything else → "Something went wrong". Sending a code only ever fails on the network, so the forgot step never reveals which emails have accounts.

## 4.4 Hooks (`features/auth/hooks/`)

One file per hook, named after it; pages and components import them through `hooks/index.ts`. Each form hook returns `busy`, `error`, `formError` (toast) and `codeError` (under the code field) from `useAuthRequest`, plus its action.

| File | Job | Used by |
| --- | --- | --- |
| `useSignIn.ts` | `signIn`: Neon Auth, then `GET /me`; navigates to `/`, `/refused`, or `/verify` | `SignInPage` |
| `useSignUp.ts` | `signUp`: creates the account, remembers the password, goes to `/verify` | `SignUpPage` |
| `useVerifyEmail.ts` | `verify`: confirms the code, then signs in with the remembered password (or back to `/sign-in` after a reload); `resendCode` | `VerifyEmailPage` |
| `useForgotPassword.ts` | `sendResetCode`: emails a reset code, goes to `/reset` | `ForgotPasswordPage` |
| `useResetPassword.ts` | `resetPassword`: sets the new password, back to `/sign-in` with "Password changed"; `resendCode` | `ResetPasswordPage` |
| `useSignOut.ts` | Signs out, forgets the remembered password, goes to `/sign-in` | `AccessRefusedPage`, `HomePlaceholder` |
| `useMember.ts` | The Neon Auth session checked with `GET /me`: loading, signed out, refused, member with role, or error | `RequireMember` |
| `useResendCooldown.ts` | Countdown state | `ResendCodeButton` |
| `useAuthRequest.ts` | Shared busy and error state, and the error messages | the form hooks |
| `useFinishSignIn.ts` | Navigates to the page a sign-in outcome leads to | `useSignIn`, `useVerifyEmail` |
| `signInFlow.ts` | Not a hook: the password kept in memory between sign-up and the code step, sign-in followed by `GET /me`, and verify followed by sign-in | `useSignIn`, `useSignUp`, `useVerifyEmail`, `useSignOut` |
| `index.ts` | Re-exports every hook except the shared ones | — |

## 4.5 Types (`features/auth/types/`)

One file per type, named after it; everything imports types through `types/index.ts`.

| File | Type |
| --- | --- |
| `Role.ts` | `"admin" \| "member"` |
| `SessionUser.ts` | The signed-in member's email and role |
| `AuthErrorCode.ts` | Every failure the pages can show |
| `Result.ts` | What every auth call returns instead of throwing: data, or an `AuthErrorCode` |
| `SignInOutcome.ts` | Where a sign-in leads: signed in, refused, unverified, or verified without the password |
| `CodePurpose.ts` | What an emailed code is for: email verification or a password reset |
| `MeOutcome.ts` | What `GET /me` says: member with role, or refused |
| `MemberState.ts` | What `useMember` returns: loading, signed out, refused, member, or error |
| `index.ts` | Re-exports every type |
