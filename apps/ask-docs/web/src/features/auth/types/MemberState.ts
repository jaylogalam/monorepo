import type { SessionUser } from "./SessionUser"

/** The signed-in member as a signed-in page sees them. */
export type MemberState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "refused"; email: string }
  | { status: "member"; user: SessionUser }
  | { status: "error" }
