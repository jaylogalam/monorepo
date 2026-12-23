import { ArrowLeft, LogOut, User } from "lucide-react"

import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu"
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

      <Menu>
        <MenuTrigger
          aria-label="Account menu"
          className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-primary/10 font-mono text-xs font-medium text-primary transition-colors hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {getInitials(user.name)}
        </MenuTrigger>
        <MenuContent align="end" className="w-56">
          <div className="px-2.5 py-1.5">
            <div className="truncate text-xs font-medium text-foreground">
              {user.name}
            </div>
            <div className="truncate font-mono text-xs text-muted-foreground">
              {user.email}
            </div>
          </div>
          <MenuSeparator />
          {showAccount ? (
            <>
              <MenuItem onClick={() => onNavigate("/account")}>
                <User className="size-3.5" aria-hidden="true" />
                <span>Account</span>
              </MenuItem>
              <MenuSeparator />
            </>
          ) : null}
          <MenuItem onClick={onSignOut}>
            <LogOut className="size-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </MenuItem>
        </MenuContent>
      </Menu>
    </header>
  )
}
