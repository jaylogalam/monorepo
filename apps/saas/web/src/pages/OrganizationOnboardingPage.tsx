import { AlertTriangle, CheckCircle2 } from "lucide-react"
import * as React from "react"

import { StandaloneHeader } from "@/components/standalone-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  toSlug,
  validateSlug,
  type Organization,
  type PendingUserInvite,
  type UserProfile,
} from "@/lib/workspace"

type OrganizationOnboardingPageProps = {
  orgs: Organization[]
  pendingInvites: PendingUserInvite[]
  user: UserProfile
  onNavigate: (path: string) => void
  onSignOut: () => void
  onCreateOrg: (name: string, slug: string) => void
  onAcceptInvite: (inviteId: string) => void
  onDeclineInvite: (inviteId: string) => void
  defaultOrgName?: string
  defaultOrgSlug?: string
  freeOwnedCountOverride?: number
  onToggleFreeCapPreview?: () => void
}

export function OrganizationOnboardingPage({
  orgs,
  pendingInvites,
  user,
  onNavigate,
  onSignOut,
  onCreateOrg,
  onAcceptInvite,
  onDeclineInvite,
  defaultOrgName = "",
  defaultOrgSlug = "",
  freeOwnedCountOverride,
  onToggleFreeCapPreview,
}: OrganizationOnboardingPageProps) {
  const actualFreeOwned = orgs.filter(
    (o) => o.plan === "free" && o.currentUserRole === "Owner"
  ).length

  const [nameInput, setNameInput] = React.useState(defaultOrgName)
  const [slugInput, setSlugInput] = React.useState(defaultOrgSlug)
  const [slugEdited, setSlugEdited] = React.useState(false)
  const [slugError, setSlugError] = React.useState<string | null>(null)
  const [acceptedOrgName, setAcceptedOrgName] = React.useState<string | null>(
    null
  )

  const displayedFreeOwned = freeOwnedCountOverride ?? actualFreeOwned
  const atFreeLimit = displayedFreeOwned >= 2
  const takenSlugs = orgs.map((o) => o.slug)

  function handleNameChange(value: string) {
    setNameInput(value)
    if (!slugEdited) {
      const derived = toSlug(value)
      setSlugInput(derived)
      setSlugError(null)
    }
  }

  function handleSlugChange(value: string) {
    setSlugEdited(true)
    setSlugInput(value)
    setSlugError(validateSlug(value.trim(), takenSlugs))
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (atFreeLimit) {
      return
    }
    const trimmedName = nameInput.trim()
    const trimmedSlug = slugInput.trim()
    const err = validateSlug(trimmedSlug, takenSlugs)
    if (!trimmedName || err) {
      setSlugError(err || "Organization name is required.")
      return
    }
    onCreateOrg(trimmedName, trimmedSlug)
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <StandaloneHeader
        user={user}
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />

      <main className="flex flex-1 items-start justify-center px-4 py-8 md:py-12">
        <div className="flex w-full max-w-2xl flex-col gap-8">
          {/* Title + Free-Org Cap Indicator */}
          <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                Set up your workspace
              </h1>
              <p className="text-sm text-pretty text-muted-foreground">
                Create a new organization on the Free plan or accept a pending
                team invitation.
              </p>
            </div>

            {onToggleFreeCapPreview ? (
              <button
                type="button"
                onClick={onToggleFreeCapPreview}
                title="Click to toggle Free organization cap preview"
                className="inline-flex h-8 shrink-0 items-center rounded-md border border-border bg-muted px-3 font-mono text-xs whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground"
              >
                Free orgs: {displayedFreeOwned} / 2
              </button>
            ) : (
              <span className="inline-flex h-8 shrink-0 items-center rounded-md border border-border bg-muted px-3 font-mono text-xs whitespace-nowrap text-muted-foreground">
                Free orgs: {displayedFreeOwned} / 2
              </span>
            )}
          </div>

          {/* FR-8 Cap Alert */}
          {atFreeLimit ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
            >
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-0.5">
                <span className="font-medium">
                  Free organization limit reached
                </span>
                <span className="text-xs">
                  You already own 2 Free-plan organizations. Upgrade an existing
                  workspace to Pro or Team before creating another.
                </span>
              </div>
            </div>
          ) : null}

          {/* Create Organization */}
          <section className="flex flex-col gap-6 border-b border-border pb-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  Create an organization
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Starts on Free ($0/month) with up to 3 members and 5 projects.
                </p>
              </div>
              <Badge className="font-mono">Free tier</Badge>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="onboarding-org-name"
                  className="text-xs font-medium text-foreground"
                >
                  Organization name
                </label>
                <Input
                  id="onboarding-org-name"
                  type="text"
                  required
                  disabled={atFreeLimit}
                  value={nameInput}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Acme"
                  className="h-10"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="onboarding-org-slug"
                  className="text-xs font-medium text-foreground"
                >
                  URL slug
                </label>
                <div className="flex items-stretch overflow-hidden rounded-md border border-input focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30">
                  <span className="inline-flex shrink-0 items-center border-r border-border bg-muted px-3 font-mono text-xs text-muted-foreground select-none">
                    app.saasstarter.dev/
                  </span>
                  <Input
                    id="onboarding-org-slug"
                    type="text"
                    required
                    disabled={atFreeLimit}
                    value={slugInput}
                    onChange={(e) => handleSlugChange(e.target.value)}
                    aria-describedby="onboarding-slug-help onboarding-slug-error"
                    className="h-10 rounded-none border-0 font-mono text-sm focus-visible:ring-0"
                  />
                </div>
                <p
                  id="onboarding-slug-help"
                  className="text-xs text-muted-foreground"
                >
                  3 to 48 lowercase letters, digits, or hyphens. You will land
                  on{" "}
                  <span className="font-mono text-foreground">
                    /{slugInput.trim() || "..."}/projects
                  </span>
                  .
                </p>
                {slugError ? (
                  <p
                    id="onboarding-slug-error"
                    role="alert"
                    className="text-xs font-medium text-destructive"
                  >
                    {slugError}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="submit"
                  disabled={atFreeLimit}
                  className="rounded-md"
                >
                  Create organization
                </Button>
              </div>
            </form>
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

            {acceptedOrgName ? (
              <div className="flex items-center gap-2 border-t border-b border-border py-3.5 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                <span>Joined {acceptedOrgName}.</span>
              </div>
            ) : pendingInvites.length > 0 ? (
              <div className="divide-y divide-border border-t border-b border-border">
                {pendingInvites.map((invite) => (
                  <div
                    key={invite.id}
                    className="flex flex-col justify-between gap-4 py-3.5 sm:flex-row sm:items-center"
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
                        onClick={() => {
                          setAcceptedOrgName(invite.orgName)
                          onAcceptInvite(invite.id)
                        }}
                        className="rounded-md"
                      >
                        Accept invite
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
