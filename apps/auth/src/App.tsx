import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"

import { HomeView } from "./components/home-view"
import { LoginView } from "./components/login-view"
import { Navbar } from "./components/navbar"
import { SignupView } from "./components/signup-view"
import { AuthProvider, useAuth } from "./context/auth-context"

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth()
  if (!currentUser) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth()
  if (currentUser) {
    return <Navigate to="/" replace />
  }
  return <>{children}</>
}

function AppLayout() {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center p-4 sm:p-6 md:p-8">
        <Routes>
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <HomeView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/login"
            element={
              <PublicRoute>
                <LoginView />
              </PublicRoute>
            }
          />
          <Route
            path="/signup"
            element={
              <PublicRoute>
                <SignupView />
              </PublicRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </AuthProvider>
  )
}
