/** Where a sign-in attempt leads. */
export type SignInOutcome =
  /** Signed in and on the allowlist. */
  | { kind: "signed-in" }
  /** Signed in, but `GET /me` refused the email. */
  | { kind: "refused" }
  /** The email isn't verified yet; Neon Auth has sent a new code. */
  | { kind: "unverified" }
  /** The email is verified, but the password is no longer in memory (page reload): sign in again. */
  | { kind: "verified" }
