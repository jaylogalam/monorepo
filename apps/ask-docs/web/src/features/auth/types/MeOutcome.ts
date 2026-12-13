import type { SessionUser } from "./SessionUser"

/** What `GET /me` says about the signed-in email. */
export type MeOutcome =
  | { kind: "member"; user: SessionUser }
  /** The email isn't on the allowlist (403). */
  | { kind: "refused" }
