import * as React from "react"
import type { User } from "../types/auth"

const STORAGE_KEY = "demo_auth_user"

interface AuthContextType {
  currentUser: User | null
  login: (user: User) => void
  signup: (user: User) => void
  logout: () => void
}

const AuthContext = React.createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // ponytail: State-backed session using localStorage. Ceiling: Insecure for production secrets, no token refresh. Upgrade path: Connect to backend JWT/OAuth session endpoint.
  const [currentUser, setCurrentUser] = React.useState<User | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  const login = React.useCallback((user: User) => {
    setCurrentUser(user)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
    } catch {
      // ignore storage write errors
    }
  }, [])

  const signup = React.useCallback((user: User) => {
    setCurrentUser(user)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
    } catch {
      // ignore storage write errors
    }
  }, [])

  const logout = React.useCallback(() => {
    setCurrentUser(null)
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore storage write errors
    }
  }, [])

  const value = React.useMemo(
    () => ({
      currentUser,
      login,
      signup,
      logout,
    }),
    [currentUser, login, signup, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = React.useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
