import { ArrowLeft, LogOut } from "lucide-react"

import { Button } from "@/components/ui/button"
import { getInitials, type UserProfile } from "@/lib/workspace"

type StandaloneHeaderProps = {
  user: UserProfile
  onNavigate: (path: string) => void
  onSignOut: () => void
  backTo?: string
  backLabel?: string
  showAccount?: boolean
}

export function StandaloneHeader({
  user,
  onNavigate,
  onSignOut,
  backTo,
  backLabel,
  showAccount = true,
}: StandaloneHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background px-4 md:px-8">
      <div className="flex items-center gap-3">
        {backTo && backLabel ? (
          <>
            <button
              type="button"
              onClick={() => onNavigate(backTo)}
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>{backLabel}</span>
            </button>
            <span
              className="hidden h-4 w-px bg-border sm:inline-block"
              aria-hidden="true"
            />
          </>
        ) : null}

        <button
          type="button"
          onClick={() => onNavigate("/organizations")}
          className="inline-flex items-center gap-2 text-left"
        >
          <span className="inline-flex size-6 items-center justify-center rounded-sm bg-primary font-mono text-xs font-semibold text-primary-foreground">
            S
          </span>
          <span
            className={
              backTo
                ? "hidden text-sm font-semibold text-foreground sm:inline"
                : "text-sm font-semibold text-foreground"
            }
          >
            SaaS Starter
          </span>
        </button>
      </div>

      <div className="flex items-center gap-3">
        {showAccount ? (
          <button
            type="button"
            onClick={() => onNavigate("/account")}
            className="hidden items-center gap-2 rounded-md px-2 py-1 transition-colors hover:bg-muted sm:flex"
          >
            <span className="flex size-6 items-center justify-center rounded-sm bg-primary/10 font-mono text-xs font-medium text-primary">
              {getInitials(user.name)}
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              {user.email}
            </span>
          </button>
        ) : null}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onSignOut}
          className="rounded-md"
        >
          <LogOut className="size-3.5" aria-hidden="true" />
          <span>Sign out</span>
        </Button>
      </div>
    </header>
  )
}
