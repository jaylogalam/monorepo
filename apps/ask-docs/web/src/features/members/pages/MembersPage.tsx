import { useEffect, useMemo, useState } from "react"
import { SearchIcon, UserPlusIcon } from "lucide-react"

import { AppShell } from "@/components/AppShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { isSuperAdminRole, type SessionUser } from "@/features/auth"

import {
  useMembers,
  useRemoveMember,
  useUpdateMemberRole,
} from "../api/members-api"
import type { AssignableRole, MemberItem } from "../api/types"
import { AddMemberDialog } from "../components/AddMemberDialog"
import { MembersTable } from "../components/MembersTable"
import { RemoveMemberDialog } from "../components/RemoveMemberDialog"

export function MembersPage({ user }: { user: SessionUser }) {
  const membersQuery = useMembers()
  const updateRoleMutation = useUpdateMemberRole()
  const removeMutation = useRemoveMember()

  const [query, setQuery] = useState("")
  const [addOpen, setAddOpen] = useState(false)
  const [removeTarget, setRemoveTarget] = useState<MemberItem | null>(null)

  useEffect(() => {
    document.title = "Members — AskDocs"
  }, [])

  const filteredMembers = useMemo(() => {
    const items = membersQuery.data?.members ?? []
    const needle = query.trim().toLowerCase()
    if (!needle) return items
    return items.filter((member) =>
      member.email.toLowerCase().includes(needle)
    )
  }, [membersQuery.data?.members, query])

  const handleChangeRole = (member: MemberItem, role: AssignableRole) => {
    updateRoleMutation.mutate({ memberId: member.id, role })
  }

  const handleConfirmRemove = (member: MemberItem) => {
    removeMutation.mutate(
      { memberId: member.id, email: member.email },
      { onSuccess: () => setRemoveTarget(null) }
    )
  }

  return (
    <AppShell user={user}>
      <main className="auth-dots mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-10 md:px-8">
        {membersQuery.isPending ? (
          <div className="flex flex-1 items-center justify-center">
            <Spinner className="size-6 text-primary" />
            <span className="sr-only">Loading members…</span>
          </div>
        ) : membersQuery.isError ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-[28px] sm:leading-9">
              Members
            </h1>
            <p className="text-sm text-destructive">
              Couldn&apos;t load members right now.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void membersQuery.refetch()}
              className="rounded px-4 py-2 text-sm font-medium"
            >
              Try again
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-[28px] sm:leading-9">
                  Members
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Only allowlisted email addresses can sign in to AskDocs.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex w-full items-center sm:w-64">
                  <SearchIcon
                    className="pointer-events-none absolute left-3 size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search email…"
                    aria-label="Search email"
                    className="rounded border-border bg-card pr-3.5 pl-10 text-sm"
                  />
                </div>
                <Button
                  type="button"
                  onClick={() => setAddOpen(true)}
                  className="shrink-0 rounded px-4 py-2 text-sm font-medium"
                >
                  <UserPlusIcon
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Add member</span>
                </Button>
              </div>
            </div>

            <MembersTable
              members={filteredMembers}
              viewerRole={user.role}
              filterQuery={query}
              onChangeRole={handleChangeRole}
              onRemove={setRemoveTarget}
            />
          </>
        )}
      </main>

      <AddMemberDialog
        open={addOpen}
        canChooseRole={isSuperAdminRole(user.role)}
        onClose={() => setAddOpen(false)}
      />
      <RemoveMemberDialog
        member={removeTarget}
        pending={removeMutation.isPending}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={handleConfirmRemove}
      />
    </AppShell>
  )
}
