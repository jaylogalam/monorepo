export const authPaths = {
  signIn: "/dev/auth/sign-in",
  signUp: "/dev/auth/sign-up",
  verify: "/dev/auth/verify",
  forgot: "/dev/auth/forgot",
  reset: "/dev/auth/reset",
  refused: "/dev/auth/refused",
  ask: "/dev/auth/ask",
} as const

export function withEmail(path: string, email: string): string {
  return `${path}?email=${encodeURIComponent(email)}`
}
