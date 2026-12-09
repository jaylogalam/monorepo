import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"

import { useServerWaking } from "@/lib/api-client"
import { authClient } from "@/lib/auth"
import { AskPage } from "@/pages/AskPage"
import { SignInPage } from "@/pages/SignInPage"

function RequireSession({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = authClient.useSession()
  if (isPending) return null
  if (!session) return <Navigate to="/sign-in" replace />
  return children
}

export function App() {
  const waking = useServerWaking()
  return (
    <BrowserRouter>
      {waking && (
        <Alert className="fixed top-4 left-1/2 z-50 w-auto -translate-x-1/2">
          <AlertDescription>Starting the server…</AlertDescription>
        </Alert>
      )}
      <Routes>
        <Route path="/sign-in" element={<SignInPage />} />
        <Route
          path="/"
          element={
            <RequireSession>
              <AskPage />
            </RequireSession>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
