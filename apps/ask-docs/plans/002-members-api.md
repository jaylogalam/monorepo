# 002: Members API

**Status:** draft  
**PRD:** 1.0 (tag `ask-docs/prd-v1.0`)  
**Requirements:** FR-4, FR-5, FR-6 (server side: admin-only endpoints)  
**Phases:** P2 in PHASES.md, outputs 1 to 4 and tests 1 to 6; outputs 5 and 6 (navigation bar, Members page) go in plan 003 (`003-members-page.md`), implemented on the same branch  
**Started:** —  
**Finished:** —

# 1. Goal

An admin lists, adds, removes, promotes, and demotes allowlist entries through admin-only endpoints. A removed user is refused on their next request, and the app always keeps at least one admin.

Done when: as an admin, `POST /members` with `New@X.com` → 201 `new@x.com`, role `member` → that user's `GET /me` → 200 `member` → `PATCH` the user to `admin` → their `GET /members` → 200 → demote them and `DELETE` them → their next `GET /me` → 403 "Ask an admin for access" → the only admin demotes themselves → 409 "There must be at least one admin". All of this runs as pytest against Postgres, locally and in CI.

# 2. Before starting

P1 is done. The `members` table, `current_member`, operator admin seeding, and the pytest setup (fake JWKS, token factory, Postgres) exist. Nothing is blocked: Q19 to Q21 don't touch this plan, and it needs no new service, account, or secret. The plan lives on `dev`; its implementation runs on branch `ask-docs/002-members-api` from `dev`, which also carries plan 003's implementation, built after this one. The plan doesn't deploy: P2 ships to production with plan 003.

# 3. Implementation

A checklist: tick `[x]` when an item is done and verified. When the plan changes or a bug turns up, add new `[ ]` items to the relevant subsection rather than rewriting done items.

## 3.1 Layout

```
apps/ask-docs/server/
  src/ask_docs/
    members.py              # + email normalizing, list/add/remove/set_role, require_admin, errors
    api/members.py          # new: /members router, error mapping
    main.py                 # + include members router; CORS allows PATCH and Content-Type
  tests/
    conftest.py             # + shared DB helpers and a signed-in member factory
    test_me.py              # uses the shared helpers
    test_members.py         # new: P2 tests and edge cases
```

## 3.2 Database

The P1 schema already covers P2, so this plan adds **no migration**. Each invariant has one owner:

| Invariant | Enforced by |
| --- | --- |
| One row per email | `members.email` `UNIQUE` (catches concurrent adds too) |
| Emails stored lowercased | `members_email_lower` check, plus normalizing in `members.normalize_email` |
| Role is `admin` or `member` | `members_role_valid` check, plus `Literal` in the request schema |
| One Neon Auth user per row | `members.user_id` `UNIQUE` |
| At least one admin | `members` module: row locks inside the transaction (3.3) |
| Operator admins stay admins | `seed_admins` upserts them to `admin` at start; the `members` module refuses to demote or remove them (3.3) |
| Removal takes effect at once | Hard `DELETE`; `current_member` reads the row on every request (Design Rule 6.1.4) |

- [ ] Decision noted in ARCHITECTURE.md Design Rules 6.1: the "at least one admin" rule lives in the `members` module, not in a database trigger. Only the API changes roles, and Python is simpler to test and to map to a 409 than a PL/pgSQL constraint trigger.
- [ ] "Signed in" is `user_id IS NOT NULL`, so no new column is needed. It stays true after the first verified sign-in.
- [ ] "Operator" is `email in settings.admin_emails`, worked out per request, so no column is needed and it can't drift from the setting. Taking an email out of `ADMIN_EMAILS` and restarting makes that person a normal admin.

## 3.3 `members` module (`src/ask_docs/members.py`)

Domain functions take an `AsyncSession` and raise domain errors. Only `api/members.py` turns those errors into HTTP responses (Components: `api` does error mapping).

- [ ] Errors: `class MembersError(Exception)` with subclasses `InvalidEmail`, `AlreadyListed`, `MemberNotFound`, `OperatorAdmin`, `LastAdmin`.
- [ ] `normalize_email(raw: str) -> str`: strip, then lowercase; reject with `InvalidEmail` if longer than 254 characters or not matching `^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$`.
  - ASCII only, on purpose: Python's `str.lower()` and Postgres `lower()` disagree on some non-ASCII letters (`İ`), which would trip `members_email_lower` and return 500.
  - `seed_admins` also uses it, so a malformed `ADMIN_EMAILS` entry fails at start with the bad value named, not deep in an insert.
