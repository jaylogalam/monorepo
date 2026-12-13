import { attempt, authClient } from "@/lib/auth"

import { toAuthErrorCode } from "./toAuthErrorCode"
import type { Result } from "../types"

/** Confirms the emailed verification code with Neon Auth. */
export async function verifyEmail(
  email: string,
  code: string
): Promise<Result> {
  const failure = await attempt(() =>
    authClient.emailOtp.verifyEmail({ email, otp: code })
  )
  return failure
    ? { ok: false, code: toAuthErrorCode(failure) }
    : { ok: true, data: undefined }
}
