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

const neonAuthUrl = import.meta.env.VITE_NEON_AUTH_URL
if (!neonAuthUrl) {
  throw new Error(
    "Missing VITE_NEON_AUTH_URL (copy web/.env.example to web/.env)"
  )
}

/** Better Auth client: signIn, signUp, emailOtp, useSession, signOut, token. */
export const authClient = createAuthClient(neonAuthUrl, {
  adapter: BetterAuthReactAdapter({
    fetchOptions: { credentials: "include" },
  }),
}) as ReactBetterAuthClient & Plugins

const REFRESH_BUFFER_MS = 30_000
const FALLBACK_TTL_MS = 60_000

let cachedToken: string | null = null
let cachedExpiresAtMs = 0
let inFlightJwt: Promise<string | null> | null = null

function readJwtExpiryMs(token: string): number {
  const payloadSegment = token.split(".")[1]
  if (!payloadSegment) return Date.now() + FALLBACK_TTL_MS

  try {
    const base64 = payloadSegment.replace(/-/g, "+").replace(/_/g, "/")
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")
    const payload = JSON.parse(atob(padded)) as { exp?: unknown }
    if (typeof payload.exp === "number" && Number.isFinite(payload.exp)) {
      return payload.exp * 1000
    }
  } catch {
    // Fall back to a short in-memory TTL if the token payload cannot be decoded.
  }

  return Date.now() + FALLBACK_TTL_MS
}

export function clearJwtCache(): void {
  cachedToken = null
  cachedExpiresAtMs = 0
}

/** Short-lived JWT cached in memory until 30s before its `exp` claim. */
export async function getJwt(options?: {
  forceRefresh?: boolean
}): Promise<string | null> {
  if (
    !options?.forceRefresh &&
    cachedToken &&
    Date.now() < cachedExpiresAtMs - REFRESH_BUFFER_MS
  ) {
    return cachedToken
  }

  if (inFlightJwt && !options?.forceRefresh) {
    return inFlightJwt
  }

  const request = (async () => {
    // Neon Auth replaces `session.token` with the JWT from `set-auth-jwt`.
    const { data } = await authClient.getSession()
    const token = data?.session.token ?? null
    if (token) {
      cachedToken = token
      cachedExpiresAtMs = readJwtExpiryMs(token)
    } else {
      clearJwtCache()
    }
    return token
  })()

  inFlightJwt = request
  try {
    return await request
  } finally {
    if (inFlightJwt === request) {
      inFlightJwt = null
    }
  }
}
