import type { ReactNode } from "react"
import { Navigate } from "react-router"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  useAuthSession,
  useMember,
  useSignOut,
  type SessionUser,
} from "@/features/auth/api/session"
import { ApiError } from "@/lib/api"

export function RequireMember({
  children,
}: {
  children: (user: SessionUser) => ReactNode
}) {
  const { data: session, isPending: sessionPending } = useAuthSession()
  const userId = session?.user?.id
  const member = useMember(userId)
  const signOut = useSignOut()

  if (sessionPending || (userId && member.isPending)) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <Spinner className="size-6 text-primary" />
        <span className="sr-only">Loading…</span>
      </main>
    )
  }

  if (!userId) {
    return <Navigate to="/sign-in" replace />
  }

  if (member.error instanceof ApiError && member.error.status === 403) {
    return <Navigate to="/refused" replace />
  }

  if (member.isError || !member.data) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <div className="flex w-full max-w-sm flex-col gap-4 rounded-lg border border-border bg-card p-6">
          <div className="flex flex-col gap-1">
            <h1 className="font-heading text-xl font-semibold">
              Couldn&apos;t load your account
            </h1>
            <p className="text-sm text-muted-foreground">
              The server didn&apos;t respond. Try again or sign out.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={() => void member.refetch()}>Retry</Button>
            <Button
              variant="outline"
              disabled={signOut.isPending}
              onClick={() => signOut.mutate()}
            >
              Sign out
            </Button>
          </div>
        </div>
      </main>
    )
  }

  return <>{children(member.data)}</>
}
