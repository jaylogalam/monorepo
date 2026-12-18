import { useSyncExternalStore } from "react"

import { authClient, clearJwtCache, getJwt } from "@/lib/auth"

const rawApiUrl = import.meta.env.VITE_API_URL
if (!rawApiUrl) {
  throw new Error("Missing VITE_API_URL (copy web/.env.example to web/.env)")
}
const API_URL = rawApiUrl.replace(/\/$/, "")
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
type ForbiddenHandler = (detail: string, path: string) => void
let forbiddenHandler: ForbiddenHandler | null = null

export function registerForbiddenHandler(
  handler: ForbiddenHandler | null
): void {
  forbiddenHandler = handler
}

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

/** Authenticated fetch with the wake-up banner and 401 handling; throws ApiError when not ok. */
export async function apiFetch(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const send = async (forceRefresh = false) => {
    const token = await getJwt({ forceRefresh })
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
    clearJwtCache()
    const refreshed = await getJwt({ forceRefresh: true })
    if (refreshed) {
      response = await send()
    }
  }

  if (response.status === 401) {
    clearJwtCache()
    await authClient.signOut()
    try {
      sessionStorage.removeItem("askdocs:pending-auth-email")
    } catch {
      // Ignore storage access errors in restricted browser contexts.
    }
    window.location.assign("/sign-in")
    throw new ApiError(401, "Sign in again")
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      detail?: string
    }
    const detail = body.detail ?? "Something went wrong"
    if (response.status === 403 && forbiddenHandler) {
      forbiddenHandler(detail, path)
    }
    throw new ApiError(response.status, detail)
  }
  return response
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const response = await apiFetch(path, init)
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

function sendXhrUpload(
  path: string,
  formData: FormData,
  token: string | null,
  onProgress: (pct: number) => void
): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open("POST", `${API_URL}${path}`)
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)))
      }
    }
    xhr.onload = () =>
      resolve({ status: xhr.status, text: xhr.responseText ?? "" })
    xhr.onerror = () => reject(new Error("Upload failed"))
    xhr.send(formData)
  })
}

/** Multipart upload with upload-progress callback and 401 refresh handling. */
export async function apiUpload<T>(
  path: string,
  formData: FormData,
  onProgress: (pct: number) => void
): Promise<T> {
  let token = await getJwt()
  let result = await sendXhrUpload(path, formData, token, onProgress)
  if (result.status === 401) {
    clearJwtCache()
    token = await getJwt({ forceRefresh: true })
    if (token) {
      result = await sendXhrUpload(path, formData, token, onProgress)
    }
  }
  if (result.status === 401) {
    clearJwtCache()
    await authClient.signOut()
    try {
      sessionStorage.removeItem("askdocs:pending-auth-email")
    } catch {
      // Ignore storage access errors in restricted browser contexts.
    }
    window.location.assign("/sign-in")
    throw new ApiError(401, "Sign in again")
  }
  let parsed: unknown = {}
  if (result.text) {
    try {
      parsed = JSON.parse(result.text)
    } catch {
      parsed = {}
    }
  }
  if (result.status < 200 || result.status >= 300) {
    const detail = (parsed as { detail?: string }).detail ?? "Upload failed"
    if (result.status === 403 && forbiddenHandler) {
      forbiddenHandler(detail, path)
    }
    throw new ApiError(result.status, detail)
  }
  onProgress(100)
  return parsed as T
}
