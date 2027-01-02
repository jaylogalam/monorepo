const neonAuthUrl = import.meta.env.VITE_NEON_AUTH_URL
if (!neonAuthUrl) {
  throw new Error(
    "Missing VITE_NEON_AUTH_URL (copy web/.env.example to web/.env)"
  )
}

export const authClient = createBetter
