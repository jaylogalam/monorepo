# SaaS Starter: Product Requirements Document

# 1. Overview

## 1.1 Summary

SaaS Starter is a reusable multi-tenant web application template for building subscription SaaS products. It ships with authentication, organizations, role-based access control, and tiered billing wired around a removable Projects demo module, so a developer can copy it and focus immediately on a new product idea.

## 1.2 Problem

Starting a new SaaS idea means rebuilding the same foundational plumbing before writing any product-specific feature.

- Wiring authentication, email verification, and password resets from scratch delays validating the core idea.
- Retrofitting multi-tenant data isolation and role-based access control onto an existing app is error-prone and expensive.
- Handling subscription checkouts, webhooks, failed renewals, and over-limit downgrades introduces subtle edge cases that break billing state.

As a result, new ideas stall in boilerplate setup or ship with fragile access and billing gaps.

## 1.3 Solution

The owner creates an organization, configures its name and URL slug, invites teammates, manages all member roles, and controls the organization's paid subscription. The app redirects owners to hosted checkout and billing management, syncs plan status automatically, and blocks demoting or leaving as the sole remaining owner.

The admin edits organization settings, invites and removes members or viewers, and manages the organization's projects. The app prevents admins from changing owners, touching billing, or inviting members past the plan limit.

The member switches between organizations they belong to, creates and updates projects within the active organization, and views the member roster and plan summary. When the organization hits its project limit or is soft-locked after a downgrade, the app blocks new creation and explains that an upgrade is needed.

The viewer browses projects and views the member roster and plan summary inside organizations they belong to. Any attempt to create, edit, delete, or open admin and billing screens is hidden in the interface and refused by the server.

The operator configures environment credentials, connects the database, email, and payment providers, and copies the template into new app folders when starting a product. The app runs on free tiers in sandbox mode so the operator can verify every flow end-to-end at no monthly cost.

## 1.4 Users

| Role | Who | Can |
| --- | --- | --- |
| Owner | A user who creates an organization or is promoted to Owner. | Everything an Admin can, plus manage billing, invite or manage Admins and Owners, and switch plans. |
| Admin | A teammate delegated workspace administration by an Owner. | Edit organization name and slug, invite or remove Members and Viewers, switch Member and Viewer roles, and manage projects. |
| Member | A regular teammate working inside an organization. | Create, edit, archive, and delete projects; view members and plan summary; leave the organization. |
| Viewer | A read-only stakeholder inside an organization. | View projects, the member list, and plan summary; leave the organization. |
| Operator | The developer who deploys, configures, and copies the template for new ideas. | Configure providers, manage environment settings, deploy releases, and replace the demo Projects module. |

## 1.5 Scenarios

1. A founder signs up with email and password, verifies their email, creates an organization named "Acme" (`acme`), and lands on `/acme/projects` on the Free plan.
2. The owner invites a teammate as Member; the teammate clicks the emailed link, registers with that exact email without a second verification step, and joins Acme immediately.
3. The owner upgrades Acme to Pro via hosted checkout; the billing page confirms the subscription and raises the organization's limits to 15 members and 100 projects.
4. After cancelling Pro and reverting to Free while holding 12 projects, Acme keeps all 12 projects intact, while creating a 13th project is blocked until the count drops below 5 or the owner upgrades.
5. A viewer tries to create a project or open another organization's URL (`/other-org/projects`); the app refuses the action and returns no data from the other organization.

## 1.6 Goals

| ID | Goal |
| --- | --- |
| G-1 | Users sign up, verify their email, and switch across multiple organizations effortlessly. |
| G-2 | Owners and admins control workspace membership and permissions with clear role boundaries. |
| G-3 | Organization data stays strictly isolated so no member ever sees another tenant's records. |
| G-4 | Owners upgrade, manage, and cancel organization subscriptions while plan limits stay accurately enforced. |
| G-5 | Developers copy the starter and replace the demo module without rebuilding SaaS plumbing. |

## 1.7 Non-goals

Never planned:

- Collecting raw credit card numbers or building custom PCI checkout forms; delegated to Stripe.
- Building an in-app tax calculation or multi-currency engine; handled externally when needed.
- Database-per-tenant sharding; all organizations share one relational database with strict tenant scoping.
- Real product-specific business logic inside the starter template beyond the removable Projects module.

# 2. Project Scope

## 2.1 In Scope

