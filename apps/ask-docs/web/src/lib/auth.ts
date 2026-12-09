import { createAuthClient, type ReactBetterAuthClient } from "@neon/auth"
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters"

type Result<T> = Promise<{ data: T | null; error: { message?: string } | null }>

/**
 * Neon Auth enables the emailOTP client plugin at runtime, but the type
 * `createAuthClient` returns omits it.
 */
type Plugins = {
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
  // Neon Auth replaces `session.token` with the JWT it receives in the
  // `set-auth-jwt` header; `authClient.token()` returns the session, not a JWT.
  const { data } = await authClient.getSession()
  return data?.session.token ?? null
}
