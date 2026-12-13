import { attempt, authClient } from "@/lib/auth"

import { toAuthErrorCode } from "./toAuthErrorCode"
import type { Result } from "../types"

/** Creates a Neon Auth account; Neon Auth emails a verification code. */
export async function signUp(email: string, password: string): Promise<Result> {
  const failure = await attempt(() =>
    authClient.signUp.email({
      email,
      password,
      name: email.split("@")[0] ?? email,
    })
  )
  return failure
    ? { ok: false, code: toAuthErrorCode(failure) }
    : { ok: true, data: undefined }
}
