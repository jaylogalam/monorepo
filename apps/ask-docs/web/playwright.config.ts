import { existsSync } from "node:fs"
import { defineConfig } from "@playwright/test"

const hasEnvFile = existsSync(new URL("./.env", import.meta.url))

function currentEnv(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string"
    )
  )
}

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "./tests/test-results",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "pnpm dev --port 5173 --strictPort",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    env: hasEnvFile
      ? undefined
      : {
          ...currentEnv(),
          VITE_API_URL: process.env.VITE_API_URL ?? "http://localhost:8000",
          VITE_NEON_AUTH_URL:
            process.env.VITE_NEON_AUTH_URL ?? "https://auth.example.test",
        },
  },
})
