import { expect, test, type Page } from "@playwright/test"

type MemberRole = "superadmin" | "admin" | "member"

type MemberFixture = {
  id: string
  email: string
  role: MemberRole
  signed_in: boolean
  created_at: string
}

const NOW = "2026-12-17T10:00:00.000Z"

const FAKE_JWT = [
  Buffer.from(JSON.stringify({ alg: "EdDSA", typ: "JWT" })).toString("base64url"),
  Buffer.from(
    JSON.stringify({
      sub: "00000000-0000-0000-0000-000000000001",
      email: "alex.rivera@company.com",
      emailVerified: true,
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
  ).toString("base64url"),
  "sig",
].join(".")

async function mockAuth(
  page: Page,
  {
    email = "alex.rivera@company.com",
    role = "superadmin" as MemberRole,
  } = {}
) {
  await page.route("**/get-session", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: {
          id: "00000000-0000-0000-0000-000000000001",
          email,
          name: email.split("@")[0],
          emailVerified: true,
        },
        session: {
          id: "sess-1",
          userId: "00000000-0000-0000-0000-000000000001",
          token: FAKE_JWT,
          expiresAt: new Date(Date.now() + 3600_000).toISOString(),
        },
      }),
    })
  )
  await page.route("**/me", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "m-1", email, role }),
    })
  )
  await page.route("**/ask/quota", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ remaining: 30, limit: 30, resets_at: "00:00 PT" }),
    })
  )
  await page.route("**/conversations", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "[]",
    })
  )
}

test("Member visiting /members is redirected to /", async ({ page }) => {
  await mockAuth(page, { email: "staff@company.com", role: "member" })
  await page.goto("/members")
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole("link", { name: "Members" })).toHaveCount(0)
})

test("Superadmin manages members: list, search, add with duplicate error, role change, remove", async ({
  page,
}) => {
  await mockAuth(page, {
    email: "alex.rivera@company.com",
    role: "superadmin",
  })

  let members: MemberFixture[] = [
    {
      id: "m-super",
      email: "alex.rivera@company.com",
      role: "superadmin",
      signed_in: true,
      created_at: NOW,
    },
    {
      id: "m-admin",
      email: "sarah.chen@company.com",
      role: "admin",
      signed_in: true,
      created_at: NOW,
    },
    {
      id: "m-mem-1",
      email: "marcus.okafor@company.com",
      role: "member",
      signed_in: true,
      created_at: NOW,
    },
    {
      id: "m-mem-2",
      email: "priya.nair@company.com",
      role: "member",
      signed_in: false,
      created_at: NOW,
    },
  ]

  await page.route("**/members", async (route) => {
    const req = route.request()
    if (req.resourceType() === "document") return route.continue()
    if (req.method() === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ members }),
      })
    }
    if (req.method() === "POST") {
      const body = req.postDataJSON() as {
        email: string
        role: "admin" | "member"
      }
      const email = body.email.trim().toLowerCase()
      if (members.some((m) => m.email === email)) {
        return route.fulfill({
          status: 409,
          contentType: "application/json",
          body: JSON.stringify({
            detail: "This email is already on the allowlist",
          }),
        })
      }
      const created: MemberFixture = {
        id: "m-new",
        email,
        role: body.role,
        signed_in: false,
        created_at: NOW,
      }
      members = [...members, created]
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(created),
      })
    }
    return route.continue()
  })

  await page.route("**/members/*", async (route) => {
    const req = route.request()
    const id = req.url().split("/").pop() ?? ""
    if (req.method() === "PATCH") {
      const body = req.postDataJSON() as { role: "admin" | "member" }
      let updated: MemberFixture | undefined
      members = members.map((m) => {
        if (m.id !== id) return m
        updated = { ...m, role: body.role }
        return updated
      })
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(updated),
      })
    }
    if (req.method() === "DELETE") {
      members = members.filter((m) => m.id !== id)
      return route.fulfill({ status: 204 })
    }
    return route.continue()
  })

  await page.goto("/members")
  await expect(page.getByRole("heading", { name: "Members" })).toBeVisible()

  // Superadmin row shows role and has no action menu button.
  const superRow = page.getByRole("row", { name: /alex\.rivera@company\.com/ })
  await expect(superRow.getByText("superadmin")).toBeVisible()
  await expect(superRow.getByRole("button")).toHaveCount(0)

  // Search filters rows.
  const search = page.getByRole("searchbox", { name: "Search email" })
  await search.fill("priya")
  await expect(page.getByText("priya.nair@company.com")).toBeVisible()
  await expect(page.getByText("marcus.okafor@company.com")).toBeHidden()
  await search.fill("")

  // Add member dialog shows duplicate error inline, then adds a new admin.
  await page.getByRole("button", { name: "Add member" }).click()
  const dialog = page.getByRole("dialog", { name: "Add member" })
  await expect(dialog).toBeVisible()
  await dialog.getByLabel("Email address").fill("priya.nair@company.com")
  await dialog.getByRole("button", { name: "Add member" }).click()
  await expect(
    dialog.getByText("This email is already on the allowlist")
  ).toBeVisible()

  await dialog.getByLabel("Email address").fill("elena.rostova@company.com")
  await dialog.getByRole("button", { name: "Admin" }).click()
  await dialog.getByRole("button", { name: "Add member" }).click()
  await expect(dialog).toBeHidden()
  await expect(
    page.getByRole("row", { name: /elena\.rostova@company\.com/ })
  ).toContainText("admin")

  // Promote marcus -> admin, then demote sarah -> member.
  await page
    .getByRole("button", { name: "Actions for marcus.okafor@company.com" })
    .click()
  await page.getByRole("menuitem", { name: "Make admin" }).click()
  await expect(
    page.getByRole("row", { name: /marcus\.okafor@company\.com/ })
  ).toContainText("admin")

  await page
    .getByRole("button", { name: "Actions for sarah.chen@company.com" })
    .click()
  await page.getByRole("menuitem", { name: "Change to member" }).click()
  await expect(
    page.getByRole("row", { name: /sarah\.chen@company\.com/ })
  ).toContainText("member")

  // Remove priya via alertdialog.
  await page
    .getByRole("button", { name: "Actions for priya.nair@company.com" })
    .click()
  await page.getByRole("menuitem", { name: "Remove" }).click()
  const alert = page.getByRole("alertdialog", {
    name: "Remove priya.nair@company.com?",
  })
  await expect(alert).toBeVisible()
  await alert.getByRole("button", { name: "Remove member" }).click()
  await expect(alert).toBeHidden()
  await expect(page.getByText("priya.nair@company.com")).toBeHidden()
})

