import { ApiError, apiRequest } from "@/lib/api"

import type { MeOutcome, Result, SessionUser } from "../types"

/** `GET /me`: the member with their role, or "refused" when the email isn't on the allowlist (403). */
export async function getMe(): Promise<Result<MeOutcome>> {
  try {
    const { email, role } = await apiRequest<SessionUser>("/me")
    return { ok: true, data: { kind: "member", user: { email, role } } }
  } catch (error) {
    if (error instanceof ApiError && error.status === 403)
      return { ok: true, data: { kind: "refused" } }
    return {
      ok: false,
      code: error instanceof ApiError ? "unknown" : "network",
    }
  }
}
