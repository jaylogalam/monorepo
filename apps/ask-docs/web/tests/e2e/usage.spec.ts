import { expect, test, type Page } from "@playwright/test"

const FAKE_JWT = [
  Buffer.from(JSON.stringify({ alg: "EdDSA", typ: "JWT" })).toString(
    "base64url"
  ),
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
    role = "admin" as "superadmin" | "admin" | "member",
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

test("Member visiting /usage is redirected to /", async ({ page }) => {
  await mockAuth(page, { email: "staff@company.com", role: "member" })
  await page.goto("/usage")
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole("link", { name: "Usage" })).toHaveCount(0)
})

test("Usage dashboard renders provider quotas, remaining counts, bar tones, and user table", async ({
  page,
}) => {
  await mockAuth(page, { role: "admin" })
  await page.route("**/usage", (route) => {
    if (route.request().resourceType() === "document") return route.continue()
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        date: "2026-12-17",
        resets_at: "00:00 PT",
        daily_member_limit: 30,
        providers: [
          {
            key: "gemini",
            label: "Gemini answers",
            used: 125,
            limit: 500,
            remaining: 375,
          },
          {
            key: "gemini_embed",
            label: "Gemini embeddings",
            used: 800,
            limit: 1000,
            remaining: 200,
          },
          {
            key: "groq",
            label: "Groq",
            used: 100,
            limit: 100,
            remaining: 0,
          },
        ],
        users: [
          {
            member_id: "m-2",
            email: "marcus.okafor@company.com",
            used: 30,
            limit: 30,
          },
          {
            member_id: "m-1",
            email: "alex.rivera@company.com",
            used: 9,
            limit: 30,
          },
        ],
      }),
    })
  })

  await page.goto("/usage")
  await expect(
    page.getByRole("heading", { name: "Today's quota" })
  ).toBeVisible()

  await expect(page.getByText("375 remaining", { exact: true })).toBeVisible()
  await expect(page.getByText("200 remaining", { exact: true })).toBeVisible()
  await expect(page.getByText("0 remaining", { exact: true })).toBeVisible()

  const geminiBar = page
    .getByRole("progressbar", { name: "Gemini answers" })
    .locator("div")
  await expect(geminiBar).toHaveClass(/bg-primary/)

  const embedBar = page
    .getByRole("progressbar", { name: "Gemini embeddings" })
    .locator("div")
  await expect(embedBar).toHaveClass(/bg-warning/)

  const groqBar = page.getByRole("progressbar", { name: "Groq" }).locator("div")
  await expect(groqBar).toHaveClass(/bg-destructive/)

  await expect(page.getByText("marcus.okafor@company.com")).toBeVisible()
  await expect(page.getByText("30 / 30")).toBeVisible()
  await expect(page.getByText("9 / 30")).toBeVisible()
})

test("Usage dashboard renders empty user state when no answers were used today", async ({
  page,
}) => {
  await mockAuth(page, { role: "superadmin" })
  await page.route("**/usage", (route) => {
    if (route.request().resourceType() === "document") return route.continue()
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        date: "2026-12-17",
        resets_at: "00:00 PT",
        daily_member_limit: 30,
        providers: [
          {
            key: "gemini",
            label: "Gemini answers",
            used: 0,
            limit: 500,
            remaining: 500,
          },
          {
            key: "gemini_embed",
            label: "Gemini embeddings",
            used: 0,
            limit: 1000,
            remaining: 1000,
          },
          {
            key: "groq",
            label: "Groq",
            used: 0,
            limit: 100,
            remaining: 100,
          },
        ],
        users: [],
      }),
    })
  })

  await page.goto("/usage")
  await expect(page.getByText("No answers used today.")).toBeVisible()
})
