import { expect, test } from "@playwright/test"

const FAKE_JWT = [
  Buffer.from(JSON.stringify({ alg: "EdDSA", typ: "JWT" })).toString(
    "base64url"
  ),
  Buffer.from(
    JSON.stringify({
      sub: "00000000-0000-0000-0000-000000000001",
      email: "jordan.patel@contractor.com",
      emailVerified: true,
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
  ).toString("base64url"),
  "sig",
].join(".")

test("redirects unauthenticated users to /sign-in, validates fields, and toggles password visibility", async ({
  page,
}) => {
  await page.route("**/get-session", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "null",
    })
  )

  await page.goto("/")
  await expect(page).toHaveURL(/\/sign-in$/)
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()

  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page.getByText("Enter your email.")).toBeVisible()
  await expect(page.getByText("Enter your password.")).toBeVisible()

  const passwordInput = page.getByLabel("Password", { exact: true })
  await expect(passwordInput).toHaveAttribute("type", "password")
  await page.getByRole("button", { name: "Show password" }).click()
  await expect(passwordInput).toHaveAttribute("type", "text")
  await page.getByRole("button", { name: "Hide password" }).click()
  await expect(passwordInput).toHaveAttribute("type", "password")
})

test("shows Wrong email or password toast on failed sign-in", async ({
  page,
}) => {
  await page.route("**/get-session", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "null",
    })
  )
  await page.route("**/sign-in/email", (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({
        code: "INVALID_EMAIL_OR_PASSWORD",
        message: "Invalid email or password",
      }),
    })
  )

  await page.goto("/sign-in")
  await page.getByLabel("Email", { exact: true }).fill("sarah.chen@company.com")
  await page.getByLabel("Password", { exact: true }).fill("wrong-password")
  await page.getByRole("button", { name: "Sign in" }).click()

  await expect(page.getByText("Wrong email or password")).toBeVisible()
})

test("navigates from /forgot to /reset with confirmation toast", async ({
  page,
}) => {
  await page.route("**/get-session", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "null",
    })
  )
  await page.route("**/email-otp/send-verification-otp", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ status: true }),
    })
  )

  await page.goto("/forgot")
  await page.getByLabel("Email").fill("sarah.chen@company.com")
  await page.getByRole("button", { name: "Send code" }).click()

  await expect(page).toHaveURL(/\/reset$/)
  await expect(
    page.getByText(
      "A code was sent to sarah.chen@company.com. It expires in 5 minutes."
    )
  ).toBeVisible()
})

test("redirects signed-in non-allowlisted user to /refused", async ({
  page,
}) => {
  await page.route("**/get-session", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: {
          id: "00000000-0000-0000-0000-000000000001",
          email: "jordan.patel@contractor.com",
          name: "jordan.patel",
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
      status: 403,
      contentType: "application/json",
      body: JSON.stringify({ detail: "Ask an admin for access" }),
    })
  )

  await page.goto("/")
  await expect(page).toHaveURL(/\/refused$/)
  await expect(
    page.getByRole("heading", { name: "Ask an admin for access" })
  ).toBeVisible()
  await expect(page.getByText("jordan.patel@contractor.com")).toBeVisible()
})
