import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import { authPrototypeRoute } from "@/features/auth"
import { useServerWaking } from "@/lib/api-client"
import { authClient } from "@/lib/auth"
import { AskPage } from "@/pages/AskPage"
import { SignInPage } from "@/pages/SignInPage"

function RequireSession({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = authClient.useSession()
  if (isPending)
    return (
      <p role="status" className="p-6 text-sm text-muted-foreground">
        Checking your session…
      </p>
    )
  if (!session) return <Navigate to="/sign-in" replace />
  return children
}

export function App() {
  const waking = useServerWaking()
  return (
    <BrowserRouter>
      {waking && (
        <div
          role="status"
          className="bg-muted px-4 py-2 text-center text-sm text-muted-foreground"
        >
          Starting the server…
        </div>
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
        {import.meta.env.DEV && authPrototypeRoute}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