1. Users: self-serve public accounts able to belong to multiple organizations with one role per organization.
2. Plans and limits: config-driven freemium tiers — Free ($0, up to 3 members and 5 projects), Pro ($19/month or $190/year, up to 15 members and 100 projects), and Team ($49/month or $490/year, unlimited members and projects).
3. Demo resource: one isolated Projects module (name, optional description, active or archived status) used to verify tenant isolation, RBAC, and plan limits before being replaced.
4. Scale: demo and starter verification scale of little to no live traffic (up to about 20 organizations, 50 users, and 500 projects) within free-tier provider limits.
5. Platforms: responsive web interface working on desktop and mobile viewports down to 360 px in current Chrome, Firefox, Safari, and Edge.

## 2.2 Out of Scope

Deferred to a later release:

1. Google OAuth, other social logins, magic links, SAML/SSO, and multi-factor authentication (MFA/2FA).
2. Organization deletion and self-serve user account deletion.
3. Time-limited free trials, per-seat pricing, usage-based or credit billing, and one-time purchases.
4. Tenant-defined custom roles or per-resource permission overrides.
5. An in-app Platform Superadmin console for cross-tenant inspection, suspension, or user impersonation.
6. An in-app Audit Log page showing browsable history of membership, role, and billing changes.
7. Custom tenant subdomains (`<slug>.app.com`) and automatic redirects from renamed organization slugs.

## 2.3 Constraints

1. Cost: development and demo deployments run on $0 free tiers with payment processing in sandbox mode.
2. Stack: the web app uses React, Vite, Tailwind CSS, and shadcn/ui in this monorepo; the server uses Express (TypeScript).
3. Services: Neon (PostgreSQL free tier), Better Auth (self-hosted inside the Express server), Stripe (test/sandbox mode), Resend (free tier: 100 emails/day, 3,000/month), Vercel (web app), and Render (server).
4. Hosting: the Render free-tier server sleeps after 15 minutes without requests and takes about 1 minute to wake; billing webhooks must tolerate initial cold-start retries.
5. Reuse: the template lives as a standalone runnable app in `apps/saas` that the operator copies into `apps/<new-app>` and customizes by replacing the Projects module.

## 2.4 Assumptions

1. Resend's free tier stays near 100 emails a day and 3,000 a month. If wrong: email verification, password reset, and invite delivery (Constraints 3) require another transactional email provider.
2. Stripe's sandbox retry schedule redelivers webhooks that time out during a Render cold start. If wrong: demo hosting (Constraints 4) needs an always-on server tier or manual billing sync trigger.
3. Copying `apps/saas` into a new app folder requires changing only app metadata, plan config, and the demo Projects module (In Scope 3). If wrong: core SaaS modules need stricter boundaries before reuse (Constraints 5).
4. Each user holds at most one role per organization (In Scope 1). If wrong: role hierarchy checks and member management require multi-role permission resolution.

# 3. Project Requirements

## 3.1 Functional Requirements

