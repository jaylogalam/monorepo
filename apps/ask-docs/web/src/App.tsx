import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import { HomePlaceholder } from "@/components/HomePlaceholder"
import { ServerWakingBanner } from "@/components/ServerWakingBanner"
import { Toaster } from "@/components/ui/sonner"
import { authRoutes, RequireMember } from "@/features/auth"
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
              <RequireMember>
                {(user) => <HomePlaceholder user={user} />}
              </RequireMember>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
