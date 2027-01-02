import { createAuthClient, type ReactBetterAuthClient } from "@neon/auth"
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters"

function createBetterAuthClient(url: string) {
  createAuthClient(url, {
    adapter: BetterAuthReactAdapter({
      fetchOptions: { credentials: "include" },
    }),
  })
}

export { createBetterAuthClient }
