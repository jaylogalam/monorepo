import {
  BarChart3,
  Check,
  ChevronsUpDown,
  CreditCard,
  FolderOpen,
  LogOut,
  Menu as MenuIcon,
  Plus,
  Settings,
  Users,
} from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu"
import { cn } from "@/lib/utils"
import {
  getInitials,
  getRolePermissions,
  PLANS,
  type Organization,
  type UserProfile,
} from "@/lib/workspace"

export type WorkspaceNavKey =
  "projects" | "members" | "usage" | "billing" | "settings"

type WorkspaceShellProps = {
  org: Organization
  orgs: Organization[]
  user: UserProfile
  activeNav: WorkspaceNavKey
  onNavigate: (path: string) => void
  onSignOut: () => void
  mobileAction?: React.ReactNode
  contentClassName?: string
  children: React.ReactNode
}

export function WorkspaceShell({
  org,
  orgs,
  user,
  activeNav,
  onNavigate,
  onSignOut,
  mobileAction,
  contentClassName,
  children,
}: WorkspaceShellProps) {
  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const perms = getRolePermissions(org.currentUserRole)
  const totalSeats = org.members.length + org.invites.length

  const navItems: Array<{
    key: WorkspaceNavKey
    label: string
    path: string
    icon: React.ComponentType<{ className?: string }>
    count?: number
    visible: boolean
  }> = [
    {
      key: "projects",
      label: "Projects",
      path: `/${org.slug}/projects`,
      icon: FolderOpen,
      count: org.projects.length,
      visible: true,
    },
    {
      key: "members",
      label: "Members",
      path: `/${org.slug}/members`,
      icon: Users,
      count: totalSeats,
      visible: true,
    },
    {
      key: "usage",
      label: "Usage",
      path: `/${org.slug}/usage`,
      icon: BarChart3,
      visible: true,
    },
    {
      key: "billing",
      label: "Billing",
      path: `/${org.slug}/billing`,
      icon: CreditCard,
      visible: perms.canSeeBilling,
    },
    {
      key: "settings",
      label: "Settings",
      path: `/${org.slug}/settings`,
      icon: Settings,
      visible: perms.canSeeSettings,
    },
  ]

  function switchOrg(targetOrg: Organization) {
    const targetPerms = getRolePermissions(targetOrg.currentUserRole)
    if (activeNav === "billing" && !targetPerms.canSeeBilling) {
      onNavigate(`/${targetOrg.slug}/projects`)
      return
    }
    if (activeNav === "settings" && !targetPerms.canSeeSettings) {
      onNavigate(`/${targetOrg.slug}/projects`)
      return
    }
    onNavigate(`/${targetOrg.slug}/${activeNav}`)
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground md:flex-row">
      {/* Mobile Top Bar (< 768px) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background px-4 md:hidden">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Open navigation"
            onClick={() => setDrawerOpen(true)}
            className="rounded-md"
          >
            <MenuIcon className="size-5" aria-hidden="true" />
          </Button>
          <span className="text-sm font-semibold text-foreground">
            {org.name}
          </span>
        </div>
        {mobileAction}
      </header>

      {/* Desktop Left Sidebar (240px) */}
      <aside className="hidden min-h-screen justify-between border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex md:w-60 md:shrink-0 md:flex-col">
        <div className="flex flex-col gap-6 p-4">
          {/* Brand + Workspace Switcher */}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onNavigate("/organizations")}
              className="flex items-center gap-2 rounded-md px-2 py-1 text-left transition-colors hover:bg-sidebar-accent"
            >
              <span className="inline-flex size-6 items-center justify-center rounded-sm bg-primary font-mono text-xs font-semibold text-primary-foreground">
                S
              </span>
              <span className="text-sm font-semibold">SaaS Starter</span>
            </button>

            <Menu>
              <MenuTrigger
                aria-label="Switch organization"
                className="flex w-full items-center justify-between gap-2 rounded-md border border-border bg-background px-2.5 py-2 text-left transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-foreground">
                    {org.name}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {PLANS[org.plan].name} plan
                  </div>
                </div>
                <ChevronsUpDown
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </MenuTrigger>
              <MenuContent align="start" className="w-52">
                {orgs.map((item) => (
                  <MenuItem
                    key={item.id}
                    onClick={() => switchOrg(item)}
                    className="justify-between py-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">
                        {item.name}
                      </div>
                      <div className="truncate text-xs font-normal text-muted-foreground">
                        {PLANS[item.plan].name} plan
                      </div>
                    </div>
                    {item.id === org.id ? (
                      <Check
                        className="size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                  </MenuItem>
                ))}
                <MenuSeparator />
                <MenuItem onClick={() => onNavigate("/organizations")}>
                  All organizations
                </MenuItem>
                <MenuItem onClick={() => onNavigate("/onboarding")}>
                  <Plus className="size-3.5" aria-hidden="true" />
                  <span>New organization</span>
                </MenuItem>
              </MenuContent>
            </Menu>
          </div>

          {/* Primary Navigation */}
          <nav
            aria-label="Workspace navigation"
            className="flex flex-col gap-1"
          >
            {navItems
              .filter((item) => item.visible)
              .map((item) => {
                const Icon = item.icon
                const isActive = activeNav === item.key
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => onNavigate(item.path)}
                    className={cn(
                      "flex h-9 w-full items-center justify-between rounded-md px-2.5 text-sm font-medium transition-colors",
                      isActive
                        ? "border border-border bg-background text-foreground shadow-2xs"
                        : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Icon
                        className={cn(
                          "size-4",
                          isActive ? "text-primary" : "text-current"
                        )}
                      />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.count === "number" ? (
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {item.count}
                      </span>
                    ) : null}
                  </button>
                )
              })}
          </nav>
        </div>

        {/* Account Footer */}
        <div className="border-t border-sidebar-border p-4">
          <div className="flex items-center justify-between gap-2 px-1 py-1">
            <button
              type="button"
              onClick={() => onNavigate("/account")}
              className="flex min-w-0 flex-1 items-center gap-2 rounded-md p-1 text-left transition-colors hover:bg-sidebar-accent"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-primary/10 font-mono text-xs font-medium text-primary">
                {getInitials(user.name)}
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-foreground">
                  {user.name}
                </div>
                <div className="truncate text-xs text-muted-foreground">
                  {user.email}
                </div>
              </div>
            </button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Sign out"
              title="Sign out"
              onClick={onSignOut}
              className="rounded-md text-muted-foreground"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DialogContent variant="drawer">
          <div className="mb-6 flex items-center justify-between pr-8">
            <DialogTitle>{org.name}</DialogTitle>
          </div>

          <nav className="flex flex-1 flex-col gap-1">
            {navItems
              .filter((item) => item.visible)
              .map((item) => {
                const Icon = item.icon
                const isActive = activeNav === item.key
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false)
                      onNavigate(item.path)
                    }}
                    className={cn(
                      "flex h-9 w-full items-center justify-between rounded-md px-3 text-sm font-medium",
                      isActive
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Icon
                        className={cn(
                          "size-4",
                          isActive ? "text-primary" : "text-current"
                        )}
                      />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.count === "number" ? (
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {item.count}
                      </span>
                    ) : null}
                  </button>
                )
              })}

            <div className="my-3 h-px bg-border" />

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false)
                onNavigate("/organizations")
              }}
              className="flex h-9 w-full items-center gap-2 rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            >
              Switch organization
            </button>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false)
                onNavigate("/account")
              }}
              className="flex h-9 w-full items-center gap-2 rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            >
              Account &amp; profile
            </button>
          </nav>

          <div className="border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full rounded-md"
              onClick={() => {
                setDrawerOpen(false)
                onSignOut()
              }}
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Main Content */}
      <main className="min-w-0 flex-1 bg-background">
        <div
          className={cn(
            "mx-auto flex max-w-[1440px] flex-col gap-8 px-4 py-6 md:px-8 md:py-8",
            contentClassName
          )}
        >
          {children}
        </div>
      </main>
    </div>
  )
}
