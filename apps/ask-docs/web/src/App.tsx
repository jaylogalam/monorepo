import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import { ServerWakingBanner } from "@/components/ServerWakingBanner"
import { Toaster } from "@/components/ui/sonner"
import { AskPage } from "@/features/ask"
import { authRoutes, isAdminRole, RequireMember } from "@/features/auth"
import { DocumentsPage } from "@/features/documents"
import { MembersPage } from "@/features/members"
import { UsagePage } from "@/features/usage"
import { useServerWaking } from "@/lib/api"

export function App() {
  const waking = useServerWaking()
  return (
    <BrowserRouter>
      <div className="flex min-h-svh flex-col">
        <ServerWakingBanner visible={waking} />
        <Toaster />
        <Routes>
          {authRoutes}
          <Route
            path="/"
            element={
              <RequireMember>{(user) => <AskPage user={user} />}</RequireMember>
            }
          />
          <Route
            path="/documents"
            element={
              <RequireMember>
                {(user) => <DocumentsPage user={user} />}
              </RequireMember>
            }
          />
          <Route
            path="/members"
            element={
              <RequireMember>
                {(user) =>
                  isAdminRole(user.role) ? (
                    <MembersPage user={user} />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              </RequireMember>
            }
          />
          <Route
            path="/usage"
            element={
              <RequireMember>
                {(user) =>
                  isAdminRole(user.role) ? (
                    <UsagePage user={user} />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              </RequireMember>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
