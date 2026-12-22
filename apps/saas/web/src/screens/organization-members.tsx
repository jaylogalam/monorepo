import {
  CheckCircle2,
  MoreVertical,
  Search,
  Send,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react"
import * as React from "react"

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
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { WorkspaceShell } from "@/components/workspace-shell"
import {
  canEditMember,
  getQuotaStatus,
  getRolePermissions,
  type Organization,
  type OrgInvite,
  type Role,
  type UserProfile,
} from "@/lib/workspace"

type OrganizationMembersProps = {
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

type RosterView = "members" | "invites"

export function OrganizationMembers({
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
}: OrganizationMembersProps) {
  const [view, setView] = React.useState<RosterView>("members")
  const [search, setSearch] = React.useState("")
  const [banner, setBanner] = React.useState<string | null>(null)
  const [inviteOpen, setInviteOpen] = React.useState(false)
  const [inviteEmail, setInviteEmail] = React.useState("")
  const [inviteRole, setInviteRole] =
    React.useState<Exclude<Role, "Owner">>("Member")
  const [inviteError, setInviteError] = React.useState<string | null>(null)

  const perms = getRolePermissions(org.currentUserRole)
  const quota = getQuotaStatus(org)
  const activeView: RosterView =
    !perms.canSeeInvites && view === "invites" ? "members" : view
  const ownerCount = org.members.filter((m) => m.role === "Owner").length

  const query = search.trim().toLowerCase()
  const filteredMembers = org.members.filter(
    (m) =>
      !query ||
      m.name.toLowerCase().includes(query) ||
      m.email.toLowerCase().includes(query)
  )
  const filteredInvites = org.invites.filter(
    (i) => !query || i.email.toLowerCase().includes(query)
  )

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
    if (
      quota.membersLimit !== null &&
      quota.membersUsed >= quota.membersLimit
    ) {
      setInviteError(
        "Plan member cap reached. Upgrade your plan for more seats."
      )
      return
    }
    onSendInvite(email, inviteRole)
    setInviteOpen(false)
    setBanner(`Sent 7-day invite to ${email}.`)
  }

  function handleRoleChange(memberId: string, nextRole: Role) {
    const target = org.members.find((m) => m.id === memberId)
    onChangeMemberRole(memberId, nextRole)
    if (target) {
      setBanner(`Updated ${target.name} to ${nextRole}.`)
    }
  }

  function handleRemoveMember(memberId: string) {
    const target = org.members.find((m) => m.id === memberId)
    onRemoveMember(memberId)
    if (target) {
      setBanner(`Removed ${target.name} from ${org.name}.`)
    }
  }

  function handleResendInvite(invite: OrgInvite) {
    onResendInvite(invite.id)
    setBanner(`Resent 7-day invitation link to ${invite.email}.`)
  }

  function handleRevokeInvite(invite: OrgInvite) {
    onRevokeInvite(invite.id)
    setBanner(`Revoked invite for ${invite.email}. Seat freed.`)
  }

  const assignableRoles: Role[] =
    org.currentUserRole === "Owner"
      ? ["Owner", "Admin", "Member", "Viewer"]
      : ["Member", "Viewer"]

  const inviteableRoles: Array<Exclude<Role, "Owner">> =
    org.currentUserRole === "Owner"
      ? ["Admin", "Member", "Viewer"]
      : ["Member", "Viewer"]

  return (
    <WorkspaceShell
      org={org}
      orgs={orgs}
      user={user}
      activeNav="members"
      onNavigate={onNavigate}
      onSignOut={onSignOut}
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
            Members and invitations
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage workspace teammates, fixed role boundaries, and 7-day email
            invitations.
          </p>
        </div>

        {perms.canInvite ? (
          <Button
            type="button"
            onClick={openInviteModal}
            className="hidden shrink-0 rounded-md md:inline-flex"
          >
            <UserPlus className="size-4" aria-hidden="true" />
            <span>Invite member</span>
          </Button>
        ) : null}
      </header>

      {/* Action Banner */}
      {banner ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            <span>{banner}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs font-medium hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Tabs + Search + Table */}
      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={activeView}
            onValueChange={(value) => setView(String(value) as RosterView)}
          >
            <TabsList aria-label="Member views">
              <TabsTrigger value="members">
                <span>Members</span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {org.members.length}
                </span>
              </TabsTrigger>
              {perms.canSeeInvites ? (
                <TabsTrigger value="invites">
                  <span>Pending invites</span>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {org.invites.length}
                  </span>
                </TabsTrigger>
              ) : null}
            </TabsList>
          </Tabs>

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
        </div>

        <div className="w-full overflow-x-auto">
          {activeView === "members" ? (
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
                    className="px-4 py-2.5 text-xs font-medium text-muted-foreground"
                  >
                    Role
                  </th>
                  {perms.canInvite ? (
                    <th scope="col" className="w-10 py-2.5 pl-4">
                      <span className="sr-only">Row actions</span>
                    </th>
                  ) : null}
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
                      className="transition-colors hover:bg-muted/40"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="text-sm font-medium text-foreground">
                          {member.name}{" "}
                          {member.isSelf ? (
                            <span className="font-mono text-xs font-normal text-muted-foreground">
                              (You)
                            </span>
                          ) : null}
                        </div>
                        <div className="font-mono text-xs text-muted-foreground">
                          {member.email}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {editable ? (
                          <Select<Role>
                            value={member.role}
                            onValueChange={(nextRole) => {
                              if (nextRole) {
                                handleRoleChange(member.id, nextRole)
                              }
                            }}
                          >
                            <SelectTrigger
                              aria-label={`Role for ${member.name}`}
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {assignableRoles.map((r) => (
                                <SelectItem key={r} value={r}>
                                  {r}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge className="font-mono">{member.role}</Badge>
                        )}
                      </td>
                      {perms.canInvite ? (
                        <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                          {editable && !member.isSelf ? (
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
                                  destructive
                                  onClick={() => handleRemoveMember(member.id)}
                                >
                                  <UserMinus
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>Remove</span>
                                </MenuItem>
                              </MenuContent>
                            </Menu>
                          ) : null}
                        </td>
                      ) : null}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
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
                    className="px-4 py-2.5 text-xs font-medium text-muted-foreground"
                  >
                    Role
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-xs font-medium text-muted-foreground"
                  >
                    Expires
                  </th>
                  <th scope="col" className="w-10 py-2.5 pl-4">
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
                    <td className="px-4 py-3.5">
                      <Badge className="font-mono">{invite.role}</Badge>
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
                          <MoreVertical className="size-4" aria-hidden="true" />
                        </MenuTrigger>
                        <MenuContent>
                          <MenuItem onClick={() => handleResendInvite(invite)}>
                            <Send className="size-3.5" aria-hidden="true" />
                            <span>Resend</span>
                          </MenuItem>
                          <MenuItem
                            destructive
                            onClick={() => handleRevokeInvite(invite)}
                          >
                            <X className="size-3.5" aria-hidden="true" />
                            <span>Revoke</span>
                          </MenuItem>
                        </MenuContent>
                      </Menu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Invite Member Dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite member</DialogTitle>
            <DialogDescription>
              Sends a single-use link valid for 7 days.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSendInvite}
            className="mt-4 flex flex-col gap-4"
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

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-foreground">Role</span>
              <Select<Exclude<Role, "Owner">>
                value={inviteRole}
                onValueChange={(nextRole) => {
                  if (nextRole) {
                    setInviteRole(nextRole)
                  }
                }}
              >
                <SelectTrigger className="h-9 w-full px-3 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="w-56">
                  {inviteableRoles.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
    </WorkspaceShell>
  )
}
