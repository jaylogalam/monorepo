import { attempt, authClient } from "@/lib/auth"

import { toAuthErrorCode } from "./toAuthErrorCode"
import type { Result } from "../types"

/** Sets a new password with the emailed reset code. */
export async function resetPassword(
  email: string,
  code: string,
  password: string
): Promise<Result> {
  const failure = await attempt(() =>
    authClient.emailOtp.resetPassword({ email, otp: code, password })
  )
  return failure
    ? { ok: false, code: toAuthErrorCode(failure) }
    : { ok: true, data: undefined }
}
