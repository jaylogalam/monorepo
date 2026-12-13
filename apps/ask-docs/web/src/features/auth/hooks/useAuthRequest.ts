import { useState } from "react"

import type { AuthErrorCode, Result } from "../types"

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

/** Busy and error state for a form's auth requests. */
export function useAuthRequest() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<AuthErrorCode | null>(null)

  /** Runs `call` with the busy state; calls `onSuccess` or keeps the error. */
  async function run<T>(
    call: () => Promise<Result<T>>,
    onSuccess: (data: T) => void
  ) {
    setBusy(true)
    setError(null)
    const result = await call()
    setBusy(false)
    if (result.ok) onSuccess(result.data)
    else setError(result.code)
  }

  return {
    busy,
    error,
    /** The error as a toast message, if it is a form-level one. */
    formError: error ? formErrors[error] : undefined,
    /** The error as a message under the code field, if it is a code one. */
    codeError: error ? codeErrors[error] : undefined,
    setError,
    run,
  }
}
