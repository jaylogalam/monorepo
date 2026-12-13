import type { AuthErrorCode } from "./AuthErrorCode"

/** What every auth call returns instead of throwing. */
export type Result<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: AuthErrorCode }
