import { useQuery } from "@tanstack/react-query"

import { authClient } from "@/lib/auth"

import { getMe } from "../api"
import type { MemberState } from "../types"

/** The Neon Auth session, checked against the allowlist with `GET /me`. */
export function useMember(): MemberState {
  const { data: session, isPending } = authClient.useSession()
  const userId = session?.user.id
  const me = useQuery({
    queryKey: ["me", userId],
    queryFn: getMe,
    enabled: !!userId,
    retry: false,
  })

  if (isPending) return { status: "loading" }
  if (!userId) return { status: "signed-out" }
  if (me.isError) return { status: "error" }
  if (!me.data) return { status: "loading" }
  if (me.data.kind === "refused")
    return { status: "refused", email: session.user.email }
  return { status: "member", user: me.data.user }
}
