import { defineConfig, devices } from "@playwright/test"

const baseURL = "http://localhost:5173"

// Each test in e2e/ drives the /dev/auth prototype into one UI state.
// `pnpm --filter ask-docs-web states` lists them in Playwright UI mode.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL },
  projects: [
    {
      name: "light",
      use: { ...devices["Desktop Chrome"], colorScheme: "light" },
    },
    {
      name: "dark",
      use: { ...devices["Desktop Chrome"], colorScheme: "dark" },
    },
  ],
  webServer: {
    command: "pnpm dev",
    url: `${baseURL}/dev/auth/sign-in`,
    reuseExistingServer: true,
  },
})
