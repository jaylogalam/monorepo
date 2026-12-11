import type { ReactNode } from "react"
import { Link } from "react-router"

import { Button } from "@workspace/ui/components/button"

export function AuthSwitchLink({
  to,
  children,
}: {
  to: string
  children: ReactNode
}) {
  return (
    <Button
      variant="link"
      className="min-h-11 sm:min-h-0"
      nativeButton={false}
      render={<Link to={to} />}
    >
      {children}
    </Button>
  )
}