- [ ] `list_members(session) -> list[Member]`, ordered by `email`.
- [ ] `add(session, email) -> Member`: normalize; `INSERT … RETURNING` with role `member`. Catch `IntegrityError` on `members_email_key`, roll back, raise `AlreadyListed`. A unique violation, not a select-then-insert, makes two concurrent adds of one email give one 201 and one 409.
- [ ] `_lock_admins(session) -> set[uuid.UUID]`: `SELECT id FROM members WHERE role = 'admin' FOR UPDATE`. Two admins demoting each other at once is the race: without the lock both see two admins and both commit, leaving none. With it, the second transaction waits, re-reads under READ COMMITTED, sees one admin, and gets `LastAdmin`.
- [ ] `set_role(session, member_id, role, operator_emails) -> Member`:
  - Load the row with `FOR UPDATE`; missing → `MemberNotFound`.
  - Same role → return it unchanged (idempotent 200), operator admins included.
  - Target email in `operator_emails` → `OperatorAdmin`, checked before the last-admin rule.
  - `admin` → `member`: `_lock_admins`; if the target is the only id left → `LastAdmin`.
  - Update, commit, return.
- [ ] `remove(session, member_id, operator_emails) -> None`: load the row with `FOR UPDATE`, missing → `MemberNotFound`; target email in `operator_emails` → `OperatorAdmin`; if it is an admin, run the same `_lock_admins` check; `DELETE`, commit.
- [ ] The last-admin rule stays even though it can't trigger while `ADMIN_EMAILS` is set (seeded operator admins can't be removed). It guards deployments with an empty or emptied `ADMIN_EMAILS`.
- [ ] `require_admin(member = Depends(current_member)) -> Member`: role not `admin` → 403 `{"detail": "Admins only"}`. The detail differs from "Ask an admin for access" on purpose: the web app shows its refusal screen only for that message, and a member who reaches an admin URL must not be sent there.
- [ ] Admins may demote or remove themselves while another admin exists. Their next admin call gets 403 "Admins only", or 403 "Ask an admin for access" after removal.
- [ ] `seed_admins` changes from `ON CONFLICT DO NOTHING` to `ON CONFLICT (email) DO UPDATE SET role = 'admin'`. An email added through the API as `member` and later put in `ADMIN_EMAILS` becomes admin at the next start (FR-3). Design Rule 6.1.3 changes from "written as admin if missing" to "written as admin, or made admin if present".
- [ ] Interface in ARCHITECTURE.md Components becomes `list()`, `add(email)`, `remove(member_id)`, `set_role(member_id, role)`. The current `set_role(user_id, …)` can't work, because a member who hasn't signed in has no `user_id`.

## 3.4 API (`src/ask_docs/api/members.py`)

- [ ] `router = APIRouter(prefix="/members", dependencies=[Depends(require_admin)])`, so no route can skip the admin check. Include it in `main.py`.
- [ ] Schemas:
  - `MemberOut`: `id: str`, `email: str`, `role: Literal["admin", "member"]`, `signed_in: bool`, `operator: bool`, `created_at: datetime`. `operator` lets the Members page hide remove and role controls for operator admins.
  - `AddMember`: `email: str`. It is validated by `normalize_email`, not `EmailStr`, so the 422 carries a plain message and no `email-validator` dependency is added.
  - `SetRole`: `role: Literal["admin", "member"]`. Any other value gets FastAPI's default 422; only a buggy client sends one.
- [ ] Endpoints:

| Method and path | Success | Errors |
| --- | --- | --- |
| `GET /members` | 200 `list[MemberOut]`, ordered by email | — |
| `POST /members` `{"email"}` | 201 `MemberOut`, role `member`, `signed_in` false | 422 "Enter a valid email address"; 409 "Already on the allowlist" |
| `PATCH /members/{id}` `{"role"}` | 200 `MemberOut` | 404 "Member not found"; 409 "This admin is set by the operator"; 409 "There must be at least one admin"; 422 bad role or id |
| `DELETE /members/{id}` | 204, no body | 404 "Member not found"; 409 "This admin is set by the operator"; 409 "There must be at least one admin" |

