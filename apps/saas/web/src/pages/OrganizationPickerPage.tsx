import { ArrowRight, Plus } from "lucide-react"

import { StandaloneHeader } from "@/components/standalone-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  PLANS,
  type Organization,
  type PendingUserInvite,
  type UserProfile,
} from "@/lib/workspace"

type OrganizationPickerPageProps = {
  orgs: Organization[]
  pendingInvites: PendingUserInvite[]
  user: UserProfile
  onNavigate: (path: string) => void
  onSignOut: () => void
  onAcceptInvite: (inviteId: string) => void
  onDeclineInvite: (inviteId: string) => void
}

export function OrganizationPickerPage({
  orgs,
  pendingInvites,
  user,
  onNavigate,
  onSignOut,
  onAcceptInvite,
  onDeclineInvite,
}: OrganizationPickerPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <StandaloneHeader
        user={user}
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />

      <main className="flex flex-1 items-start justify-center px-4 py-8 md:py-12">
        <div className="flex w-full max-w-2xl flex-col gap-8">
          {/* Your organizations */}
          <section className="flex flex-col gap-4 pt-4 pb-2">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-balance text-foreground">
                Your organizations
              </h1>
              <Button
                type="button"
                onClick={() => onNavigate("/onboarding")}
                className="shrink-0 rounded-md"
              >
                <Plus className="size-3" aria-hidden="true" />
                <p>New organization</p>
              </Button>
            </div>

            <div className="divide-y divide-border border-t border-b border-border">
              {orgs.map((org) => {
                return (
                  <button
                    key={org.id}
                    type="button"
                    onClick={() => onNavigate(`/${org.slug}/projects`)}
                    className="group flex w-full items-center justify-between gap-4 px-3 py-4 text-left transition-colors duration-150 hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-md text-sm font-semibold transition-transform duration-150 group-hover:scale-105",
                          org.currentUserRole === "Owner"
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-foreground"
                        )}
                      >
                        {org.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="truncate text-sm font-medium text-foreground">
                          {org.name}
                        </span>
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                          {PLANS[org.plan].name} plan · {org.projects.length}{" "}
                          projects
                        </span>
                      </div>
                    </div>

                    <ArrowRight
                      className="size-4 shrink-0 text-muted-foreground/60 transition-all duration-150 group-hover:translate-x-1 group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </button>
                )
              })}
            </div>
          </section>

          {/* Pending Invitations */}
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  Pending invitations
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Workspaces that invited {user.email}.
                </p>
              </div>
              <Badge className="font-mono tabular-nums">
                {pendingInvites.length}
              </Badge>
            </div>

            {pendingInvites.length > 0 ? (
              <div className="divide-y divide-border border-t border-b border-border">
                {pendingInvites.map((invite) => (
                  <div
                    key={invite.id}
                    className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium text-foreground">
                        {invite.orgName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Invited as{" "}
                        <strong className="font-medium text-foreground">
                          {invite.role}
                        </strong>{" "}
                        · {invite.expires}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onDeclineInvite(invite.id)}
                        className="rounded-md"
                      >
                        Decline
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onAcceptInvite(invite.id)}
                        className="rounded-md"
                      >
                        Accept &amp; open
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="border-t border-border py-3 text-xs text-muted-foreground">
                No pending organization invitations.
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
