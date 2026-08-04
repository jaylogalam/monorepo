// ponytail: Simple in-memory/localStorage user model. Ceiling: No server-backed sessions or encrypted tokens. Upgrade path: Replace with JWT/OAuth session from backend auth service.
export interface User {
  id: string
  name: string
  email: string
  role?: string
  createdAt: string
}

export type AuthView = "login" | "signup" | "home"
