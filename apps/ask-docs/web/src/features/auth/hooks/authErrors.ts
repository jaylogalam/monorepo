import type { AuthErrorCode } from "../types"

/** Form-level messages, shown as toasts. */
const formErrors: Partial<Record<AuthErrorCode, string>> = {
  "wrong-credentials": "Wrong email or password",
  network: "Can't reach the server. Check your connection and try again.",
  unknown: "Something went wrong. Try again in a moment.",
}

/** Messages shown under the code field. */
const codeErrors: Partial<Record<AuthErrorCode, string>> = {
  "wrong-code": "That code is incorrect. Check the email and try again.",
  "expired-code": "That code has expired. Request a new one.",
  "too-many-tries": "Too many attempts. Request a new code to try again.",
}

const codesByNeonCode: Record<string, AuthErrorCode> = {
  INVALID_CREDENTIALS: "wrong-credentials",
  INVALID_EMAIL_OR_PASSWORD: "wrong-credentials",
  USER_ALREADY_EXISTS: "email-taken",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "email-taken",
  EMAIL_EXISTS: "email-taken",
  INVALID_OTP: "wrong-code",
  OTP_EXPIRED: "expired-code",
  TOO_MANY_ATTEMPTS: "too-many-tries",
}

/** Maps an error thrown by an `api/` call to the error the pages show. */
function toAuthErrorCode(error: unknown): AuthErrorCode {
  const { code, message } = error as { code?: string; message?: string }
  const known = code && codesByNeonCode[code.toUpperCase()]
  if (known) return known
  if (error instanceof TypeError || /fetch|network/i.test(message ?? ""))
    return "network"
  return "unknown"
}

/** What a form shows for the error of a failed mutation, if there is one. */
export function describeAuthError(error: unknown) {
  const code = error ? toAuthErrorCode(error) : null
  return {
    error: code,
    /** The error as a toast message, if it is a form-level one. */
    formError: code ? formErrors[code] : undefined,
    /** The error as a message under the code field, if it is a code one. */
    codeError: code ? codeErrors[code] : undefined,
  }
}
