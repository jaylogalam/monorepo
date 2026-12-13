import { useEffect, useState } from "react"

import { authClient } from "@/lib/auth"

import { getMe } from "../api"
import type { MemberState } from "../types"

/** The Neon Auth session, checked against the allowlist with `GET /me`. */
export function useMember(): MemberState {
  const { data: session, isPending } = authClient.useSession()
  const userId = session?.user.id
  const email = session?.user.email ?? ""
  const [me, setMe] = useState<{ userId: string; state: MemberState }>()

  useEffect(() => {
    if (!userId) return
    let current = true
    getMe().then((result): void => {
      if (!current) return
      const state: MemberState = !result.ok
        ? { status: "error" }
        : result.data.kind === "refused"
          ? { status: "refused", email }
          : { status: "member", user: result.data.user }
      setMe({ userId, state })
    })
    return () => {
      current = false
    }
  }, [userId, email])

  if (isPending) return { status: "loading" }
  if (!userId) return { status: "signed-out" }
  if (me?.userId !== userId) return { status: "loading" }
  return me.state
}
