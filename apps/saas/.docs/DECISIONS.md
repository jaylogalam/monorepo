# SaaS Starter: Decisions Log

Record of product, scope, and technical decisions made for `apps/saas`. Append new entries under the current version instead of deleting earlier ones.

## v1.0

### D-1 — Template reuse and demo module (`Structure`)

- **Choice:** Runnable app in `apps/saas` copied into `apps/<new-app>`, with one removable Projects demo module.
- **Alternatives:** Empty shell dashboard; shared internal runtime package.
- **Reason:** Lets tenant isolation, RBAC, and billing quotas be verified end-to-end before a real product idea exists.

### D-2 — User-to-organization relationship (`Tenancy`)

- **Choice:** Many-to-many (users can belong to multiple organizations with a workspace switcher).
- **Alternatives:** Single organization per user.
- **Reason:** Supports B2B teams, consultants, and agencies without rework later.

### D-3 — Sign-up model (`Access`)

- **Choice:** Self-serve public registration.
- **Alternatives:** Invite-only or operator allowlist.
- **Reason:** Standard baseline for reusable SaaS products.

### D-4 — Authentication methods (`Access`)

- **Choice:** Email and password with email verification and password reset only in v1.
- **Alternatives:** Add Google OAuth, GitHub OAuth, magic links, MFA, or SSO in v1.
- **Reason:** Keeps v1 auth lean; Google OAuth and other methods deferred to next iteration.

### D-5 — Onboarding and free org cap (`Tenancy`)

- **Choice:** Explicit "Create organization" onboarding (skipped on invite sign-up), max 2 Free organizations owned per user.
- **Alternatives:** Auto-create personal workspace on sign-up; 3+ or unlimited free orgs.
- **Reason:** Avoids unwanted empty workspaces for invited teammates and caps free-tier abuse.

### D-6 — Workspace URL scoping (`Tenancy`)

- **Choice:** Path-based `/<org-slug>/...` URLs with globally unique slugs (3–48 chars); no old-slug redirects in v1.
- **Alternatives:** Session/cookie-only active org; subdomain tenancy (`<slug>.app.com`).
- **Reason:** Works on localhost and Vercel free tier without wildcard DNS and prevents cross-tab tenant mix-ups.

### D-7 — Role model (`RBAC`)

- **Choice:** 4 fixed built-in organization roles (`Owner`, `Admin`, `Member`, `Viewer`) backed by explicit permissions in code.
- **Alternatives:** Tenant-configurable custom roles in the UI.
- **Reason:** Covers common SaaS access levels without custom role builder complexity.

### D-8 — Role hierarchy and ownership (`RBAC`)

- **Choice:** Multiple Owners allowed with a last-Owner guard; Owners manage all roles, Admins manage Members and Viewers only.
- **Alternatives:** Strictly 1 Owner per org; Admins allowed to promote to Admin.
- **Reason:** Keeps invite, role-change, and removal permissions symmetric and prevents privilege escalation or orphaned orgs.

### D-9 — Invite lifecycle and verification (`Invitations`)

- **Choice:** Single-use 7-day emailed invite links; exact-email match required; invite sign-up auto-verifies email; member cap counts active + pending invites.
- **Alternatives:** Reusable invite codes; double verification after invite sign-up; counting active members only.
- **Reason:** Closes forwarding, duplicate-email, and seat-cap bypass loopholes while avoiding double-email friction.

### D-10 — Cross-tenant platform admin (`RBAC`)

- **Choice:** Tenant-level roles only in v1; operator uses provider dashboards and env config.
- **Alternatives:** In-app Platform Superadmin console in v1.
- **Reason:** Keeps v1 focused; platform admin UI deferred until live multi-tenant operations need it.

### D-11 — Monetization model (`Billing`)

- **Choice:** Organization-level freemium tiered subscriptions: Free ($0: 3 members, 5 projects), Pro ($19/mo or $190/yr: 15 members, 100 projects), Team ($49/mo or $490/yr: unlimited).
- **Alternatives:** Free trials, per-seat billing, usage/credits billing, or one-time purchases.
- **Reason:** Tests upgrades, downgrades, and quota gating immediately without trial-expiry or seat-proration complexity.

### D-12 — Payment provider and UI (`Billing`)

- **Choice:** Stripe (sandbox/test mode) with Stripe Checkout and Stripe Customer Portal.
- **Alternatives:** Merchant of Record (Polar, Paddle, Lemon Squeezy); custom in-app payment forms.
- **Reason:** Broadest ecosystem and easiest sandbox testing; avoids PCI scope and custom billing UI.

### D-13 — Cancellation, downgrade, and webhook sync (`Billing`)

- **Choice:** Cancel at period end; soft-lock on over-limit downgrade (no auto-deletion); past-due banner during retries; Checkout return sync indicator; verified idempotent webhooks.
- **Alternatives:** Immediate cancellation; auto-deleting over-limit data; blocking Checkout until webhook arrives.
- **Reason:** Prevents destructive data loss and handles async webhook latency or cold starts cleanly.

### D-14 — Placeholder resource behavior (`Demo`)

- **Choice:** Isolated Projects module (name, description, active/archived), org-shared for Member+, read-only for Viewer; active and archived both count toward quota.
- **Alternatives:** Tasks, Notes, or API Keys; creator-only edit permissions; excluding archived items from quota.
- **Reason:** Simple vertical slice that prevents quota gaming via archiving and is easy to delete/replace.

### D-15 — Org and account deletion (`Lifecycle`)

- **Choice:** No organization deletion or self-serve account deletion in v1.
- **Alternatives:** Ship org deletion and self-serve account deletion in v1.
- **Reason:** Deferred to next iteration to keep v1 scope minimal.

### D-16 — Tenant isolation and audit log (`Security`)

- **Choice:** Strict cross-tenant isolation enforced on every org-scoped request; defer in-app Audit Log UI.
- **Alternatives:** Include an in-app Audit Log page in v1.
- **Reason:** Isolation is mandatory from day one; browsable audit history can be added when a product needs it.

### D-17 — Tech stack and free-tier services (`Stack`)

- **Choice:** $0 free-tier target: React + Vite + Tailwind + shadcn/ui (Vercel), Express TypeScript + Better Auth (Render with wake-up UX), Neon Postgres, Resend, Stripe sandbox.
- **Alternatives:** FastAPI (Python, uv) backend; paid always-on hosting from day one.
- **Reason:** Keeps the entire app in TypeScript, shares Zod schemas across web and server, and pairs natively with Better Auth at $0/month.

### D-18 — Scale and platforms (`Scope`)

- **Choice:** Demo/starter scale (little to no live users: ~20 orgs, ~50 users, ~500 projects); responsive web down to 360 px.
- **Alternatives:** Production-scale targets; desktop-only layout.
- **Reason:** Matches actual starter/demo usage without over-engineering infrastructure.

## Deferred to Next Iteration

Items intentionally deferred from v1 (tracked in `PRD.md` Section 2.2):

- Google OAuth, other social logins, magic links, SAML/SSO, and MFA/2FA (D-4)
- Organization deletion and self-serve user account deletion (D-15)
- Free trials, per-seat pricing, usage-based/credit billing, and one-time purchases (D-11)
- Tenant-defined custom roles and per-resource permission overrides (D-7)
- In-app Platform Superadmin console (D-10)
- In-app Audit Log UI (D-16)
- Custom tenant subdomains and old-slug redirects (D-6)