Every route returns 401 "Sign in again" without a valid token, 403 "Ask an admin for access" to users not on the allowlist, and 403 "Admins only" to members.

- [ ] Error mapping in `api/members.py`: `InvalidEmail` → 422, `AlreadyListed` → 409, `MemberNotFound` → 404, `OperatorAdmin` → 409, `LastAdmin` → 409, all as `{"detail": "<message>"}`.
- [ ] Routes get `Settings` through `Depends(get_settings)` and pass `settings.admin_emails` as `operator_emails`.
- [ ] `{id}` is typed `uuid.UUID`, so a malformed id gets 422 before any query runs.
- [ ] CORS in `main.py`: `allow_methods` becomes `["GET", "POST", "PUT", "PATCH", "DELETE"]` and `allow_headers` becomes `["Authorization", "Content-Type"]`. Without them the browser's preflight blocks `PATCH /members/{id}` and every JSON body (`Content-Type: application/json` isn't a simple header), so the Members page in plan 003 can't call these routes. Origins stay `WEB_ORIGIN` only and credentials stay off (Security 4, NFR-11).

## 3.5 Logging

- [ ] One JSON log line per change, through the `ask_docs.members` logger: `event` (`member_added`, `member_removed`, `member_role_changed`), `actor_id`, `member_id`, and `role` for role changes. IDs only, no emails; an admin matches IDs to emails on `GET /members`. Add a row to ARCHITECTURE.md Observability.

## 3.6 Tests (`tests/`, pytest against the compose or CI Postgres)

Test setup:

- [ ] Move `_rows`, `_rows_seed`, and `_auth` from `test_me.py` into `conftest.py` as `db_rows(sql)`, `db_exec(sql)`, and `auth(token)`; update `test_me.py` to use them. Drop the module-level `_SUB` in favor of a local.
- [ ] Fixture `signed_in(token)` → `make(email, role) -> dict[str, str]`: inserts a row with a fresh `user_id` and returns the `Authorization` headers for a matching token. Most tests need "an admin" and "a member" in one line.

Cases in `test_members.py`. Each names its input and the result a client observes. Unless a case says otherwise, the app starts with `ADMIN_EMAILS=[]` (the `client()` default), so the last-admin cases aren't masked by an operator admin.

- [ ] **Access (P2 test 1):** parametrized over `GET /members`, `POST /members`, `PATCH /members/{id}`, and `DELETE /members/{id}`:
  - as a member → 403 "Admins only", and the table is unchanged;
  - with no token → 401;
  - as a user not on the allowlist → 403 "Ask an admin for access".
