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
    sendVerificationOtp(args: {
      email: string
      type: "email-verification" | "forget-password"
    }): Result<unknown>
    resetPassword(args: {
      email: string
      otp: string
      password: string
    }): Result<unknown>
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

/**
 * A Neon Auth failure. Calls either return it as `error` or throw it; thrown
 * errors carry the normalized code in `code` and the raw Better Auth body in
 * `error`.
 */
export type NeonAuthFailure = {
  code?: string
  message?: string
  error?: { code?: string }
}

/** Runs a Neon Auth call and returns its failure, or null when it worked. */
export async function attempt(
  call: () => Promise<{ error: unknown }>
): Promise<NeonAuthFailure | null> {
  try {
    const { error } = await call()
    return (error as NeonAuthFailure | null) ?? null
  } catch (error) {
    return error as NeonAuthFailure
  }
}

/** True when the failure carries one of `codes`, normalized or raw. */
export function has(failure: NeonAuthFailure, ...codes: string[]) {
  return [failure.code, failure.error?.code].some(
    (code) => code !== undefined && codes.includes(code.toUpperCase())
  )
}

/** True when the request never reached Neon Auth. */
export function isNetwork(failure: NeonAuthFailure) {
  return (
    failure instanceof TypeError || /fetch|network/i.test(failure.message ?? "")
  )
}
