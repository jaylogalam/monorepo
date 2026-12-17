import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import { AppShell } from "@/components/AppShell"
import { ComingSoonPage } from "@/components/ComingSoonPage"
import { ServerWakingBanner } from "@/components/ServerWakingBanner"
import { Toaster } from "@/components/ui/sonner"
import { AskPage } from "@/features/ask"
import { authRoutes, RequireMember } from "@/features/auth"
import { DocumentsPage } from "@/features/documents"
import { useServerWaking } from "@/lib/api"

function Soon({ title, adminOnly }: { title: string; adminOnly?: boolean }) {
  return (
    <RequireMember>
      {(user) =>
        adminOnly && user.role !== "admin" ? (
          <Navigate to="/" replace />
        ) : (
          <AppShell user={user}>
            <ComingSoonPage title={title} />
          </AppShell>
        )
      }
    </RequireMember>
  )
}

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
          <Route path="/members" element={<Soon title="Members" adminOnly />} />
          <Route path="/usage" element={<Soon title="Usage" adminOnly />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