| ID | Section | Requirement |
| --- | --- | --- |
| FR-1 | Access | The user can register with email and password; duplicate emails or weak passwords are rejected with a clear message. |
| FR-2 | Access | After registering directly, the app sends a verification email and holds the user on a verify-email screen with a resend button until verified. |
| FR-3 | Access | The user can sign in with email and password; invalid credentials show "Wrong email or password". |
| FR-4 | Access | The user can request a password-reset email and set a new password; the request reveals nothing about whether the email exists. |
| FR-5 | Access | The user can sign out from any page; their session ends immediately and subsequent requests require signing in again. |
| FR-6 | Organizations | A verified user with no organizations lands on an onboarding screen to create an organization with a name and unique URL slug. |
| FR-7 | Organizations | The user can belong to multiple organizations and switch between them from the workspace switcher; the active slug appears in the URL. |
| FR-8 | Organizations | The user can create up to 2 Free-plan organizations as owner; creating a third Free organization is blocked with a limit notice. |
| FR-9 | Organizations | Organization slugs must use 3 to 48 lowercase letters, digits, or hyphens and be globally unique; invalid or taken slugs are rejected. |
| FR-10 | Organizations | An Owner or Admin can edit the organization's name and slug; renaming the slug updates the URL immediately without redirecting old links. |
| FR-11 | Organizations | A user removed from or leaving their last organization returns to the onboarding screen showing any pending invites and organization creation. |
| FR-12 | Invitations | Owners can invite Admins, Members, or Viewers by email, and Admins can invite Members or Viewers; duplicate active or pending emails are rejected. |
| FR-13 | Invitations | Sending an invite checks the plan member cap across active members plus pending invites; exceeding the cap blocks the invite with an upgrade prompt. |
| FR-14 | Invitations | Each invite emails a single-use link valid for 7 days; expired, revoked, or already-used links are rejected with the reason. |
| FR-15 | Invitations | Only a user matching the invited email can accept an invite; signing in or registering with another email is refused. |
| FR-16 | Invitations | A new user registering through a valid invite link has their email verified automatically and lands directly in the invited organization. |
| FR-17 | Invitations | Owners and Admins can view, resend, and revoke pending invites; revoking an invite frees its seat against the plan member cap immediately. |
| FR-18 | Roles | Every organization uses 4 fixed roles (Owner, Admin, Member, Viewer), and the app hides actions and pages a user's role cannot perform. |
| FR-19 | Roles | Owners can change any member's role and remove any member; Admins can switch Member and Viewer roles and remove only Members or Viewers. |
| FR-20 | Roles | Any member can leave an organization voluntarily, except the sole remaining Owner, who cannot leave or be demoted until another Owner exists. |
| FR-21 | Roles | Removing a member or changing their role takes effect on their next request; removed users lose access to the organization immediately. |
| FR-22 | Roles | Every organization-scoped view and action checks active membership and role; non-members requesting another organization's URL or resource receive no data. |
| FR-23 | Billing | Every member can view the organization's current plan and usage counts (members and projects); only Owners can start checkout or open billing management. |
| FR-24 | Billing | New organizations start on the Free plan; Owners can subscribe to Pro or Team on monthly or annual billing via hosted checkout. |
| FR-25 | Billing | After checkout returns before payment confirmation arrives, the Billing page shows "Confirming your subscription…" and refreshes until synced, or prompts refresh after 15 s. |
| FR-26 | Billing | Owners can open the hosted billing portal to update payment methods, switch plans or intervals, view invoices, and cancel; non-owners are refused. |
| FR-27 | Billing | Cancelling a paid plan keeps paid limits until the billing period ends, then reverts the organization to Free automatically. |
| FR-28 | Billing | When a downgrade leaves an organization above plan limits, existing members and projects remain intact, while adding new ones is blocked until under limit. |
| FR-29 | Billing | When a renewal payment fails, the app shows a past-due banner (with a billing link for Owners) and reverts to Free once marked unpaid. |
| FR-30 | Projects | All organization members can view the organization's projects with name, description, and status (active or archived); other organizations' projects are never shown. |
| FR-31 | Projects | Owners, Admins, and Members can create, edit, archive, and delete any project in their organization; Viewers cannot perform write actions. |
| FR-32 | Projects | Creating a project enforces the organization's plan limit across both active and archived projects; exceeding the limit blocks creation with an upgrade prompt. |
| FR-33 | Availability | When a request gets no response within 3 s because the server is asleep, the app shows "Starting the server…" and retries once awake. |

## 3.2 Non-functional Requirements

| ID | Section | Requirement |
| --- | --- | --- |
| NFR-1 | Performance | On an awake server, 95% of standard page loads and organization actions respond within 1 s, measured in automated tests. |
| NFR-2 | Availability | A sleeping server answers its first request within 90 s, measured from cold-start wake-up checks. |
| NFR-3 | Security | Every protected request verifies an active session, organization membership, and role permission; unauthorized or cross-tenant requests return no tenant data. |
| NFR-4 | Security | Every incoming billing webhook verifies its cryptographic signature before processing, rejecting forged or tampered payloads. |
| NFR-5 | Reliability | Billing webhook handling is idempotent, so duplicate or out-of-order deliveries never corrupt an organization's plan or status. |
| NFR-6 | Privacy | Application logs never record passwords, session tokens, invite tokens, password-reset tokens, or payment details, verified by test log inspection. |
| NFR-7 | Usability | Every page works on desktop and mobile viewports down to 360 px width without horizontal overflow, verified in browser tests. |
| NFR-8 | Cost | Running the starter app in development and demo mode costs $0 a month, verified on each provider's billing dashboard. |
| NFR-9 | Maintainability | The demo Projects feature stays isolated from auth, tenancy, RBAC, and billing so it can be removed cleanly when starting a real product. |
| NFR-10 | Maintainability | Every pull request changing the app passes lint, type checks, and automated tests (including tenant isolation, RBAC, and billing webhooks) in CI. |

## 3.3 Goal Coverage

Each goal is met when its requirements are done.

| Goal | Met when | Requirements |
| --- | --- | --- |
| G-1 Accounts and workspaces | Verified users manage sessions and move cleanly across multiple organizations. | FR-1 to FR-11, FR-33, NFR-1, NFR-2, NFR-7 |
| G-2 Membership and RBAC | Owners and admins invite teammates and enforce fixed role boundaries safely. | FR-12 to FR-21, NFR-3 |
| G-3 Tenant isolation | Non-members never observe or modify another organization's data. | FR-22, FR-30, FR-31, NFR-3, NFR-6 |
| G-4 Subscriptions and quotas | Owners manage paid plans and limits stay synced across upgrades, cancellations, and failures. | FR-8, FR-13, FR-23 to FR-29, FR-32, NFR-4, NFR-5 |
| G-5 Reusable starter | The operator copies the app and swaps the demo module on free-tier infrastructure. | FR-30 to FR-32, NFR-8 to NFR-10 |

