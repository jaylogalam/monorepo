import { attempt, authClient, has } from "@/lib/auth"

import { toAuthErrorCode } from "./toAuthErrorCode"
import type { Result } from "../types"

/** Neon Auth sign-in. "unverified" means Neon Auth refused it and sent a new code. */
export async function signIn(
  email: string,
  password: string
): Promise<Result<"signed-in" | "unverified">> {
  const failure = await attempt(() =>
    authClient.signIn.email({ email, password })
  )
  if (!failure) return { ok: true, data: "signed-in" }
  if (has(failure, "EMAIL_NOT_CONFIRMED", "EMAIL_NOT_VERIFIED"))
    return { ok: true, data: "unverified" }
  return { ok: false, code: toAuthErrorCode(failure) }
}
