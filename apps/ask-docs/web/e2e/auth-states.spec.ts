import { expect, test, type Page } from "@playwright/test"

import {
  askEmpty,
  codeErrors,
  formErrors,
  passwordChanged,
} from "../src/features/auth/copy"
import type {
  Scenario,
  SessionUser,
} from "../src/features/auth/mocks/scenarioStore"
import { authPaths, withEmail } from "../src/features/auth/paths"

const email = "ada@example.test"
const password = "correct-horse"

/** Seeds the mock scenario and session (the stores read sessionStorage on load), then opens `path`. */
async function open(
  page: Page,
  path: string,
  scenario: Partial<Scenario> = {},
  user: SessionUser | null = null
) {
  await page.addInitScript(
    ([scenario, user]) => {
      sessionStorage.setItem("askdocs.auth.scenario", JSON.stringify(scenario))
      sessionStorage.setItem("askdocs.auth.session", JSON.stringify({ user }))
    },
    [{ delay: "none", ...scenario }, user] as const
  )
  await page.goto(path)
}

async function signIn(page: Page, scenario: Partial<Scenario> = {}) {
  await open(page, authPaths.signIn, scenario)
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password", { exact: true }).fill(password)
  await page.getByRole("button", { name: "Sign in" }).click()
}

async function verify(page: Page, scenario: Partial<Scenario> = {}) {
  await open(page, withEmail(authPaths.verify, email), scenario)
  await page.getByLabel("6-digit code").fill("123456")
  await page.getByRole("button", { name: "Verify" }).click()
}

async function reset(page: Page, scenario: Partial<Scenario> = {}) {
  await open(page, withEmail(authPaths.reset, email), scenario)
  await page.getByLabel("6-digit code").fill("123456")
  await page.getByLabel("New password").fill(password)
  await page.getByRole("button", { name: "Change password" }).click()
}

test.describe("sign in", () => {
  test("empty form", async ({ page }) => {
    await open(page, authPaths.signIn)
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()
  })

  test("missing fields", async ({ page }) => {
    await open(page, authPaths.signIn)
    await page.getByRole("button", { name: "Sign in" }).click()
    await expect(page.getByText("Enter your email address")).toBeVisible()
    await expect(page.getByText("Enter your password")).toBeVisible()
  })

  test("signing in (busy)", async ({ page }) => {
    await signIn(page, { delay: "slow" })
    await expect(
      page.getByRole("button", { name: "Signing in…" })
    ).toBeDisabled()
  })

  test("wrong credentials", async ({ page }) => {
    await signIn(page, { signIn: "wrong-credentials" })
    await expect(page.getByText(formErrors["wrong-credentials"]!)).toBeVisible()
  })

  test("network error", async ({ page }) => {
    await signIn(page, { network: "offline" })
    await expect(page.getByText(formErrors.network!)).toBeVisible()
  })

  test("server waking up", async ({ page }) => {
    await signIn(page, { network: "waking" })
    await expect(page.getByText("Starting the server…")).toBeVisible()
  })

  test("account not verified", async ({ page }) => {
    await signIn(page, { signIn: "unverified" })
    await expect(
      page.getByText("This account isn't verified yet")
    ).toBeVisible()
  })

  test("not on the allowlist", async ({ page }) => {
    await signIn(page, { signIn: "not-allowlisted" })
    await expect(
      page.getByRole("heading", { name: "Ask an admin for access" })
    ).toBeVisible()
  })
})

test.describe("sign up", () => {
  test("password too short", async ({ page }) => {
    await open(page, authPaths.signUp)
    await page.getByLabel("Email").fill(email)
    await page.getByLabel("Password", { exact: true }).fill("short")
    await page.getByRole("button", { name: "Sign up" }).click()
    await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute(
      "aria-invalid",
      "true"
    )
  })

  test("email already registered", async ({ page }) => {
    await open(page, authPaths.signUp, { signUp: "email-taken" })
    await page.getByLabel("Email").fill(email)
    await page.getByLabel("Password", { exact: true }).fill(password)
    await page.getByRole("button", { name: "Sign up" }).click()
    await expect(
      page.getByText("An account with this email already exists")
    ).toBeVisible()
  })
})

test.describe("verify email", () => {
  test("code sent", async ({ page }) => {
    await open(page, withEmail(authPaths.verify, email))
    await expect(
      page.getByRole("heading", { name: "Check your email" })
    ).toBeVisible()
  })

  test("incomplete code", async ({ page }) => {
    await open(page, withEmail(authPaths.verify, email))
    await page.getByRole("button", { name: "Verify" }).click()
    await expect(page.getByText("Enter all 6 digits")).toBeVisible()
  })

  test("wrong code", async ({ page }) => {
    await verify(page, { code: "wrong" })
    await expect(page.getByText(codeErrors["wrong-code"]!)).toBeVisible()
  })

  test("expired code", async ({ page }) => {
    await verify(page, { code: "expired" })
    await expect(page.getByText(codeErrors["expired-code"]!)).toBeVisible()
  })

  test("too many tries", async ({ page }) => {
    await verify(page, { code: "locked" })
    await expect(page.getByText(codeErrors["too-many-tries"]!)).toBeVisible()
    await expect(page.getByRole("button", { name: "Verify" })).toBeDisabled()
  })

  test("not on the allowlist", async ({ page }) => {
    await verify(page, { signIn: "not-allowlisted" })
    await expect(
      page.getByRole("heading", { name: "Ask an admin for access" })
    ).toBeVisible()
  })
})

test.describe("password reset", () => {
  test("forgot password", async ({ page }) => {
    await open(page, authPaths.forgot)
    await expect(
      page.getByRole("heading", { name: "Forgot your password?" })
    ).toBeVisible()
  })

  test("code sent", async ({ page }) => {
    await open(page, authPaths.forgot)
    await page.getByLabel("Email").fill(email)
    await page.getByRole("button", { name: "Send code" }).click()
    await expect(
      page.getByRole("heading", { name: "Set a new password" })
    ).toBeVisible()
  })

  test("wrong code", async ({ page }) => {
    await reset(page, { code: "wrong" })
    await expect(page.getByText(codeErrors["wrong-code"]!)).toBeVisible()
  })

  test("password changed", async ({ page }) => {
    await reset(page)
    await expect(page.getByText(passwordChanged)).toBeVisible()
  })
})

test.describe("ask page", () => {
  test("member", async ({ page }) => {
    await open(page, authPaths.ask, {}, { email, role: "member" })
    await expect(page.getByText(askEmpty)).toBeVisible()
    await expect(page.getByText("member", { exact: true })).toBeVisible()
  })

  test("admin", async ({ page }) => {
    await open(page, authPaths.ask, {}, { email, role: "admin" })
    await expect(page.getByText("admin", { exact: true })).toBeVisible()
  })
})
