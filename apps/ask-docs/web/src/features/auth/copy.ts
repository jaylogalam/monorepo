import type { AuthErrorCode } from "./mocks/mockAuthClient"

/** Form-level messages (shown in an Alert above the fields). */
export const formErrors: Partial<Record<AuthErrorCode, string>> = {
  "wrong-credentials": "Wrong email or password",
  network: "Can't reach the server. Check your connection and try again.",
}

/** Messages shown under the code field. */
export const codeErrors: Partial<Record<AuthErrorCode, string>> = {
  "wrong-code": "That code is incorrect. Check the email and try again.",
  "expired-code": "That code has expired. Request a new one.",
  "too-many-tries": "Too many attempts. Request a new code to try again.",
}

export const passwordRule = "At least 8 characters"
export const passwordChanged =
  "Password changed. Sign in with your new password."
export const askEmpty =
  "No questions yet. Search and answers arrive once documents are uploaded."
