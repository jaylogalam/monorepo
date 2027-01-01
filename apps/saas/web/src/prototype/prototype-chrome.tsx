import type * as React from "react"

import type { Organization, Role, Route } from "@/lib/workspace"
import { PROTOTYPE_CONFIG, type BillingPreviewState } from "@/prototype/config"
import { PrototypeControls } from "@/prototype/prototype-controls"

type PrototypeChromeProps = {
  route: Route
  activeOrg: Organization | undefined
  signOutBanner: boolean
  onDismissSignOutBanner: () => void
  onNavigate: (path: string) => void
  onChangeRole: (role: Role) => void
  onChangeBillingPreview: (state: BillingPreviewState) => void
  children: React.ReactNode
}

export function PrototypeChrome({
  route,
  activeOrg,
  signOutBanner,
  onDismissSignOutBanner,
  onNavigate,
  onChangeRole,
  onChangeBillingPreview,
  children,
}: PrototypeChromeProps) {
  if (!PROTOTYPE_CONFIG.enabled) {
    return <>{children}</>
  }

  return (
    <>
      {signOutBanner ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 border-b border-border bg-muted px-4 py-2 text-xs text-foreground md:px-8"
        >
          <span>{PROTOTYPE_CONFIG.messages.signedOutBanner}</span>
          <button
            type="button"
            onClick={onDismissSignOutBanner}
            className="font-medium underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {children}

      {PROTOTYPE_CONFIG.showControls ? (
        <PrototypeControls
          route={route}
          activeOrg={activeOrg}
          onNavigate={onNavigate}
          onChangeRole={onChangeRole}
          onChangeBillingPreview={onChangeBillingPreview}
        />
      ) : null}
    </>
  )
}
