import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  LogOut,
  MoreVertical,
  Plus,
} from "lucide-react"
import * as React from "react"

import { StandaloneHeader } from "@/components/standalone-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import {
  getInitials,
  isSoleOwner,
  PLANS,
  type Organization,
  type UserProfile,
  type UserSession,
} from "@/lib/workspace"

type UserAccountPageProps = {
  user: UserProfile
  orgs: Organization[]
  sessions: UserSession[]
  onNavigate: (path: string) => void
  onSignOut: () => void
  onUpdateProfile: (name: string) => void
  onUpdatePassword: (
    currentPassword: string,
    newPassword: string
  ) => string | void
  onLeaveOrg: (orgId: string) => void
  onRevokeSession: (sessionId: string) => void
}

export function UserAccountPage({
  user,
  orgs,
  sessions,
  onNavigate,
  onSignOut,
  onUpdateProfile,
  onUpdatePassword,
  onLeaveOrg,
  onRevokeSession,
}: UserAccountPageProps) {
  const [nameInput, setNameInput] = React.useState(user.name)
  const [currentPassword, setCurrentPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [banner, setBanner] = React.useState<{
    type: "success" | "warning"
    message: string
  } | null>(null)

  const primaryOrg = orgs[0]
  const backTo = primaryOrg ? `/${primaryOrg.slug}/projects` : "/organizations"
  const backLabel = primaryOrg
    ? `Back to ${primaryOrg.name}`
    : "Back to organizations"

  const soleOwnedOrg = orgs.find((o) => isSoleOwner(o.members))

  function handleProfileSubmit(event: React.FormEvent) {
    event.preventDefault()
    const nextName = nameInput.trim() || user.name
    onUpdateProfile(nextName)
    setBanner({
      type: "success",
      message: `Profile updated for ${nextName}.`,
    })
  }

  function handlePasswordSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (newPassword.length > 0 && newPassword.length < 8) {
      setBanner({
        type: "warning",
        message: "New password must be at least 8 characters.",
      })
      return
    }
    const message = onUpdatePassword(currentPassword, newPassword)
    setCurrentPassword("")
    setNewPassword("")
    setBanner({
      type: "success",
      message:
        message ?? "Password updated. Other active sessions remain signed in.",
    })
  }

  function handleLeave(org: Organization) {
    if (isSoleOwner(org.members)) {
      setBanner({
        type: "warning",
        message: `Cannot leave ${org.name} while you are the sole remaining Owner. Promote another member to Owner first.`,
      })
      return
    }
    onLeaveOrg(org.id)
    setBanner({
      type: "success",
      message: `You left ${org.name}.`,
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <StandaloneHeader
        user={user}
        onNavigate={onNavigate}
        onSignOut={onSignOut}
        backTo={backTo}
        backLabel={backLabel}
      />

      <main className="flex-1">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 py-6 md:px-8 md:py-8">
          {/* Page Header */}
          <header className="flex flex-col gap-1 border-b border-border pb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Account and profile
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage your personal profile, active sessions, and organization
              memberships.
            </p>
          </header>

          {/* Action Feedback Banner */}
          {banner ? (
            <div
              role="status"
              className={
                banner.type === "warning"
                  ? "flex items-center justify-between gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
                  : "flex items-center justify-between gap-3 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200"
              }
            >
              <div className="flex items-center gap-2">
                {banner.type === "warning" ? (
                  <AlertTriangle
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{banner.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="shrink-0 text-xs font-medium hover:underline"
              >
                Dismiss
              </button>
            </div>
          ) : null}

          {/* Two-Column Grid */}
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Left 2/3 */}
            <div className="flex min-w-0 flex-col gap-8 lg:col-span-8">
              {/* Profile Details */}
              <section className="flex flex-col gap-6 border-b border-border pb-8">
                <div className="flex items-center gap-4">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-md bg-primary/10 font-mono text-base font-medium text-primary">
                    {getInitials(user.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-foreground">
                        {user.name}
                      </h2>
                      {user.verified ? (
                        <Badge variant="success" dot>
                          Verified
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                      {user.email} · User ID {user.id}
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleProfileSubmit}
                  className="flex flex-col gap-4"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="input-full-name"
                        className="text-xs font-medium text-foreground"
                      >
                        Full name
                      </label>
                      <Input
                        id="input-full-name"
                        type="text"
                        required
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="input-email"
                        className="text-xs font-medium text-foreground"
                      >
                        Email address
                      </label>
                      <Input
                        id="input-email"
                        type="email"
                        value={user.email}
                        readOnly
                        className="cursor-not-allowed bg-muted font-mono text-xs text-muted-foreground"
                      />
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Email verification and sign-in credentials are managed by
                    Better Auth.
                  </p>

                  <div className="flex justify-end pt-1">
                    <Button type="submit" className="rounded-md">
                      Save profile
                    </Button>
                  </div>
                </form>
              </section>

              {/* Organization Memberships */}
              <section className="flex flex-col gap-4 border-b border-border pb-8">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight text-foreground">
                      Organization memberships
                    </h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Workspaces you belong to and your role in each tenant.
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onNavigate("/onboarding")}
                    className="shrink-0 rounded-md"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span>New organization</span>
                  </Button>
                </div>

                <div className="w-full overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead className="border-b border-border">
                      <tr>
                        <th
                          scope="col"
                          className="py-2.5 pr-4 text-xs font-medium text-muted-foreground"
                        >
                          Organization
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-2.5 text-xs font-medium text-muted-foreground"
                        >
                          Role
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-2.5 text-xs font-medium text-muted-foreground"
                        >
                          Plan
                        </th>
                        <th scope="col" className="w-10 py-2.5 pl-4">
                          <span className="sr-only">Row actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {orgs.map((org) => {
                        const sole = isSoleOwner(org.members)
                        return (
                          <tr
                            key={org.id}
                            className="transition-colors hover:bg-muted/40"
                          >
                            <td className="py-3.5 pr-4 text-sm font-medium text-foreground">
                              {org.name}
                            </td>
                            <td className="px-4 py-3.5">
                              <Badge
                                variant={
                                  org.currentUserRole === "Owner"
                                    ? "info"
                                    : "default"
                                }
                              >
                                {org.currentUserRole}
                              </Badge>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                              {PLANS[org.plan].name}
                            </td>
                            <td className="py-3.5 pl-4 text-right">
                              <Menu>
                                <MenuTrigger
                                  aria-label={`Actions for ${org.name}`}
                                  className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                  <MoreVertical
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                </MenuTrigger>
                                <MenuContent>
                                  <MenuItem
                                    onClick={() =>
                                      onNavigate(`/${org.slug}/projects`)
                                    }
                                  >
                                    <ExternalLink
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>Open workspace</span>
                                  </MenuItem>
                                  <MenuItem
                                    destructive={!sole}
                                    onClick={() => handleLeave(org)}
                                  >
                                    <LogOut
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>Leave organization</span>
                                  </MenuItem>
                                </MenuContent>
                              </Menu>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Danger Zone */}
              <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex flex-col gap-1">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Delete personal account
                  </h2>
                  <p className="text-xs text-pretty text-muted-foreground">
                    {soleOwnedOrg ? (
                      <>
                        Transfer ownership of{" "}
                        <strong className="font-medium text-foreground">
                          {soleOwnedOrg.name}
                        </strong>{" "}
                        before deleting your account, as you are its sole
                        remaining Owner.
                      </>
                    ) : (
                      "Self-serve account deletion is deferred to the next release."
                    )}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  disabled
                  className="shrink-0 rounded-md"
                >
                  Delete account
                </Button>
              </section>
            </div>

            {/* Right 1/3 Rail */}
            <aside className="flex flex-col gap-8 lg:col-span-4 lg:border-l lg:border-border lg:pl-8">
              {/* Password */}
              <section className="flex flex-col gap-4 border-b border-border pb-8">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight text-foreground">
                      Password
                    </h2>
                    <p className="mt-0.5 text-xs text-balance text-muted-foreground">
                      Update your personal sign-in password.
                    </p>
                  </div>
                  <Badge className="font-mono">Configured</Badge>
                </div>

                <form
                  onSubmit={handlePasswordSubmit}
                  className="flex flex-col gap-3"
                >
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="current-password"
                      className="text-xs font-medium text-foreground"
                    >
                      Current password
                    </label>
                    <Input
                      id="current-password"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••••••"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="new-password"
                      className="text-xs font-medium text-foreground"
                    >
                      New password
                    </label>
                    <Input
                      id="new-password"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="outline"
                    className="mt-1 w-full rounded-md"
                  >
                    Update password
                  </Button>
                </form>
              </section>

              {/* Active Sessions */}
              <section className="flex flex-col gap-4">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Active sessions
                  </h2>
                  <p className="mt-0.5 text-xs text-balance text-muted-foreground">
                    Signed-in browsers holding an active session cookie.
                  </p>
                </div>

                <div className="flex flex-col divide-y divide-border">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      className="flex items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-foreground">
                          {session.device}
                        </div>
                        <div className="truncate font-mono text-xs text-muted-foreground">
                          {session.meta}
                        </div>
                      </div>
                      {session.current ? (
                        <Badge variant="success">Active</Badge>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onRevokeSession(session.id)
                            setBanner({
                              type: "success",
                              message: `Revoked ${session.device} session.`,
                            })
                          }}
                          className="shrink-0 text-xs font-medium whitespace-nowrap text-primary hover:underline"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </aside>
          </div>
        </div>
      </main>
    </div>
  )
}
