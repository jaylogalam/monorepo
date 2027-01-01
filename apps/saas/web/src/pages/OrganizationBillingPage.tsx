import {
  AlertTriangle,
  ExternalLink,
  Info,
  Lock,
  RefreshCw,
} from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { WorkspaceShell } from "@/components/workspace-shell"
import {
  formatPlanPrice,
  getQuotaStatus,
  getRolePermissions,
  PLANS,
  type BillingInterval,
  type Organization,
  type PlanId,
  type UserProfile,
} from "@/lib/workspace"

type OrganizationBillingPageProps = {
  org: Organization
  orgs: Organization[]
  user: UserProfile
  onNavigate: (path: string) => void
  onSignOut: () => void
  onSetInterval: (interval: BillingInterval) => void
  onRefreshSync: () => void
  onOpenBillingPortal: (reason: "update_payment" | "manage") => string | void
}

const PLAN_ORDER: PlanId[] = ["free", "pro", "team"]

export function OrganizationBillingPage({
  org,
  orgs,
  user,
  onNavigate,
  onSignOut,
  onSetInterval,
  onRefreshSync,
  onOpenBillingPortal,
}: OrganizationBillingPageProps) {
  const [portalNotice, setPortalNotice] = React.useState<string | null>(null)
  const perms = getRolePermissions(org.currentUserRole)
  const quota = getQuotaStatus(org)
  const activePlan = PLANS[org.plan]

  const statusBadge = quota.isOverLimit
    ? { variant: "warning" as const, label: "Over limit" }
    : org.billingStatus === "confirming"
      ? { variant: "info" as const, label: "Syncing" }
      : org.billingStatus === "past_due"
        ? { variant: "warning" as const, label: "Past due" }
        : { variant: "success" as const, label: "Active" }

  const metaText =
    org.plan === "free"
      ? "Free plan · $0/month"
      : `${formatPlanPrice(org.plan, org.billingInterval)} · ${
          org.billingStatus === "past_due"
            ? "Renewal payment failed"
            : org.renewsLabel
        }`

  return (
    <WorkspaceShell
      org={org}
      orgs={orgs}
      user={user}
      activeNav="billing"
      onNavigate={onNavigate}
      onSignOut={onSignOut}
    >
      {/* Header */}
      <header className="flex flex-col gap-1 border-b border-border pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Billing and plans
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your organization subscription, billing cycle, and hosted
          Stripe checkout.
        </p>
      </header>

      {/* Dynamic Status Banners */}
      {org.billingStatus === "confirming" ? (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-md border border-primary/25 bg-primary/8 px-4 py-3 text-sm text-foreground sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2.5">
            <RefreshCw
              className="size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              Confirming your subscription… Refreshing automatically, or click
              Refresh if it takes longer than 15 s.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefreshSync}
            className="shrink-0 rounded-md bg-background"
          >
            Refresh status
          </Button>
        </div>
      ) : null}

      {org.billingStatus === "past_due" ? (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center dark:text-amber-200"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
            <span>
              {perms.canManageBilling
                ? "Renewal payment failed. Update your payment method in the billing portal before the workspace reverts to Free."
                : "Renewal payment failed. Ask an organization Owner to update the payment method."}
            </span>
          </div>
          {perms.canManageBilling ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const notice = onOpenBillingPortal("update_payment")
                if (notice) {
                  setPortalNotice(notice)
                }
              }}
              className="shrink-0 rounded-md bg-background"
            >
              Update payment
            </Button>
          ) : null}
        </div>
      ) : null}

      {quota.isOverLimit ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
        >
          <Info className="size-4 shrink-0" aria-hidden="true" />
          <span>
            Workspace is on {activePlan.name} with {quota.projectsUsed} of{" "}
            {quota.projectsLimit} projects and {quota.membersUsed} of{" "}
            {quota.membersLimit} members. Existing records stay intact; adding
            new ones is blocked until under limit or upgraded.
          </span>
        </div>
      ) : null}

      {!perms.canManageBilling ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-md border border-border bg-muted/50 px-4 py-3 text-sm text-foreground"
        >
          <Lock
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span>
            Only an organization <strong className="font-medium">Owner</strong>{" "}
            can start checkout, change plans, or open the billing portal. View
            resource quotas under Usage.
          </span>
        </div>
      ) : null}

      {portalNotice ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted/50 px-4 py-3 text-sm text-foreground"
        >
          <span>{portalNotice}</span>
          <button
            type="button"
            onClick={() => setPortalNotice(null)}
            className="text-xs font-medium hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-col gap-8">
        {/* Current Plan Summary */}
        <section className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                {activePlan.name} plan
              </h2>
              <Badge variant={statusBadge.variant} dot>
                {statusBadge.label}
              </Badge>
            </div>
            <p className="font-mono text-xs text-muted-foreground tabular-nums">
              {metaText}
            </p>
          </div>

          {perms.canManageBilling ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const notice = onOpenBillingPortal("manage")
                if (notice) {
                  setPortalNotice(notice)
                }
              }}
              className="shrink-0 rounded-md"
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              <span>Open billing portal</span>
            </Button>
          ) : null}
        </section>

        {/* Available Plans */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                Available plans
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Checkout and plan changes are handled via hosted Stripe
                sessions.
              </p>
            </div>

            <Tabs
              value={org.billingInterval}
              onValueChange={(value) =>
                onSetInterval(String(value) as BillingInterval)
              }
            >
              <TabsList aria-label="Billing interval">
                <TabsTrigger value="monthly">Monthly</TabsTrigger>
                <TabsTrigger value="annual">
                  <span>Annual</span>
                  <span className="font-mono text-xs text-primary">-17%</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-border">
                <tr>
                  <th
                    scope="col"
                    className="py-3 pr-4 text-xs font-medium text-muted-foreground"
                  >
                    Plan
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-medium text-muted-foreground"
                  >
                    Members
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-medium text-muted-foreground"
                  >
                    Projects
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-xs font-medium text-muted-foreground"
                  >
                    Price
                  </th>
                  <th
                    scope="col"
                    className="py-3 pl-4 text-right text-xs font-medium text-muted-foreground"
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {PLAN_ORDER.map((planId) => {
                  const plan = PLANS[planId]
                  const isCurrent = plan.id === org.plan
                  return (
                    <tr
                      key={plan.id}
                      className={
                        isCurrent
                          ? "bg-primary/5"
                          : "transition-colors hover:bg-muted/40"
                      }
                    >
                      <td className="py-3.5 pr-4 text-sm font-medium text-foreground">
                        {plan.name}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground tabular-nums">
                        {plan.membersLimit ?? "Unlimited"}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground tabular-nums">
                        {plan.projectsLimit ?? "Unlimited"}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-foreground tabular-nums">
                        {formatPlanPrice(plan.id, org.billingInterval)}
                      </td>
                      <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                        {isCurrent ? (
                          <span className="font-mono text-xs text-muted-foreground">
                            Current plan
                          </span>
                        ) : !perms.canManageBilling ? (
                          <span className="text-xs text-muted-foreground">
                            Owner only
                          </span>
                        ) : plan.id === "free" ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              onNavigate(`/${org.slug}/billing/upgrade`)
                            }
                            className="rounded-md"
                          >
                            Manage in portal
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              onNavigate(`/${org.slug}/billing/upgrade`)
                            }
                            className="rounded-md"
                          >
                            Upgrade to {plan.name}
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </WorkspaceShell>
  )
}
