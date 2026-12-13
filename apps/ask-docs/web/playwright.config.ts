import { defineConfig, devices } from "@playwright/test"

const baseURL = "http://localhost:5173"

// Each test in src/features/*/e2e/ drives the /dev/auth prototype into one UI state.
// `pnpm --filter ask-docs-web states` lists them in Playwright UI mode.
export default defineConfig({
  testDir: "./src",
  testMatch: "**/e2e/**/*.spec.ts",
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
