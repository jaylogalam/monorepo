import { Popover } from "@base-ui/react/popover"
import { Moon, SlidersHorizontal, Sun } from "lucide-react"

import { useTheme } from "@/components/theme-provider"
import { cn } from "@/lib/utils"
import type { Organization, Role, Route } from "@/lib/workspace"
import { PROTOTYPE_CONFIG, type BillingPreviewState } from "@/prototype/config"

type PrototypeControlsProps = {
  route: Route
  activeOrg: Organization | undefined
  onNavigate: (path: string) => void
  onChangeRole: (role: Role) => void
  onChangeBillingPreview: (state: BillingPreviewState) => void
}

const ROLES: Role[] = ["Owner", "Admin", "Member", "Viewer"]

const BILLING_STATES: Array<{ value: BillingPreviewState; label: string }> = [
  { value: "active", label: "Active" },
  { value: "confirming", label: "Confirming" },
  { value: "past_due", label: "Past due" },
  { value: "over_limit", label: "Over limit" },
]

export function PrototypeControls({
  route,
  activeOrg,
  onNavigate,
  onChangeRole,
  onChangeBillingPreview,
}: PrototypeControlsProps) {
  const { theme, setTheme } = useTheme()
  const slug = activeOrg?.slug ?? PROTOTYPE_CONFIG.defaultSlug

  const currentBillingPreview: BillingPreviewState = !activeOrg
    ? "active"
    : activeOrg.plan === "free" && activeOrg.projects.length > 5
      ? "over_limit"
      : activeOrg.billingStatus

  const screenLinks: Array<{
    label: string
    path: string
    active: boolean
  }> = [
    {
      label: "Projects",
      path: `/${slug}/projects`,
      active: route.screen === "projects",
    },
    {
      label: "Members",
      path: `/${slug}/members`,
      active: route.screen === "members",
    },
    {
      label: "Usage",
      path: `/${slug}/usage`,
      active: route.screen === "usage",
    },
    {
      label: "Billing",
      path: `/${slug}/billing`,
      active: route.screen === "billing",
    },
    {
      label: "Upgrade plan",
      path: `/${slug}/billing/upgrade`,
      active: route.screen === "upgrade",
    },
    {
      label: "Settings",
      path: `/${slug}/settings`,
      active: route.screen === "settings",
    },
    {
      label: "Org picker",
      path: "/organizations",
      active: route.screen === "picker",
    },
    {
      label: "Onboarding",
      path: "/onboarding",
      active: route.screen === "onboarding",
    },
    {
      label: "User account",
      path: "/account",
      active: route.screen === "account",
    },
  ]

  return (
    <div className="fixed right-4 bottom-4 z-40">
      <Popover.Root>
        <Popover.Trigger className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background/95 px-3 text-xs font-medium text-foreground shadow-md backdrop-blur-xs transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
          <SlidersHorizontal
            className="size-3.5 text-primary"
            aria-hidden="true"
          />
          <span>Prototype states</span>
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Positioner
            align="end"
            side="top"
            sideOffset={8}
            className="z-50"
          >
            <Popover.Popup className="w-80 rounded-lg border border-border bg-popover p-4 text-popover-foreground shadow-xl outline-none">
              <div className="mb-3 flex items-center justify-between">
                <Popover.Title className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  UI Prototype Controls
                </Popover.Title>
                <button
                  type="button"
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-xs font-medium hover:bg-muted"
                >
                  {theme === "dark" ? (
                    <>
                      <Sun className="size-3.5" aria-hidden="true" />
                      <span>Light</span>
                    </>
                  ) : (
                    <>
                      <Moon className="size-3.5" aria-hidden="true" />
                      <span>Dark</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-col gap-3">
                <div>
                  <div className="mb-1.5 text-xs font-medium text-foreground">
                    Screens
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {screenLinks.map((item) => (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => onNavigate(item.path)}
                        className={cn(
                          "rounded-sm border px-2 py-1 text-left text-xs transition-colors",
                          item.active
                            ? "border-primary bg-primary/10 font-medium text-primary"
                            : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {activeOrg ? (
                  <>
                    <div>
                      <div className="mb-1.5 text-xs font-medium text-foreground">
                        Role in {activeOrg.name}
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {ROLES.map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => onChangeRole(role)}
                            className={cn(
                              "rounded-sm border px-2 py-1 text-xs transition-colors",
                              activeOrg.currentUserRole === role
                                ? "border-primary bg-primary/10 font-medium text-primary"
                                : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                            )}
                          >
                            {role}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 text-xs font-medium text-foreground">
                        Billing &amp; quota state
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {BILLING_STATES.map((item) => (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() => onChangeBillingPreview(item.value)}
                            className={cn(
                              "rounded-sm border px-2 py-1 text-left text-xs transition-colors",
                              currentBillingPreview === item.value
                                ? "border-primary bg-primary/10 font-medium text-primary"
                                : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                            )}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  )
}
