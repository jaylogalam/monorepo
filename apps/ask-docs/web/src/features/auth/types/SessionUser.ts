import type { Role } from "./Role"

/** The signed-in member as `GET /me` reports them. */
export type SessionUser = { email: string; role: Role }
