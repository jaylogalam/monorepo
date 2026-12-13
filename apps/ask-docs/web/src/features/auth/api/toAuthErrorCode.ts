import { has, isNetwork, type NeonAuthFailure } from "@/lib/auth"

import type { AuthErrorCode } from "../types"

/** Maps a Neon Auth failure to the error the pages show. */
export function toAuthErrorCode(failure: NeonAuthFailure): AuthErrorCode {
  if (has(failure, "INVALID_CREDENTIALS", "INVALID_EMAIL_OR_PASSWORD"))
    return "wrong-credentials"
  if (
    has(
      failure,
      "USER_ALREADY_EXISTS",
      "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
      "EMAIL_EXISTS"
    )
  )
    return "email-taken"
  if (has(failure, "INVALID_OTP")) return "wrong-code"
  if (has(failure, "OTP_EXPIRED")) return "expired-code"
  if (has(failure, "TOO_MANY_ATTEMPTS")) return "too-many-tries"
  if (isNetwork(failure)) return "network"
  return "unknown"
}