- [ ] **Add (P2 test 2):** an admin posts `"  New@X.com "` → 201 with `email` `new@x.com`, `role` `member`, and `signed_in` false. That user's `GET /me` (verified email `new@x.com`) → 200 `member`. `GET /members` then shows them with `signed_in` true.
- [ ] **Invalid email:** posting `""`, `"not-an-email"`, `"a@b"`, a 255-character address, or `"İ@x.com"` → 422 "Enter a valid email address", and no row is added.
- [ ] **Duplicate (P2 test 3):** posting an email already listed, and the same email in another case (`A@X.com` for `a@x.com`) → 409 "Already on the allowlist", and the row count is unchanged.
- [ ] **Concurrent add:** two `POST /members` with the same email at once (`asyncio.gather`) → statuses `[201, 409]`, one row.
- [ ] **Remove (P2 test 4):** an admin deletes a signed-in member → 204. That user's next `GET /me` → 403 "Ask an admin for access", and `GET /members` no longer lists them. Re-adding the email → that user's `GET /me` → 200 again.
- [ ] **Unknown id:** `PATCH` and `DELETE` with a random UUID → 404 "Member not found"; with `not-a-uuid` → 422.
- [ ] **Role change (P2 test 5):** an admin promotes a member → 200 `admin`; that user's `GET /me` → `admin` and their `GET /members` → 200. Demoting them → `GET /me` returns `member` and `GET /members` → 403 "Admins only". Setting the role they already have → 200, unchanged.
- [ ] **Bad role:** `PATCH` with `{"role": "owner"}` → 422, and the row is unchanged.
- [ ] **Last admin (P2 test 6):** the only admin demotes themselves, and removes themselves → 409 "There must be at least one admin" both times, and their row is unchanged (`role` `admin`, same `user_id`).
- [ ] **Not the last admin:** with two admins, A demotes B → 200, and B's `GET /members` → 403 "Admins only". A then demotes A → 409. A removes A with two admins present → 204, and A's next `GET /me` → 403.
- [ ] **Concurrent last-admin race:** with exactly two admins A and B, parametrized over demote and delete, A targets B and B targets A at once (`asyncio.gather`) → statuses sorted `[200 or 204, 409]`, and `select count(*) from members where role = 'admin'` → 1.
- [ ] **List:** three members added out of order → `GET /members` returns them ordered by email, each with `id`, `email`, `role`, `signed_in`, `operator`, and `created_at`.
- [ ] **Operator flag:** start with `ADMIN_EMAILS=a@x.com` and add `b@x.com` → `GET /members` shows `operator: true` for `a@x.com` and `false` for `b@x.com`.
- [ ] **Operator admins are locked:** with `ADMIN_EMAILS=a@x.com` and a second admin B, B demotes `a@x.com` and B removes `a@x.com` → 409 "This admin is set by the operator" both times, and the row is unchanged. Setting `a@x.com` to `admin` → 200, unchanged.
- [ ] **Seeding promotes:** `b@x.com` added through the API as `member`, then the app restarts with `ADMIN_EMAILS=a@x.com,b@x.com` → `b@x.com`'s `GET /me` → `admin`, and there is still one row for `b@x.com`.
- [ ] **Operator dropped from settings:** `a@x.com` seeded as an operator admin, then the app restarts with `ADMIN_EMAILS=[]` and a second admin B → `GET /members` shows `a@x.com` with `operator: false`, and B demotes `a@x.com` → 200.
- [ ] **No emails in change logs:** with `caplog`, an add, a role change, and a remove write `member_*` lines with IDs and none of the emails involved.
- [ ] **CORS preflight:** an `OPTIONS /members/{id}` preflight from `WEB_ORIGIN` asking for `PATCH` with header `content-type` → 200 with `Access-Control-Allow-Origin` set to `WEB_ORIGIN` and `PATCH` in `Access-Control-Allow-Methods`; the same preflight from another origin → no `Access-Control-Allow-Origin` header.

## 3.7 Docs at commit

- [ ] ARCHITECTURE.md:
  - Code Layout: `api/` becomes `health.py, me.py, members.py`.
  - Components: the new `members` interface (3.3).
  - Design Rules 6.1: last-admin rule and its lock; "Admins only" vs "Ask an admin for access"; operator admins can't be demoted or removed through the API, and are made admin at every start (6.1.3 rewritten); ASCII-only emails.
  - API: a `/members` row with its statuses and messages.
  - Observability: the member change log row.
- [ ] PHASES.md P2: **Status** "in progress (server done)", **Plan** "[002](plans/002-members-api.md), [003](plans/003-members-page.md)".
- [ ] PROJECT.md 3.1: row 002. 3.2: FR-4 and FR-5 "in progress" (server done, Members page next); FR-6 "in progress" (admin endpoints refuse members; navigation next).
- [ ] `server/README.md`: no command changes; confirm it still reads right.

## 3.8 Verification

- [ ] `pnpm --filter ask-docs-server lint`, `typecheck`, `test`, with `docker compose up -d` and `migrate` run first.
- [ ] `uv run alembic check` reports no drift, since no migration is added. It hasn't been run against the P1 schema yet; drift it finds there is fixed in the model in `members.py`, not with a migration.
- [ ] Run the concurrent last-admin test 20 times with no failure: `for i in $(seq 20); do uv run pytest -q -k race || break; done`.
- [ ] CI green on the pull request into `dev`.

# 4. Developer steps

## 4.1 Merge

- [ ] None for this plan: the branch also carries plan 003's implementation, so it merges into `dev` once, after both plans pass (plan 003, 4.1). P2 ships to production as a whole (PHASES.md, Order).

# 5. Outcome

Not finished.
