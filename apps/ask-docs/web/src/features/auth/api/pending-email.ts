const PENDING_EMAIL_KEY = "askdocs:pending-auth-email"

export function savePendingEmail(email: string): void {
  const trimmed = email.trim()
  if (!trimmed) return
  try {
    sessionStorage.setItem(PENDING_EMAIL_KEY, trimmed)
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
}

export function readPendingEmail(locationState: unknown): string | null {
  if (
    typeof locationState === "object" &&
    locationState !== null &&
    "email" in locationState &&
    typeof locationState.email === "string" &&
    locationState.email.trim()
  ) {
    return locationState.email.trim()
  }

  try {
    const stored = sessionStorage.getItem(PENDING_EMAIL_KEY)?.trim()
    return stored || null
  } catch {
    return null
  }
}

export function clearPendingEmail(): void {
  try {
    sessionStorage.removeItem(PENDING_EMAIL_KEY)
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
}
