import { AlertTriangle, Lock } from "lucide-react"
import * as React from "react"

import { RoleSelector } from "@/components/role-selector"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  canEditMember,
  getInitials,
  type Member,
  type Role,
} from "@/lib/workspace"

type MemberAccessSheetProps = {
  member: Member | null
  orgName: string
  actorRole: Role
  ownerCount: number
  assignableRoles: Role[]
  onClose: () => void
  onSaveRole: (memberId: string, nextRole: Role) => void
  onRequestRemove: (member: Member) => void
}

export function MemberAccessSheet({
  member,
  orgName,
  actorRole,
  ownerCount,
  assignableRoles,
  onClose,
  onSaveRole,
  onRequestRemove,
}: MemberAccessSheetProps) {
  const memberKey = member ? `${member.id}:${member.role}` : null
  const [draftState, setDraftState] = React.useState<{
    key: string | null
    role: Role
  }>({ key: memberKey, role: member?.role ?? "Member" })
  const [confirmState, setConfirmState] = React.useState<{
    key: string | null
    open: boolean
  }>({ key: memberKey, open: false })
  const [discardState, setDiscardState] = React.useState<{
    key: string | null
    open: boolean
  }>({ key: memberKey, open: false })

  const draftRole =
    draftState.key === memberKey ? draftState.role : (member?.role ?? "Member")
  const confirmRoleOpen = confirmState.key === memberKey && confirmState.open
  const discardDialogOpen = discardState.key === memberKey && discardState.open

  function setDraftRole(role: Role) {
    setDraftState({ key: memberKey, role })
  }

  function setConfirmRoleOpen(open: boolean) {
    setConfirmState({ key: memberKey, open })
  }

  function setDiscardDialogOpen(open: boolean) {
    setDiscardState({ key: memberKey, open })
  }

  const editable = member ? canEditMember(actorRole, member, ownerCount) : false
  const hasChanges = Boolean(member && draftRole !== member.role)
  const isPromotingToOwner = Boolean(
    member && member.role !== "Owner" && draftRole === "Owner"
  )
  const isDemotingOwner = Boolean(
    member && member.role === "Owner" && draftRole !== "Owner"
  )
  const needsConfirmation = isPromotingToOwner || isDemotingOwner

  const primaryLabel = isPromotingToOwner
    ? "Promote to Owner"
    : isDemotingOwner && member?.isSelf
      ? `Step down to ${draftRole}`
      : "Save changes"

  const readOnlyReason = member
    ? member.role === "Owner" && ownerCount <= 1
      ? "Sole remaining Owner. Promote another member to Owner before changing this role."
      : actorRole === "Admin"
        ? "Only Owners can modify Owner or Admin roles."
        : "Only Owners and Admins can change workspace roles."
    : ""

  const warningMessage = member
    ? isPromotingToOwner
      ? "Promoting to Owner grants full billing, plan, and member control, including the ability to manage Admins."
      : member.isSelf
        ? "Stepping down from Owner immediately revokes your access to billing, plans, and Admin management."
        : "Demoting an Owner immediately revokes their access to billing, plans, and Admin management."
    : ""

  function handlePrimaryClick() {
    if (!member || !hasChanges) {
      return
    }
    if (needsConfirmation) {
      setConfirmRoleOpen(true)
      return
    }
    onSaveRole(member.id, draftRole)
    onClose()
  }

  function handleAttemptClose() {
    if (editable && hasChanges) {
      setDiscardDialogOpen(true)
      return
    }
    onClose()
  }

  function handleDiscardChanges() {
    setDiscardDialogOpen(false)
    setDraftState({ key: memberKey, role: member?.role ?? "Member" })
    onClose()
  }

  function handleConfirmRoleChange() {
    if (!member) {
      return
    }
    setConfirmRoleOpen(false)
    onSaveRole(member.id, draftRole)
    onClose()
  }

  return (
    <>
      <Dialog
        open={Boolean(member)}
        onOpenChange={(open) => {
          if (!open) {
            handleAttemptClose()
          }
        }}
      >
        <DialogContent variant="sheet">
          {member ? (
            <>
              {/* Header */}
              <div className="border-b border-border px-6 py-4 pr-12">
                <DialogTitle className="text-base font-semibold tracking-tight text-foreground">
                  Manage Access
                </DialogTitle>
                <DialogDescription className="sr-only">
                  Update workspace role and access for {member.name} (
                  {member.email}).
                </DialogDescription>
              </div>

              {/* Scrollable Body */}
              <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-5">
                {/* Member identity */}
                <div className="flex items-center gap-3">
                  <div
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-xs font-semibold text-secondary-foreground"
                  >
                    {getInitials(member.name)}
                  </div>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <div className="truncate text-sm font-semibold text-foreground">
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

                {/* Workspace role */}
                <section className="flex flex-col gap-3">
                  <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Workspace role
                  </h3>

                  {editable ? (
                    <RoleSelector
                      roles={assignableRoles}
                      value={draftRole}
                      currentRole={member.role}
                      onChange={setDraftRole}
                      name="member-role"
                      ariaLabel={`Role for ${member.name}`}
                    />
                  ) : (
                    <div className="flex items-start gap-2.5 rounded-md border border-border bg-muted/50 px-3.5 py-3 text-xs text-muted-foreground">
                      <Lock
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span>{readOnlyReason}</span>
                    </div>
                  )}

                  {editable && (isPromotingToOwner || isDemotingOwner) ? (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
                    >
                      <AlertTriangle
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{warningMessage}</span>
                    </div>
                  ) : null}
                </section>

                {/* Danger zone */}
                {editable && !member.isSelf ? (
                  <section className="flex items-center justify-between gap-4 border-t border-border pt-5">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <h3 className="text-sm font-medium text-foreground">
                        Remove from {orgName}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Revokes access immediately and frees a workspace seat.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="shrink-0 rounded-md border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => onRequestRemove(member)}
                    >
                      Remove
                    </Button>
                  </section>
                ) : null}
              </div>

              {/* Sticky Footer */}
              {editable ? (
                <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-md"
                    onClick={handleAttemptClose}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    disabled={!hasChanges}
                    onClick={handlePrimaryClick}
                    className="rounded-md"
                  >
                    {primaryLabel}
                  </Button>
                </div>
              ) : null}
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Owner escalation / demotion confirmation */}
      <AlertDialog open={confirmRoleOpen} onOpenChange={setConfirmRoleOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {member
                ? isPromotingToOwner
                  ? `Promote ${member.name} to Owner?`
                  : member.isSelf
                    ? `Step down to ${draftRole}?`
                    : `Demote ${member.name} to ${draftRole}?`
                : ""}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {member
                ? isPromotingToOwner
                  ? `${member.name} will gain full access to billing, subscription plans, workspace settings, and all member roles in ${orgName}, including other Owners and Admins.`
                  : member.isSelf
                    ? `Your role in ${orgName} will change from Owner to ${draftRole}. You will immediately lose access to billing, plan changes, and Admin management.`
                    : `${member.name}'s role in ${orgName} will change from Owner to ${draftRole}. They will immediately lose access to billing, plan changes, and Admin management.`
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
              variant={isDemotingOwner ? "destructive" : "default"}
              className="rounded-md"
              onClick={handleConfirmRoleChange}
            >
              {isPromotingToOwner
                ? "Promote to Owner"
                : member?.isSelf
                  ? `Step down to ${draftRole}`
                  : `Demote to ${draftRole}`}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Unsaved changes confirmation */}
      <AlertDialog open={discardDialogOpen} onOpenChange={setDiscardDialogOpen}>
        <AlertDialogContent className="max-w-sm overflow-hidden p-0">
          <div className="border-b border-border px-5 py-4">
            <AlertDialogTitle className="text-base font-semibold tracking-tight">
              Unsaved changes
            </AlertDialogTitle>
          </div>
          <div className="px-5 py-4">
            <AlertDialogDescription className="mb-0 text-sm leading-relaxed text-muted-foreground">
              You have unsaved changes. Are you sure you want to discard them?
            </AlertDialogDescription>
          </div>
          <AlertDialogFooter className="flex items-center justify-end gap-2 border-t border-border bg-muted/20 px-5 py-3.5">
            <AlertDialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-md"
                >
                  Keep editing
                </Button>
              }
            />
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="rounded-md"
              onClick={handleDiscardChanges}
            >
              Discard changes
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
