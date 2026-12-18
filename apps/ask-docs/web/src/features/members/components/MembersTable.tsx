import { useEffect, useRef, useState } from "react"
import { MoreHorizontalIcon } from "lucide-react"

import { isAdminRole, isSuperAdminRole, type MemberRole } from "@/features/auth"

import type { AssignableRole, MemberItem } from "../api/types"

function RowMenu({
  member,
  open,
  canChangeRole,
  canRemove,
  onToggle,
  onClose,
  onChangeRole,
  onRemove,
}: {
  member: MemberItem
  open: boolean
  canChangeRole: boolean
  canRemove: boolean
  onToggle: () => void
  onClose: () => void
  onChangeRole: (member: MemberItem, role: AssignableRole) => void
  onRemove: (member: MemberItem) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose()
        btn.current?.focus()
      }
    }
    document.addEventListener("click", onClick)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("click", onClick)
      document.removeEventListener("keydown", onKey)
    }
  }, [open, onClose])

  const nextRole: AssignableRole =
    member.role === "admin" ? "member" : "admin"
  const roleActionLabel =
    member.role === "admin" ? "Change to member" : "Make admin"

  return (
    <div ref={root} className="relative inline-block text-left">
      <button
        ref={btn}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${member.email}`}
        onClick={(e) => {
          e.stopPropagation()
          onToggle()
        }}
        className={`inline-flex size-8 items-center justify-center rounded transition-colors focus:outline-none focus:ring-1 focus:ring-ring ${
          open
            ? "bg-muted text-foreground"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }`}
      >
        <MoreHorizontalIcon className="size-4" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-20 mt-1 w-44 rounded-md border border-border bg-card py-1 text-left shadow-sm"
        >
          {canChangeRole && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose()
                onChangeRole(member, nextRole)
              }}
              className="w-full px-3.5 py-2 text-left text-xs font-medium text-foreground hover:bg-muted"
            >
              {roleActionLabel}
            </button>
          )}
          {canChangeRole && canRemove && (
            <div className="my-1 border-t border-border/60" />
          )}
          {canRemove && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose()
                onRemove(member)
              }}
              className="w-full px-3.5 py-2 text-left text-xs font-medium text-destructive hover:bg-muted"
            >
              Remove
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function MembersTable({
  members,
  viewerRole,
  filterQuery,
  onChangeRole,
  onRemove,
}: {
  members: MemberItem[]
  viewerRole: MemberRole
  filterQuery: string
  onChangeRole: (member: MemberItem, role: AssignableRole) => void
  onRemove: (member: MemberItem) => void
}) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const viewerIsSuperAdmin = isSuperAdminRole(viewerRole)

  return (
    <div className="w-full overflow-x-auto md:overflow-visible">
      <table className="w-full border-collapse text-left">
        <thead className="border-t border-b border-border">
          <tr>
            <th
              scope="col"
              className="py-3 pr-4 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground"
            >
              Email
            </th>
            <th
              scope="col"
              className="px-4 py-3 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground"
            >
              Role
            </th>
            <th
              scope="col"
              className="px-4 py-3 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground"
            >
              Signed in
            </th>
            <th
              scope="col"
              className="py-3 pl-4 text-right font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground"
            >
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {members.length === 0 ? (
            <tr>
              <td
                colSpan={4}
                className="py-12 text-center text-sm text-muted-foreground"
              >
                {filterQuery.trim()
                  ? `No members match "${filterQuery.trim()}".`
                  : "No members yet."}
              </td>
            </tr>
          ) : (
            members.map((member) => {
              const canChangeRole =
                viewerIsSuperAdmin && member.role !== "superadmin"
              const canRemove =
                (viewerIsSuperAdmin && member.role !== "superadmin") ||
                (viewerRole === "admin" && member.role === "member")
              const hasActions = canChangeRole || canRemove

              return (
                <tr key={member.id}>
                  <td className="py-3.5 pr-4 text-sm font-semibold text-foreground">
                    {member.email}
                  </td>
                  <td
                    className={`px-4 py-3.5 font-mono text-xs uppercase tracking-wider ${
                      isAdminRole(member.role)
                        ? "text-primary"
                        : "text-muted-foreground"
                    }`}
                  >
                    {member.role}
                  </td>
                  <td
                    className={`px-4 py-3.5 text-sm ${
                      member.signed_in
                        ? "text-success"
                        : "text-muted-foreground"
                    }`}
                  >
                    {member.signed_in ? "Signed in" : "Not yet"}
                  </td>
                  <td className="py-3.5 pl-4 text-right">
                    {hasActions && (
                      <RowMenu
                        member={member}
                        open={openMenuId === member.id}
                        canChangeRole={canChangeRole}
                        canRemove={canRemove}
                        onToggle={() =>
                          setOpenMenuId((cur) =>
                            cur === member.id ? null : member.id
                          )
                        }
                        onClose={() => setOpenMenuId(null)}
                        onChangeRole={onChangeRole}
                        onRemove={onRemove}
                      />
                    )}
                  </td>
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