test("Regular admin sees restricted UI: no role picker and actions only on members", async ({
  page,
}) => {
  await mockAuth(page, { email: "sarah.chen@company.com", role: "admin" })

  await page.route("**/members", (route) => {
    if (route.request().resourceType() === "document") return route.continue()
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        members: [
          {
            id: "m-super",
            email: "alex.rivera@company.com",
            role: "superadmin",
            signed_in: true,
            created_at: NOW,
          },
          {
            id: "m-admin",
            email: "sarah.chen@company.com",
            role: "admin",
            signed_in: true,
            created_at: NOW,
          },
          {
            id: "m-mem",
            email: "priya.nair@company.com",
            role: "member",
            signed_in: false,
            created_at: NOW,
          },
        ],
      }),
    })
  })

  await page.goto("/members")

  await expect(
    page
      .getByRole("row", { name: /alex\.rivera@company\.com/ })
      .getByRole("button")
  ).toHaveCount(0)
  await expect(
    page
      .getByRole("row", { name: /sarah\.chen@company\.com/ })
      .getByRole("button")
  ).toHaveCount(0)

  await page
    .getByRole("button", { name: "Actions for priya.nair@company.com" })
    .click()
  await expect(page.getByRole("menuitem", { name: "Make admin" })).toHaveCount(
    0
  )
  await expect(page.getByRole("menuitem", { name: "Remove" })).toBeVisible()
  await page.keyboard.press("Escape")

  await page.getByRole("button", { name: "Add member" }).click()
  const dialog = page.getByRole("dialog", { name: "Add member" })
  await expect(dialog.getByRole("radiogroup", { name: "Member role" })).toHaveCount(
    0
  )
})

test("Live 403 responses redirect demoted admins to / and removed users to /refused", async ({
  page,
}) => {
  let currentRole: MemberRole = "admin"
  let refused = false

  await page.route("**/get-session", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: {
          id: "00000000-0000-0000-0000-000000000001",
          email: "sarah.chen@company.com",
          name: "sarah.chen",
          emailVerified: true,
        },
        session: {
          id: "sess-1",
          userId: "00000000-0000-0000-0000-000000000001",
          token: FAKE_JWT,
          expiresAt: new Date(Date.now() + 3600_000).toISOString(),
        },
      }),
    })
  )
  await page.route("**/me", (route) => {
    if (refused) {
      return route.fulfill({
        status: 403,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Ask an admin for access" }),
      })
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: "m-admin",
        email: "sarah.chen@company.com",
        role: currentRole,
      }),
    })
  })
  await page.route("**/ask/quota", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ remaining: 30, limit: 30, resets_at: "00:00 PT" }),
    })
  )
  await page.route("**/conversations", (route) => {
    if (refused) {
      return route.fulfill({
        status: 403,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Ask an admin for access" }),
      })
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "[]",
    })
  })

  await page.route("**/documents", (route) => {
    if (route.request().resourceType() === "document") return route.continue()
    if (refused) {
      return route.fulfill({
        status: 403,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Ask an admin for access" }),
      })
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        documents: [],
        total: 0,
        max_documents: 1000,
        active_indexing: false,
      }),
    })
  })

  let membersCallCount = 0
  await page.route("**/members", (route) => {
    if (route.request().resourceType() === "document") return route.continue()
    membersCallCount += 1
    if (membersCallCount === 1) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          members: [
            {
              id: "m-admin",
              email: "sarah.chen@company.com",
              role: "admin",
              signed_in: true,
              created_at: NOW,
            },
          ],
        }),
      })
    }
    currentRole = "member"
    return route.fulfill({
      status: 403,
      contentType: "application/json",
      body: JSON.stringify({ detail: "Admin access required" }),
    })
  })

  await page.goto("/members")
  await expect(page.getByText("sarah.chen@company.com")).toBeVisible()

  // Trigger a refetch by opening Add member and submitting (mocked 403 on POST /members).
  await page.getByRole("button", { name: "Add member" }).click()
  await page
    .getByRole("dialog", { name: "Add member" })
    .getByLabel("Email address")
    .fill("someone@company.com")
  await page
    .getByRole("dialog", { name: "Add member" })
    .getByRole("button", { name: "Add member" })
    .click()

  await expect(page).toHaveURL(/\/$/)
  await expect(
    page.getByRole("heading", { name: "Ask the library" })
  ).toBeVisible()
  await expect(page.getByRole("link", { name: "Documents" })).toBeVisible()

  // Now simulate removal while on /, then click Documents to trigger GET /documents -> /refused.
  refused = true
  await page.getByRole("link", { name: "Documents" }).click()
  await expect(page).toHaveURL(/\/refused$/)
})
