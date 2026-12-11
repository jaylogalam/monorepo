import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"

import type { Role } from "../mocks/scenarioStore"
import { Wordmark } from "./BrandPanel"

export function AppHeader({
  email,
  role,
  onSignOut,
}: {
  email: string
  role: Role
  onSignOut: () => void
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-card px-6 py-3">
      <Wordmark className="text-primary" />
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="break-all">{email}</span>
        <Badge variant="secondary">{role}</Badge>
        <Button
          variant="outline"
          size="sm"
          className="min-h-11 sm:min-h-0"
          onClick={onSignOut}
        >
          Sign out
        </Button>
      </div>
    </header>
  )
}
