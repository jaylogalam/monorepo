import { authClient, clearJwtCache } from "@/lib/auth"
import { clearPendingEmail } from "@/features/auth/api/pending-email"

export type ActionErrorKind = "error" | "warning" | "locked"

export type ActionError = {
  code: string
  message: string
  kind: ActionErrorKind
}

export type ActionResult<T = void> =
  { ok: true; data: T } | { ok: false; error: ActionError }

type RawAuthError = {
  code?: string
  status?: number
  message?: string
  error?: { code?: string; status?: number; message?: string }
}

function getErrorCode(failure: unknown): string {
  if (typeof failure !== "object" || failure === null) return ""
  const raw = failure as RawAuthError
  const code = raw.code ?? raw.error?.code ?? ""
  return code.toUpperCase()
}

function getErrorStatus(failure: unknown): number | undefined {
  if (typeof failure !== "object" || failure === null) return undefined
  const raw = failure as RawAuthError
  return raw.status ?? raw.error?.status
}

function isNetworkFailure(failure: unknown): boolean {
  if (failure instanceof TypeError) return true
  if (typeof failure !== "object" || failure === null) return false
  const message = (failure as RawAuthError).message ?? ""
  return /failed to fetch|networkerror|network request failed/i.test(message)
}

function fail(
  code: string,
  message: string,
  kind: ActionErrorKind = "error"
): ActionResult<never> {
  return { ok: false, error: { code, message, kind } }
}

function mapCommonError(
  failure: unknown,
  fallbackMessage: string
): ActionResult<never> {
  if (isNetworkFailure(failure)) {
    return fail(
      "NETWORK_ERROR",
      "Unable to reach the sign-in service. Check your connection and try again."
    )
  }
  const code = getErrorCode(failure)
  if (code === "TOO_MANY_REQUESTS" || getErrorStatus(failure) === 429) {
    return fail(
      "TOO_MANY_REQUESTS",
      "Too many requests. Wait a moment and try again."
    )
  }
  return fail(code || "UNKNOWN_ERROR", fallbackMessage)
}

async function runAuthCall(
  call: () => Promise<{ error: unknown }>
): Promise<{ ok: true } | { ok: false; failure: unknown }> {
  try {
    const { error } = await call()
    if (error) return { ok: false, failure: error }
    return { ok: true }
  } catch (failure) {
    return { ok: false, failure }
  }
}

export async function signInWithPassword(
  email: string,
  password: string
): Promise<ActionResult> {
  const result = await runAuthCall(() =>
    authClient.signIn.email({ email: email.trim(), password })
  )
  if (result.ok) {
    clearJwtCache()
    return { ok: true, data: undefined }
  }

  const code = getErrorCode(result.failure)
  if (code === "EMAIL_NOT_VERIFIED") {
    return fail(
      "EMAIL_NOT_VERIFIED",
      "Verify your email before signing in.",
      "warning"
    )
  }
  if (
    code === "INVALID_EMAIL_OR_PASSWORD" ||
    code === "INVALID_CREDENTIALS" ||
    code === "USER_NOT_FOUND"
  ) {
    return fail(code, "Wrong email or password")
  }
  return mapCommonError(result.failure, "Wrong email or password")
}

export async function signUpWithPassword(
  email: string,
  password: string
): Promise<ActionResult> {
  const trimmedEmail = email.trim()
  const name = trimmedEmail.split("@")[0] || trimmedEmail
  const result = await runAuthCall(() =>
    authClient.signUp.email({ email: trimmedEmail, password, name })
  )
  if (result.ok) {
    return { ok: true, data: undefined }
  }

  const code = getErrorCode(result.failure)
  if (
    code === "USER_ALREADY_EXISTS" ||
    code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
  ) {
    return fail(
      code,
      "An account with this email already exists. Sign in instead."
    )
  }
  if (code === "PASSWORD_TOO_SHORT" || code === "INVALID_PASSWORD") {
    return fail(code, "Password must be at least 8 characters.")
  }
  return mapCommonError(
    result.failure,
    "Could not create account. Please try again."
  )
}

function mapOtpFailure(failure: unknown): ActionResult<never> {
  const code = getErrorCode(failure)
  if (
    code === "TOO_MANY_ATTEMPTS" ||
    code === "MAX_ATTEMPTS_EXCEEDED" ||
    code === "TOO_MANY_REQUESTS" ||
    getErrorStatus(failure) === 429
  ) {
    return fail(
      "TOO_MANY_ATTEMPTS",
      "Too many tries. Code entry is locked for 15 minutes. Request a new code below.",
      "locked"
    )
  }
  if (code === "OTP_EXPIRED" || code === "EXPIRED_OTP") {
    return fail(code, "This code has expired. Request a new code.", "warning")
  }
  if (code === "INVALID_OTP") {
    return fail(code, "Wrong code. Check your email and try again.")
  }
  return mapCommonError(failure, "Wrong code. Check your email and try again.")
}

export async function verifyEmailCode(
  email: string,
  otp: string
): Promise<ActionResult> {
  const result = await runAuthCall(() =>
    authClient.emailOtp.verifyEmail({ email: email.trim(), otp })
  )
  if (result.ok) {
    clearJwtCache()
    return { ok: true, data: undefined }
  }
  return mapOtpFailure(result.failure)
}

export async function resendVerificationCode(
  email: string
): Promise<ActionResult> {
  const result = await runAuthCall(() =>
    authClient.emailOtp.sendVerificationOtp({
      email: email.trim(),
      type: "email-verification",
    })
  )
  if (result.ok) return { ok: true, data: undefined }
  return mapCommonError(
    result.failure,
    "Could not send a new code. Please try again."
  )
}

export async function sendPasswordResetCode(
  email: string
): Promise<ActionResult> {
  const result = await runAuthCall(() =>
    authClient.emailOtp.sendVerificationOtp({
      email: email.trim(),
      type: "forget-password",
    })
  )
  if (result.ok) return { ok: true, data: undefined }

  // FR-30: never reveal whether the email has an account.
  const code = getErrorCode(result.failure)
  if (
    isNetworkFailure(result.failure) ||
    code === "TOO_MANY_REQUESTS" ||
    getErrorStatus(result.failure) === 429
  ) {
    return mapCommonError(
      result.failure,
      "Could not send a reset code. Please try again."
    )
  }
  return { ok: true, data: undefined }
}

export async function resetPasswordWithCode(
  email: string,
  otp: string,
  password: string
): Promise<ActionResult> {
  const result = await runAuthCall(() =>
    authClient.emailOtp.resetPassword({
      email: email.trim(),
      otp,
      password,
    })
  )
  if (result.ok) return { ok: true, data: undefined }

  const code = getErrorCode(result.failure)
  if (code === "PASSWORD_TOO_SHORT" || code === "INVALID_PASSWORD") {
    return fail(code, "Password must be at least 8 characters.")
  }
  return mapOtpFailure(result.failure)
}

export async function signOutSession(): Promise<void> {
  clearJwtCache()
  clearPendingEmail()
  await authClient.signOut()
}
