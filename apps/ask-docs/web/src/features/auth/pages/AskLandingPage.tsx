import { useEffect } from "react"
import { SearchIcon } from "lucide-react"
import { Navigate } from "react-router"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
} from "@workspace/ui/components/empty"

import { AppHeader } from "../components/AppHeader"
import { AuthHeading } from "../components/AuthHeading"
import { askEmpty } from "../copy"
import { useMockAuth } from "../hooks/useMockAuth"
import { useSession } from "../hooks/useSession"
import { authPaths } from "../paths"

export function AskLandingPage() {
  const user = useSession()
  const auth = useMockAuth()

  useEffect(() => {
    document.title = "Ask – AskDocs"
  }, [])

  if (!user) return <Navigate to={authPaths.signIn} replace />

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader email={user.email} role={user.role} onSignOut={auth.signOut} />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <AuthHeading title="Ask" />
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchIcon />
            </EmptyMedia>
            <EmptyDescription>{askEmpty}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </main>
    </div>
  )
}
