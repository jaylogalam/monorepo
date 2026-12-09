import { createAuthClient, type ReactBetterAuthClient } from "@neon/auth"
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters"

type Result<T> = Promise<{ data: T | null; error: { message?: string } | null }>

/**
 * Neon Auth enables the jwt and emailOTP client plugins at runtime, but the
 * type `createAuthClient` returns omits them.
 */
type Plugins = {
  token(): Result<{ token: string }>
  emailOtp: {
    verifyEmail(args: { email: string; otp: string }): Result<unknown>
  }
}

/** Better Auth client: signIn, signUp, emailOtp, useSession, signOut, token. */
export const authClient = createAuthClient(import.meta.env.VITE_NEON_AUTH_URL, {
  adapter: BetterAuthReactAdapter({
    fetchOptions: { credentials: "include" },
  }),
}) as ReactBetterAuthClient & Plugins

/** Short-lived JWT the server checks against Neon Auth's JWKS. */
export async function getJwt(): Promise<string | null> {
  const { data } = await authClient.token()
  return data?.token ?? null
}