# 4. Main Flows

## 4.1 Registration, verification, and onboarding

```mermaid
sequenceDiagram
  participant W as Web app
  participant S as Server
  participant P as Postgres
  participant E as Resend
  W->>S: register with email and password
  alt email exists or password weak
    S-->>W: reject with reason
  else valid registration
    S->>P: create unverified user
    S->>E: send verification email
    S-->>W: show verify-email screen
    W->>S: open verification link
    S->>P: mark email verified
    W->>S: create first organization
    alt slug invalid or taken
      S-->>W: reject with reason
    else valid organization
      S->>P: save org and Owner membership
      S-->>W: redirect to org workspace
    end
  end
```

Covers: FR-1, FR-2, FR-6, FR-8, FR-9.

## 4.2 Organization invitation and acceptance

```mermaid
flowchart TD
  I[Owner or Admin sends invite] --> P{Role allowed and under member cap}
  P -. denied or cap full .-> B[Reject with reason or upgrade prompt]
  P --> D{Email already member or pending}
  D -. duplicate .-> R[Reject duplicate invite]
  D --> C[Save 7-day token and email invite]
  C --> O[Invitee opens invite link]
  O --> V{Link valid and not expired}
  V -. expired or revoked .-> E[Show invite error]
  V --> M{Signed in or registers with invited email}
  M -. email mismatch .-> X[Refuse acceptance]
  M --> J[Auto-verify if new and add membership]
```

Covers: FR-12 to FR-17, FR-19.

## 4.3 Subscription upgrade and webhook sync

```mermaid
sequenceDiagram
  participant W as Web app
  participant S as Server
  participant P as Postgres
  participant T as Stripe
  W->>S: start plan checkout as Owner
  alt caller is not Owner
    S-->>W: refuse access
  else caller is Owner
    S->>T: create checkout session
    T-->>W: hosted checkout page
    W->>T: complete payment
    T-->>W: return to Billing page
    W->>S: check subscription status
    alt webhook not processed yet
      S-->>W: show "Confirming your subscription…"
    end
    T->>S: deliver subscription webhook
    alt invalid signature
      S-->>T: reject payload
    else valid signature
      S->>P: upsert plan status idempotently
      S-->>W: show active paid plan
    end
  end
```

Covers: FR-23 to FR-29, NFR-4, NFR-5.

## 4.4 Tenant-scoped action and quota check

```mermaid
flowchart TD
  A[User submits org action] --> U{Valid verified session}
  U -. unauthenticated .-> L[Redirect to sign in]
  U --> M{Active member of target org}
  M -. not a member .-> F[Refuse with no tenant data]
  M --> R{Role permits action}
  R -. forbidden role .-> D[Refuse action]
  R --> Q{Within plan quota if creating}
  Q -. over limit or soft-locked .-> G[Block and prompt upgrade]
  Q --> K[Apply change within org scope]
```

Covers: FR-18, FR-21, FR-22, FR-28, FR-30 to FR-32, NFR-3.

## 4.5 Waking the server

```mermaid
sequenceDiagram
  participant W as Web app
  participant S as Server
  W->>S: send request
  alt no response within 3 s
    W->>W: show "Starting the server…"
    W->>S: poll health until ready
  end
  S-->>W: return response
  W->>W: hide banner and finish request
```

Covers: FR-33, NFR-2.

# 5. Glossary

| Term | Meaning |
| --- | --- |
| Organization | A tenant workspace with its own URL slug, members, subscription, and projects. |
| Slug | The unique lowercase URL identifier for an organization, used in `/<org-slug>/...` paths. |
| Membership | The link tying one user to one organization with a single assigned role. |
| Role | A fixed permission level (Owner, Admin, Member, or Viewer) within an organization. |
| Soft-lock | A post-downgrade state where existing members and projects remain intact, but creating new ones is blocked until usage fits the active plan. |
| Past-due | A subscription state where renewal payment failed and Stripe is retrying before marking it unpaid. |
| Demo module | The isolated Projects feature included to verify tenancy, RBAC, and quotas before being replaced by a real product. |
| Sandbox mode | Stripe's test environment where checkouts, portals, and webhooks run without real money. |

# 6. Revision History

| Version | Date       | Change        | Affects | Reason |
| ------- | ---------- | ------------- | ------- | ------ |
| 1.0     | 2026-12-21 | Initial plan. | All     | —      |
