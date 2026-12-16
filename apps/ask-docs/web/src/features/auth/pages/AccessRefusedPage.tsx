import { useEffect } from "react"
import { Navigate, useNavigate } from "react-router"
import { LogOutIcon } from "lucide-react"

import { PageHeading } from "@/components/PageHeading"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useAuthSession, useSignOut } from "@/features/auth/api/session"
import { AuthLayout } from "@/features/auth/components/AuthLayout"

export function AccessRefusedPage() {
  const navigate = useNavigate()
  const { data: session, isPending } = useAuthSession()
  const signOut = useSignOut()

  useEffect(() => {
    document.title = "Access refused — AskDocs"
  }, [])

  if (isPending) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <Spinner className="size-6 text-primary" />
        <span className="sr-only">Loading…</span>
      </main>
    )
  }

  if (!session?.user) {
    return <Navigate to="/sign-in" replace />
  }

  return (
    <AuthLayout description="AskDocs is restricted to allowlisted company members.">
      <div className="flex flex-col gap-5 rounded-lg border border-border bg-card p-8">
        <PageHeading title="Ask an admin for access">
          You signed in as{" "}
          <span className="font-medium text-foreground">
            {session.user.email}
          </span>
          , but that email isn&apos;t on the AskDocs allowlist yet. Ask a
          workspace admin to add your address under Members.
        </PageHeading>

        <div className="pt-1">
          <Button
            variant="outline"
            disabled={signOut.isPending}
            onClick={() =>
              signOut.mutate(undefined, {
                onSettled: () => void navigate("/sign-in", { replace: true }),
              })
            }
          >
            <LogOutIcon aria-hidden="true" />
            {signOut.isPending ? "Signing out…" : "Sign out"}
          </Button>
        </div>
      </div>
    </AuthLayout>
  )
}
