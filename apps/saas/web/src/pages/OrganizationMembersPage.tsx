import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ListFilter,
  MoreVertical,
  Search,
  Send,
  Shield,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react"
import * as React from "react"

import { MemberAccessSheet } from "@/components/member-access-sheet"
import { RoleBadge, RoleSelector } from "@/components/role-selector"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu"
import { WorkspaceShell } from "@/components/workspace-shell"
import { cn } from "@/lib/utils"
import {
  canEditMember,
  getInitials,
  getQuotaStatus,
  getRolePermissions,
  PLANS,
  ROLE_ORDER,
  type Member,
  type Organization,
  type OrgInvite,
  type Role,
  type UserProfile,
} from "@/lib/workspace"

type StatusBanner = {
  message: string
  undo?: () => void
}

type OrganizationMembersPageProps = {
  org: Organization
  orgs: Organization[]
  user: UserProfile
  onNavigate: (path: string) => void
  onSignOut: () => void
  onChangeMemberRole: (memberId: string, role: Role) => void
  onRemoveMember: (memberId: string) => void
  onSendInvite: (email: string, role: Exclude<Role, "Owner">) => void
  onResendInvite: (inviteId: string) => void
  onRevokeInvite: (inviteId: string) => void
}

export function OrganizationMembersPage({
  org,
  orgs,
  user,
  onNavigate,
  onSignOut,
  onChangeMemberRole,
  onRemoveMember,
  onSendInvite,
  onResendInvite,
  onRevokeInvite,
}: OrganizationMembersPageProps) {
  const [search, setSearch] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState<Role | "All">("All")
  const [banner, setBanner] = React.useState<StatusBanner | null>(null)
  const [selectedMemberId, setSelectedMemberId] = React.useState<string | null>(
    null
  )
  const [removingMember, setRemovingMember] = React.useState<Member | null>(
    null
  )
  const [inviteOpen, setInviteOpen] = React.useState(false)
  const [inviteEmail, setInviteEmail] = React.useState("")
  const [inviteRole, setInviteRole] =
    React.useState<Exclude<Role, "Owner">>("Member")
  const [inviteError, setInviteError] = React.useState<string | null>(null)

  const perms = getRolePermissions(org.currentUserRole)
  const quota = getQuotaStatus(org)
  const ownerCount = org.members.filter((m) => m.role === "Owner").length
  const atMemberCap =
    quota.membersLimit !== null && quota.membersUsed >= quota.membersLimit
  const seatsRemaining =
    quota.membersLimit !== null
      ? Math.max(0, quota.membersLimit - quota.membersUsed)
      : null

  const selectedMember = selectedMemberId
    ? (org.members.find((m) => m.id === selectedMemberId) ?? null)
    : null

  const roleCounts = React.useMemo(() => {
    const counts: Record<Role, number> = {
      Owner: 0,
      Admin: 0,
      Member: 0,
      Viewer: 0,
    }
    for (const member of org.members) {
      counts[member.role] += 1
    }
    return counts
  }, [org.members])

  const query = search.trim().toLowerCase()
  const filteredMembers = org.members.filter((m) => {
    const matchesRole = roleFilter === "All" || m.role === roleFilter
    const matchesQuery =
      !query ||
      m.name.toLowerCase().includes(query) ||
      m.email.toLowerCase().includes(query)
    return matchesRole && matchesQuery
  })
  const filteredInvites = org.invites.filter(
    (i) => !query || i.email.toLowerCase().includes(query)
  )

  const assignableRoles: Role[] =
    org.currentUserRole === "Owner"
      ? ["Owner", "Admin", "Member", "Viewer"]
      : ["Member", "Viewer"]

  const inviteableRoles: Array<Exclude<Role, "Owner">> =
    org.currentUserRole === "Owner"
      ? ["Admin", "Member", "Viewer"]
      : ["Member", "Viewer"]

  function openInviteModal() {
    setInviteEmail("")
    setInviteRole("Member")
    setInviteError(null)
    setInviteOpen(true)
  }

  function handleSendInvite(event: React.FormEvent) {
    event.preventDefault()
    const email = inviteEmail.trim().toLowerCase()
    if (!email) {
      return
    }
    const dupMember = org.members.some((m) => m.email.toLowerCase() === email)
    const dupInvite = org.invites.some((i) => i.email.toLowerCase() === email)
    if (dupMember || dupInvite) {
      setInviteError("This email is already a member or has a pending invite.")
      return
    }
    if (atMemberCap) {
      setInviteError(
        "Plan member cap reached. Upgrade your plan for more seats."
      )
      return
    }
    onSendInvite(email, inviteRole)
    setInviteOpen(false)
    setBanner({ message: `Sent 7-day invite to ${email}.` })
  }

  function handleSaveRole(memberId: string, nextRole: Role) {
    const target = org.members.find((m) => m.id === memberId)
    if (!target || target.role === nextRole) {
      return
    }
    const previousRole = target.role
    const canUndo = !(target.isSelf && previousRole === "Owner")
    onChangeMemberRole(memberId, nextRole)
    setBanner({
      message: `Updated ${target.name} from ${previousRole} to ${nextRole}.`,
      undo: canUndo
        ? () => {
            onChangeMemberRole(memberId, previousRole)
            setBanner({
              message: `Reverted ${target.name} back to ${previousRole}.`,
            })
          }
        : undefined,
    })
  }

  function handleConfirmRemove() {
    if (!removingMember) {
      return
    }
    const target = removingMember
    onRemoveMember(target.id)
    setRemovingMember(null)
    if (selectedMemberId === target.id) {
      setSelectedMemberId(null)
    }
    setBanner({ message: `Removed ${target.name} from ${org.name}.` })
  }

  function handleResendInvite(invite: OrgInvite) {
    onResendInvite(invite.id)
    setBanner({ message: `Resent 7-day invitation link to ${invite.email}.` })
  }

  function handleRevokeInvite(invite: OrgInvite) {
    onRevokeInvite(invite.id)
    setBanner({ message: `Revoked invite for ${invite.email}. Seat freed.` })
  }

  function handleRowClick(
    event: React.MouseEvent<HTMLTableRowElement>,
    memberId: string
  ) {
    const target = event.target as HTMLElement
    if (target.closest('[data-row-action="true"]')) {
      return
    }
    setSelectedMemberId(memberId)
  }

  const seatLabel =
    quota.membersLimit !== null
      ? `${quota.membersUsed} / ${quota.membersLimit} seats`
      : `${quota.membersUsed} ${quota.membersUsed === 1 ? "seat" : "seats"}`

  return (
    <WorkspaceShell
      org={org}
      orgs={orgs}
      user={user}
      activeNav="members"
      onNavigate={onNavigate}
      onSignOut={onSignOut}
      contentClassName="max-w-4xl"
      mobileAction={
        perms.canInvite ? (
          <Button
            type="button"
            size="sm"
            onClick={openInviteModal}
            className="rounded-md"
          >
            <UserPlus className="size-4" aria-hidden="true" />
            <span>Invite</span>
          </Button>
        ) : null
      }
    >
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Members
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage workspace access, role boundaries, and 7-day invitations.
          </p>
        </div>

        <div className="hidden shrink-0 items-center gap-3 md:flex">
          <Badge
            variant={atMemberCap ? "warning" : "default"}
            className="px-2.5 py-1 font-mono text-xs tabular-nums"
          >
            {seatLabel}
          </Badge>
          {perms.canInvite ? (
            <Button
              type="button"
              onClick={openInviteModal}
              className="rounded-md"
            >
              <UserPlus className="size-4" aria-hidden="true" />
              <span>Invite member</span>
            </Button>
          ) : null}
        </div>
      </header>

      {/* Action Status Banner */}
      {banner ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            <span>{banner.message}</span>
          </div>
          <div className="flex items-center gap-3">
            {banner.undo ? (
              <button
                type="button"
                onClick={banner.undo}
                className="text-xs font-semibold underline-offset-2 hover:underline"
              >
                Undo
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-xs font-medium hover:underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      ) : null}

      {/* Members */}
      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex items-center justify-between gap-3 md:hidden">
          <Badge
            variant={atMemberCap ? "warning" : "default"}
            className="font-mono text-xs tabular-nums"
          >
            {seatLabel}
          </Badge>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name or email..."
              aria-label="Filter members"
              className="pl-9"
            />
          </div>

          <Menu>
            <MenuTrigger
              aria-label="Filter by role"
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                roleFilter === "All"
                  ? "border-input bg-background text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  : "border-primary/50 bg-primary/5 text-foreground"
              )}
            >
              <ListFilter className="size-3.5" aria-hidden="true" />
              <span>{roleFilter === "All" ? "Filter" : roleFilter}</span>
              {roleFilter !== "All" ? (
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {roleCounts[roleFilter]}
                </span>
              ) : null}
            </MenuTrigger>
            <MenuContent align="start" className="w-48">
              <MenuItem
                onClick={() => setRoleFilter("All")}
                className="justify-between"
              >
                <span className="flex items-center gap-2">
                  {roleFilter === "All" ? (
                    <Check
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                  ) : (
                    <span className="size-3.5" aria-hidden="true" />
                  )}
                  <span>All roles</span>
                </span>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {org.members.length}
                </span>
              </MenuItem>
              <MenuSeparator />
              {ROLE_ORDER.map((role) => (
                <MenuItem
                  key={role}
                  onClick={() => setRoleFilter(role)}
                  className="justify-between"
                >
                  <span className="flex items-center gap-2">
                    {roleFilter === role ? (
                      <Check
                        className="size-3.5 text-primary"
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="size-3.5" aria-hidden="true" />
                    )}
                    <span>{role}</span>
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {roleCounts[role]}
                  </span>
                </MenuItem>
              ))}
            </MenuContent>
          </Menu>

          {roleFilter !== "All" ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9 rounded-md px-2.5 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setRoleFilter("All")}
            >
              Clear
            </Button>
          ) : null}
        </div>

        {/* Members Table */}
        {filteredMembers.length > 0 ? (
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-border">
                <tr>
                  <th
                    scope="col"
                    className="py-2.5 pr-4 text-xs font-medium text-muted-foreground"
                  >
                    Member
                  </th>
                  <th
                    scope="col"
                    className="w-28 px-4 py-2.5 text-xs font-medium text-muted-foreground"
                  >
                    Role
                  </th>
                  <th scope="col" className="w-28 py-2.5 pl-4 text-right">
                    <span className="sr-only">Row actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredMembers.map((member) => {
                  const editable = canEditMember(
                    org.currentUserRole,
                    member,
                    ownerCount
                  )
                  return (
                    <tr
                      key={member.id}
                      onClick={(event) => handleRowClick(event, member.id)}
                      className="cursor-pointer transition-colors hover:bg-muted/40"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3">
                          <div
                            aria-hidden="true"
                            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-xs font-medium text-secondary-foreground"
                          >
                            {getInitials(member.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-foreground">
                              {member.name}{" "}
                              {member.isSelf ? (
                                <span className="font-mono text-xs font-normal text-muted-foreground">
                                  (You)
                                </span>
                              ) : null}
                            </div>
                            <div className="truncate font-mono text-xs text-muted-foreground">
                              {member.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <RoleBadge role={member.role} />
                      </td>
                      <td
                        data-row-action="true"
                        className="py-3.5 pl-4 text-right whitespace-nowrap"
                      >
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="hidden rounded-md text-xs text-muted-foreground hover:text-foreground sm:inline-flex"
                            onClick={() => setSelectedMemberId(member.id)}
                          >
                            {editable ? "Manage" : "View"}
                          </Button>

                          {perms.canInvite && editable ? (
                            <Menu>
                              <MenuTrigger
                                aria-label={`Actions for ${member.name}`}
                                className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                              >
                                <MoreVertical
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              </MenuTrigger>
                              <MenuContent>
                                <MenuItem
                                  onClick={() => setSelectedMemberId(member.id)}
                                >
                                  <Shield
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>Manage access</span>
                                </MenuItem>
                                {!member.isSelf ? (
                                  <>
                                    <MenuSeparator />
                                    <MenuItem
                                      destructive
                                      onClick={() => setRemovingMember(member)}
                                    >
                                      <UserMinus
                                        className="size-3.5"
                                        aria-hidden="true"
                                      />
                                      <span>Remove member</span>
                                    </MenuItem>
                                  </>
                                ) : null}
                              </MenuContent>
                            </Menu>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 rounded-md border border-border py-12 text-center">
            <p className="text-sm text-muted-foreground">
              No members match your current filters.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-md"
              onClick={() => {
                setSearch("")
                setRoleFilter("All")
              }}
            >
              Clear filters
            </Button>
          </div>
        )}
      </section>

      {/* Pending Invites */}
      {perms.canSeeInvites ? (
        <section className="flex min-w-0 flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Pending invites
            </h2>
            <Badge className="font-mono tabular-nums">
              {org.invites.length}
            </Badge>
          </div>

          {atMemberCap ? (
            <div
              role="status"
              className="flex flex-col justify-between gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center dark:text-amber-200"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  All {quota.membersLimit} seats on the {PLANS[org.plan].name}{" "}
                  plan are used ({quota.activeMembers} members,{" "}
                  {quota.pendingInvites} pending). Revoke an invite or upgrade
                  for more seats.
                </span>
              </div>
              {perms.canManageBilling ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onNavigate(`/${org.slug}/billing/upgrade`)}
                  className="shrink-0 rounded-md"
                >
                  Upgrade plan
                </Button>
              ) : null}
            </div>
          ) : null}

          {filteredInvites.length > 0 ? (
            <div className="w-full overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead className="border-b border-border">
                  <tr>
                    <th
                      scope="col"
                      className="py-2.5 pr-4 text-xs font-medium text-muted-foreground"
                    >
                      Invited email
                    </th>
                    <th
                      scope="col"
                      className="w-28 px-4 py-2.5 text-xs font-medium text-muted-foreground"
                    >
                      Role
                    </th>
                    <th
                      scope="col"
                      className="w-28 px-4 py-2.5 text-xs font-medium text-muted-foreground"
                    >
                      Expires
                    </th>
                    <th scope="col" className="w-12 py-2.5 pl-4">
                      <span className="sr-only">Row actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredInvites.map((invite) => (
                    <tr
                      key={invite.id}
                      className="transition-colors hover:bg-muted/40"
                    >
                      <td className="py-3.5 pr-4 font-mono text-sm text-foreground">
                        {invite.email}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <RoleBadge role={invite.role} />
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground tabular-nums">
                        {invite.expires}
                      </td>
                      <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                        <Menu>
                          <MenuTrigger
                            aria-label={`Actions for ${invite.email}`}
                            className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            <MoreVertical
                              className="size-4"
                              aria-hidden="true"
                            />
                          </MenuTrigger>
                          <MenuContent>
                            <MenuItem
                              onClick={() => handleResendInvite(invite)}
                            >
                              <Send className="size-3.5" aria-hidden="true" />
                              <span>Resend invite</span>
                            </MenuItem>
                            <MenuSeparator />
                            <MenuItem
                              destructive
                              onClick={() => handleRevokeInvite(invite)}
                            >
                              <X className="size-3.5" aria-hidden="true" />
                              <span>Revoke invite</span>
                            </MenuItem>
                          </MenuContent>
                        </Menu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="border-t border-border py-3 text-xs text-muted-foreground">
              {query ? "No matching pending invites." : "No pending invites."}
            </p>
          )}
        </section>
      ) : null}

      {/* Member Access Inspector Sheet */}
      <MemberAccessSheet
        member={selectedMember}
        orgName={org.name}
        actorRole={org.currentUserRole}
        ownerCount={ownerCount}
        assignableRoles={assignableRoles}
        onClose={() => setSelectedMemberId(null)}
        onSaveRole={handleSaveRole}
        onRequestRemove={(member) => setRemovingMember(member)}
      />

      {/* Invite Member Dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Invite member</DialogTitle>
            <DialogDescription>
              Sends a single-use link valid for 7 days.{" "}
              {seatsRemaining !== null
                ? `${seatsRemaining} of ${quota.membersLimit} seats remaining.`
                : `Unlimited seats on ${PLANS[org.plan].name} plan.`}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSendInvite}
            className="mt-4 flex flex-col gap-5"
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="input-invite-email"
                className="text-xs font-medium text-foreground"
              >
                Email address
              </label>
              <Input
                id="input-invite-email"
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => {
                  setInviteEmail(e.target.value)
                  setInviteError(null)
                }}
                placeholder="teammate@acme.dev"
                aria-invalid={Boolean(inviteError)}
              />
              {inviteError ? (
                <p
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {inviteError}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-foreground">Role</span>
              <RoleSelector
                roles={inviteableRoles}
                value={inviteRole}
                onChange={(role) =>
                  setInviteRole(role as Exclude<Role, "Owner">)
                }
                name="invite-role"
                ariaLabel="Role for invited member"
              />
            </div>

            <DialogFooter>
              <DialogClose
                render={
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-md"
                  >
                    Cancel
                  </Button>
                }
              />
              <Button type="submit" className="rounded-md">
                Send invite
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Remove Member AlertDialog */}
      <AlertDialog
        open={Boolean(removingMember)}
        onOpenChange={(open) => {
          if (!open) {
            setRemovingMember(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {removingMember
                ? `Remove ${removingMember.name} from ${org.name}?`
                : ""}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {removingMember
                ? `${removingMember.email} will lose access to ${org.name} immediately. They can only rejoin via a new invitation.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose
              render={
                <Button type="button" variant="outline" className="rounded-md">
                  Cancel
                </Button>
              }
            />
            <Button
              type="button"
              variant="destructive"
              className="rounded-md"
              onClick={handleConfirmRemove}
            >
              Remove member
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </WorkspaceShell>
  )
}
