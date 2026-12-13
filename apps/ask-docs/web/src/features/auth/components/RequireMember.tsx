import type { ReactNode } from "react"
import { Navigate } from "react-router"

import type { SessionUser } from "../types"
import { useMember } from "../hooks"

/** Renders `children` for a signed-in, allowlisted user; sends everyone else to sign-in or the refusal. */
export function RequireMember({
  children,
}: {
  children: (user: SessionUser) => ReactNode
}) {
  const member = useMember()
  switch (member.status) {
    case "loading":
      return (
        <p role="status" className="p-6 text-sm text-muted-foreground">
          Checking your session…
        </p>
      )
    case "signed-out":
      return <Navigate to="/sign-in" replace />
    case "refused":
      return (
        <Navigate
          to={`/refused?email=${encodeURIComponent(member.email)}`}
          replace
        />
      )
    case "error":
      return (
        <p role="alert" className="p-6 text-sm text-destructive">
          Something went wrong. Try again in a moment.
        </p>
      )
    case "member":
      return children(member.user)
  }
}
