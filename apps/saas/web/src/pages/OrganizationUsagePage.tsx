import { AlertTriangle, CreditCard } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { WorkspaceShell } from "@/components/workspace-shell"
import {
  getQuotaStatus,
  getRolePermissions,
  PLANS,
  type Organization,
  type UserProfile,
} from "@/lib/workspace"

type OrganizationUsagePageProps = {
  org: Organization
  orgs: Organization[]
  user: UserProfile
  onNavigate: (path: string) => void
  onSignOut: () => void
}

export function OrganizationUsagePage({
  org,
  orgs,
  user,
  onNavigate,
  onSignOut,
}: OrganizationUsagePageProps) {
  const perms = getRolePermissions(org.currentUserRole)
  const quota = getQuotaStatus(org)
  const plan = PLANS[org.plan]

  const projPercent =
    quota.projectsLimit === null
      ? Math.min(100, quota.projectsUsed * 5)
      : Math.min(
          100,
          Math.round((quota.projectsUsed / quota.projectsLimit) * 100)
        )

  const memPercent =
    quota.membersLimit === null
      ? Math.min(100, quota.membersUsed * 5)
      : Math.min(
          100,
          Math.round((quota.membersUsed / quota.membersLimit) * 100)
        )

  const rows = [
    {
      name: "Active projects",
      used: String(quota.activeProjects),
      limit:
        quota.projectsLimit === null
          ? "Unlimited"
          : String(quota.projectsLimit),
      over: quota.projectsOver,
    },
    {
      name: "Archived projects",
      used: String(quota.archivedProjects),
      limit: "Shared with projects",
      over: quota.projectsOver,
    },
    {
      name: "Active members",
      used: String(quota.activeMembers),
      limit:
        quota.membersLimit === null ? "Unlimited" : String(quota.membersLimit),
      over: quota.membersOver,
    },
    {
      name: "Pending invitations",
      used: String(quota.pendingInvites),
      limit: "Shared with seats",
      over: quota.membersOver,
    },
  ]

  return (
    <WorkspaceShell
      org={org}
      orgs={orgs}
      user={user}
      activeNav="usage"
      onNavigate={onNavigate}
      onSignOut={onSignOut}
    >
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Usage and quotas
          </h1>
          <p className="text-sm text-muted-foreground">
            Track active projects, member seats, and pending invitations against
            your plan limits.
          </p>
        </div>

        {perms.canSeeBilling ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => onNavigate(`/${org.slug}/billing`)}
            className="shrink-0 rounded-md"
          >
            <CreditCard className="size-4" aria-hidden="true" />
            <span>Manage billing</span>
          </Button>
        ) : null}
      </header>

      {/* Over-limit Banner */}
      {quota.isOverLimit ? (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center dark:text-amber-200"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
            <span>
              Workspace is on {plan.name} with {quota.projectsUsed} of{" "}
              {quota.projectsLimit ?? "∞"} projects and {quota.membersUsed} of{" "}
              {quota.membersLimit ?? "∞"} members. Existing records stay intact;
              creating projects or inviting members is blocked until under limit
              or upgraded.
            </span>
          </div>
          {perms.canSeeBilling ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigate(`/${org.slug}/billing`)}
              className="shrink-0 rounded-md bg-background"
            >
              Upgrade in billing
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="flex min-w-0 flex-col gap-8">
        {/* Usage Meters */}
        <section className="flex flex-col gap-6 border-b border-border pb-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  {plan.name} plan
                </h2>
                {quota.isOverLimit ? (
                  <Badge variant="warning" dot>
                    Over limit
                  </Badge>
                ) : (
                  <Badge variant="success" dot>
                    Within limits
                  </Badge>
                )}
              </div>
              <p className="font-mono text-xs text-muted-foreground tabular-nums">
                {quota.projectsLimit ?? "Unlimited"} projects ·{" "}
                {quota.membersLimit ?? "Unlimited"} member seats ·{" "}
                {org.renewsLabel}
              </p>
            </div>

            {!perms.canSeeBilling ? (
              <span className="text-xs text-muted-foreground">
                Ask an Owner to upgrade limits
              </span>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Projects
                </span>
                <span className="font-mono text-xs text-foreground tabular-nums">
                  {quota.projectsUsed} / {quota.projectsLimit ?? "Unlimited"}
                </span>
              </div>
              <Progress
                value={projPercent}
                aria-label="Projects quota usage"
                indicatorClassName={
                  quota.projectsOver ? "bg-amber-500" : undefined
                }
              />
              <span className="text-xs text-muted-foreground">
                {quota.activeProjects} active, {quota.archivedProjects}{" "}
                archived. Both count toward quota.
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Members &amp; pending invites
                </span>
                <span className="font-mono text-xs text-foreground tabular-nums">
                  {quota.membersUsed} / {quota.membersLimit ?? "Unlimited"}
                </span>
              </div>
              <Progress
                value={memPercent}
                aria-label="Members quota usage"
                indicatorClassName={
                  quota.membersOver ? "bg-amber-500" : undefined
                }
              />
              <span className="text-xs text-muted-foreground">
                {quota.activeMembers} active members, {quota.pendingInvites}{" "}
                pending invites.
              </span>
            </div>
          </div>
        </section>

        {/* Quota Breakdown Table */}
        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Quota breakdown
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Live counts synced from your organization workspace.
            </p>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-border">
                <tr>
                  <th
                    scope="col"
                    className="py-3 pr-4 text-xs font-medium text-muted-foreground"
                  >
                    Resource
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-xs font-medium text-muted-foreground"
                  >
                    Used
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-xs font-medium text-muted-foreground"
                  >
                    Plan limit
                  </th>
                  <th
                    scope="col"
                    className="py-3 pl-4 text-right text-xs font-medium text-muted-foreground"
                  >
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => (
                  <tr
                    key={row.name}
                    className="transition-colors hover:bg-muted/40"
                  >
                    <td className="py-3.5 pr-4 text-sm font-medium text-foreground">
                      {row.name}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-foreground tabular-nums">
                      {row.used}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-muted-foreground tabular-nums">
                      {row.limit}
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      {row.over ? (
                        <Badge variant="warning">Over cap</Badge>
                      ) : (
                        <Badge variant="success">Within limit</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </WorkspaceShell>
  )
}
