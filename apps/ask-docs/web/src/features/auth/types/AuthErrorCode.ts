/** Every failure the auth pages can show. */
export type AuthErrorCode =
  | "wrong-credentials"
  | "email-taken"
  | "wrong-code"
  | "expired-code"
  | "too-many-tries"
  | "network"
  | "unknown"
