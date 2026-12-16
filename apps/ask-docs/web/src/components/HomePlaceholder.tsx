import { useEffect } from "react"
import { useNavigate } from "react-router"
import { LogOutIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { PageHeading } from "@/components/PageHeading"
import { Wordmark } from "@/components/Wordmark"
import { useSignOut, type SessionUser } from "@/features/auth"

/** Stands in at `/` for a signed-in member until the Ask page exists. */
export function HomePlaceholder({ user }: { user: SessionUser }) {
  const signOut = useSignOut()
  const navigate = useNavigate()

  useEffect(() => {
    document.title = "AskDocs"
  }, [])

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-card px-6 py-3">
        <Wordmark />
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            signOut.mutate(undefined, {
              onSuccess: () => navigate("/sign-in"),
            })
          }
        >
          <LogOutIcon aria-hidden="true" />
          Sign out
        </Button>
      </header>
      <main className="flex flex-1 flex-col gap-2 p-6">
        <PageHeading title="You're signed in">
          Signed in as{" "}
          <span className="font-medium text-foreground">{user.email}</span> (
          {user.role}). Search and answers arrive in a later release.
        </PageHeading>
      </main>
    </div>
  )
}
