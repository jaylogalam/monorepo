import type { ReactNode } from "react"
import { Navigate } from "react-router"

import { useAuthSession } from "@/features/auth/api/session"

export function RedirectIfSignedIn({ children }: { children: ReactNode }) {
  const { data: session, isPending } = useAuthSession()

  if (!isPending && session?.user) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
