import * as api from "../api"
import type { Result, SignInOutcome } from "../types"

/**
 * The password from sign-up or an unverified sign-in, kept in memory only, so
 * the verify step can sign in without asking for it again.
 */
let pending: { email: string; password: string } | null = null

export function rememberPassword(email: string, password: string) {
  pending = { email, password }
}

export function clearRememberedPassword() {
  pending = null
}

/** Neon Auth sign-in, then `GET /me` for the allowlist. */
export async function signInAndCheck(
  email: string,
  password: string
): Promise<Result<SignInOutcome>> {
  const signedIn = await api.signIn(email, password)
  if (!signedIn.ok) return signedIn
  if (signedIn.data === "unverified") {
    rememberPassword(email, password)
    return { ok: true, data: { kind: "unverified" } }
  }
  clearRememberedPassword()
  const me = await api.getMe()
  if (!me.ok) return me
  return {
    ok: true,
    data: { kind: me.data.kind === "member" ? "signed-in" : "refused" },
  }
}

/** Confirms the emailed code, then signs in with the remembered password if there is one. */
export async function verifyAndSignIn(
  email: string,
  code: string
): Promise<Result<SignInOutcome>> {
  const verified = await api.verifyEmail(email, code)
  if (!verified.ok) return verified
  if (pending?.email === email) return signInAndCheck(email, pending.password)
  return { ok: true, data: { kind: "verified" } }
}
