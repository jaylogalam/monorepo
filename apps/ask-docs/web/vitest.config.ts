import path from "node:path"
import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
  test: {
    include: ["src/**/*.test.ts"],
    env: {
      VITE_API_URL: "http://localhost:8000",
      VITE_NEON_AUTH_URL: "https://auth.example.test",
    },
  },
})
