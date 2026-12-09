import { useSyncExternalStore } from "react"

import { authClient, getJwt } from "@/lib/auth"

const API_URL = import.meta.env.VITE_API_URL.replace(/\/$/, "")
const WAKE_AFTER_MS = 3_000
const POLL_MS = 5_000

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, detail: string) {
    super(detail)
    this.status = status
  }
}

let waking = false
const listeners = new Set<() => void>()

function setWaking(value: boolean) {
  waking = value
  listeners.forEach((listener) => listener())
}

/** True while the sleeping server starts up (FR-28). */
export function useServerWaking(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => waking
  )
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitForHealth(): Promise<void> {
  for (;;) {
    try {
      const response = await fetch(`${API_URL}/health`)
      if (response.ok) return
    } catch {
      // Server still starting.
    }
    await sleep(POLL_MS)
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const send = async () => {
    const token = await getJwt()
    const headers = new Headers(init.headers)
    if (token) headers.set("Authorization", `Bearer ${token}`)
    return fetch(`${API_URL}${path}`, { ...init, headers })
  }

  const pending = send()
  const timer = setTimeout(() => {
    setWaking(true)
    void waitForHealth().then(() => setWaking(false))
  }, WAKE_AFTER_MS)

  let response: Response
  try {
    response = await pending
  } catch {
    // The request died while the server was starting: retry once it is up.
    await waitForHealth()
    setWaking(false)
    response = await send()
  } finally {
    clearTimeout(timer)
  }

  if (response.status === 401) {
    await authClient.signOut()
    window.location.assign("/sign-in")
    throw new ApiError(401, "Sign in again")
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      detail?: string
    }
    throw new ApiError(response.status, body.detail ?? "Something went wrong")
  }
  return (await response.json()) as T
}
