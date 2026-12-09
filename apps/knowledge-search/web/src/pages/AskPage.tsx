import { useEffect, useState } from "react"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"

import { ApiError, apiRequest } from "@/lib/api-client"
import { authClient } from "@/lib/auth"

type Me = { id: string; email: string; role: "admin" | "member" }

export function AskPage() {
  const [me, setMe] = useState<Me | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiRequest<Me>("/me")
      .then(setMe)
      .catch((e: unknown) =>
        setError(e instanceof ApiError ? e.message : "Something went wrong")
      )
  }, [])

  async function signOut() {
    await authClient.signOut()
    window.location.assign("/sign-in")
  }

  return (
    <div className="flex min-h-svh flex-col gap-4 p-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="font-medium">Ask</h1>
        <div className="flex items-center gap-3 text-sm">
          {me && (
            <span>
              {me.email} · {me.role}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={signOut}>
            Sign out
          </Button>
        </div>
      </header>
      {error && (
        <Alert>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}
