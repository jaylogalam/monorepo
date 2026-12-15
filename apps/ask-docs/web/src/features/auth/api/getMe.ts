import { authClient } from "@/lib/auth"

const API_URL = import.meta.env.VITE_API_URL.replace(/\/$/, "")

interface MeResponse {
  email: string
  role: "admin" | "member"
}

type MeOutcome = { kind: "member"; user: MeResponse } | { kind: "refused" }

/** `GET /me`: the member with their role, or "refused" when the email isn't on the allowlist (403). */
export async function getMe(): Promise<MeOutcome> {
  const { data: session } = await authClient.getSession()
  const token = session?.session.token
  const response = await fetch(`${API_URL}/me`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })

  if (response.status === 403) return { kind: "refused" }

  if (!response.ok) throw new Error(`GET /me failed: ${response.status}`)

  const { email, role } = (await response.json()) as MeResponse
  return { kind: "member", user: { email, role } }
}
