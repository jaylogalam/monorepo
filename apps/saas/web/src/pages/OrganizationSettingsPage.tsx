import { CheckCircle2, Lock } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { WorkspaceShell } from "@/components/workspace-shell"
import {
  getRolePermissions,
  isSoleOwner,
  validateSlug,
  type Organization,
  type UserProfile,
} from "@/lib/workspace"

type OrganizationSettingsPageProps = {
  org: Organization
  orgs: Organization[]
  user: UserProfile
  onNavigate: (path: string, options?: { replace?: boolean }) => void
  onSignOut: () => void
  onUpdateSettings: (name: string, slug: string) => void
  onLeaveOrg: () => void
}

export function OrganizationSettingsPage({
  org,
  orgs,
  user,
  onNavigate,
  onSignOut,
  onUpdateSettings,
  onLeaveOrg,
}: OrganizationSettingsPageProps) {
  const [nameInput, setNameInput] = React.useState(org.name)
  const [slugInput, setSlugInput] = React.useState(org.slug)
  const [slugError, setSlugError] = React.useState<string | null>(null)
  const [savedBanner, setSavedBanner] = React.useState<string | null>(null)

  const perms = getRolePermissions(org.currentUserRole)
  const soleOwner = isSoleOwner(org.members)
  const otherSlugs = orgs.filter((o) => o.id !== org.id).map((o) => o.slug)

  function handleSlugChange(value: string) {
    setSlugInput(value)
    setSavedBanner(null)
    setSlugError(validateSlug(value.trim(), otherSlugs))
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!perms.canEditSettings) {
      return
    }
    const nextName = nameInput.trim()
    const nextSlug = slugInput.trim()
    const err = validateSlug(nextSlug, otherSlugs)
    if (!nextName || err) {
      setSlugError(err || "Organization name is required.")
      return
    }
    onUpdateSettings(nextName, nextSlug)
    if (nextSlug !== org.slug) {
      onNavigate(`/${nextSlug}/settings`, { replace: true })
    }
    setSlugError(null)
    setSavedBanner(`Saved. Workspace URLs now use /${nextSlug}.`)
  }

  function handleReset() {
    setNameInput(org.name)
    setSlugInput(org.slug)
    setSlugError(null)
    setSavedBanner(null)
  }

  return (
    <WorkspaceShell
      org={org}
      orgs={orgs}
      user={user}
      activeNav="settings"
      onNavigate={onNavigate}
      onSignOut={onSignOut}
    >
      {/* Header */}
      <header className="flex flex-col gap-1 border-b border-border pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Organization settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Configure your workspace identity, URL slug, and membership
          boundaries.
        </p>
      </header>

      {/* Restricted Notice */}
      {!perms.canEditSettings ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-md border border-border bg-muted/50 px-4 py-3 text-sm text-foreground"
        >
          <Lock
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span>
            Only <strong className="font-medium">Owners</strong> and{" "}
            <strong className="font-medium">Admins</strong> can edit
            organization settings or rename the slug.
          </span>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-col gap-8">
        {/* Workspace Identity */}
        <section className="flex flex-col gap-6 border-b border-border pb-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Workspace identity
            </h2>
            <p className="text-xs text-muted-foreground">
              Update the display name and globally unique URL slug for this
              organization.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex max-w-md flex-col gap-1.5">
              <label
                htmlFor="input-org-name"
                className="text-xs font-medium text-foreground"
              >
                Organization name
              </label>
              <Input
                id="input-org-name"
                type="text"
                required
                disabled={!perms.canEditSettings}
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value)
                  setSavedBanner(null)
                }}
              />
            </div>

            <div className="flex max-w-md flex-col gap-1.5">
              <label
                htmlFor="input-org-slug"
                className="text-xs font-medium text-foreground"
              >
                URL slug
              </label>
              <div className="flex items-stretch overflow-hidden rounded-md border border-input focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30">
                <span className="inline-flex shrink-0 items-center border-r border-border bg-muted px-3 font-mono text-xs text-muted-foreground select-none">
                  app.saasstarter.dev/
                </span>
                <Input
                  id="input-org-slug"
                  type="text"
                  required
                  disabled={!perms.canEditSettings}
                  value={slugInput}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  aria-describedby="slug-help slug-error"
                  className="rounded-none border-0 font-mono text-sm focus-visible:ring-0"
                />
              </div>
              <p id="slug-help" className="text-xs text-muted-foreground">
                3 to 48 lowercase letters, digits, or hyphens. Renaming updates
                links immediately without redirecting old URLs.
              </p>
              {slugError ? (
                <p
                  id="slug-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {slugError}
                </p>
              ) : null}
            </div>

            <div className="flex max-w-md items-center justify-between gap-2 rounded-md bg-muted px-3 py-2.5">
              <span className="text-xs font-medium text-muted-foreground">
                Workspace URL
              </span>
              <span className="truncate font-mono text-xs text-foreground">
                /{slugInput.trim() || "..."}/projects
              </span>
            </div>

            {savedBanner ? (
              <div
                role="status"
                className="flex max-w-md items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200"
              >
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                <span>{savedBanner}</span>
              </div>
            ) : null}

            <div className="flex items-center gap-2 pt-1">
              <Button
                type="submit"
                disabled={!perms.canEditSettings}
                className="rounded-md"
              >
                Save changes
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!perms.canEditSettings}
                onClick={handleReset}
                className="rounded-md"
              >
                Reset
              </Button>
            </div>
          </form>
        </section>

        {/* Leave Organization */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Leave organization
            </h2>
            <p className="max-w-lg text-xs text-pretty text-muted-foreground">
              {soleOwner
                ? `You are the sole remaining Owner of ${org.name}. Promote another member to Owner before leaving this workspace.`
                : `Leaving ${org.name} removes your access immediately. You can rejoin only via a new invite.`}
            </p>
          </div>

          <Button
            type="button"
            variant="destructive"
            disabled={soleOwner}
            onClick={onLeaveOrg}
            className="shrink-0 rounded-md"
          >
            Leave organization
          </Button>
        </section>
      </div>
    </WorkspaceShell>
  )
}
