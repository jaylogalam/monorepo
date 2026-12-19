import { useSyncExternalStore } from "react"

import { authClient, clearJwtCache, getJwt } from "@/lib/auth"

const rawApiUrl = import.meta.env.VITE_API_URL
if (!rawApiUrl) {
  throw new Error("Missing VITE_API_URL (copy web/.env.example to web/.env)")
}
const API_URL = rawApiUrl.replace(/\/$/, "")
const WAKE_AFTER_MS = 3_000
const POLL_MS = 5_000
const WAKE_TIMEOUT_MS = 90_000

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, detail: string) {
    super(detail)
    this.status = status
  }
}

let wakingCount = 0
const listeners = new Set<() => void>()
type ForbiddenHandler = (detail: string, path: string) => void
let forbiddenHandler: ForbiddenHandler | null = null

export function registerForbiddenHandler(
  handler: ForbiddenHandler | null
): void {
  forbiddenHandler = handler
}

function notifyWaking() {
  listeners.forEach((listener) => listener())
}

function beginWaking(): () => void {
  let active = true
  wakingCount += 1
  if (wakingCount === 1) notifyWaking()
  return () => {
    if (!active) return
    active = false
    wakingCount = Math.max(0, wakingCount - 1)
    if (wakingCount === 0) notifyWaking()
  }
}

export function isServerWaking(): boolean {
  return wakingCount > 0
}

/** True while the sleeping server starts up (FR-28). */
export function useServerWaking(): boolean {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, isServerWaking)
}

function abortReason(signal?: AbortSignal | null): unknown {
  if (signal?.reason !== undefined) return signal.reason
  return new DOMException("The operation was aborted.", "AbortError")
}

function isAbortError(error: unknown, signal?: AbortSignal | null): boolean {
  if (signal?.aborted) return true
  return error instanceof Error && error.name === "AbortError"
}

function sleep(ms: number, signal?: AbortSignal | null): Promise<void> {
  if (signal?.aborted) return Promise.reject(abortReason(signal))
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timeoutId)
      reject(abortReason(signal))
    }
    const timeoutId = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort)
      resolve()
    }, ms)
    signal?.addEventListener("abort", onAbort, { once: true })
  })
}

async function waitForHealth(
  deadlineMs: number,
  signal?: AbortSignal | null
): Promise<void> {
  for (;;) {
    if (signal?.aborted) throw abortReason(signal)
    const remainingBeforeFetch = deadlineMs - Date.now()
    if (remainingBeforeFetch <= 0) {
      throw new ApiError(0, "The server didn't respond")
    }
    const attemptController = new AbortController()
    const onParentAbort = () => attemptController.abort(abortReason(signal))
    signal?.addEventListener("abort", onParentAbort, { once: true })
    const attemptTimer = setTimeout(
      () => attemptController.abort(),
      remainingBeforeFetch
    )
    try {
      const response = await fetch(`${API_URL}/health`, {
        signal: attemptController.signal,
      })
      if (response.ok) return
    } catch (error) {
      if (signal?.aborted) throw abortReason(signal)
      if (
        error instanceof Error &&
        error.name === "AbortError" &&
        Date.now() >= deadlineMs
      ) {
        throw new ApiError(0, "The server didn't respond")
      }
      // Server still starting.
    } finally {
      clearTimeout(attemptTimer)
      signal?.removeEventListener("abort", onParentAbort)
    }
    const remaining = deadlineMs - Date.now()
    if (remaining <= 0) {
      throw new ApiError(0, "The server didn't respond")
    }
    await sleep(Math.min(POLL_MS, remaining), signal)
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

  const startedAt = Date.now()
  const deadlineMs = startedAt + WAKE_TIMEOUT_MS
  let stopWaking: (() => void) | null = null
  let probeController: AbortController | null = null

  const abortProbe = () => {
    if (probeController) {
      probeController.abort()
      probeController = null
    }
  }

  const clearWaking = () => {
    abortProbe()
    if (stopWaking) {
      const stop = stopWaking
      stopWaking = null
      stop()
    }
  }

  const timer = setTimeout(() => {
    stopWaking = beginWaking()
    const controller = new AbortController()
    probeController = controller
    void waitForHealth(deadlineMs, controller.signal).then(
      () => {
        if (!controller.signal.aborted && probeController === controller) {
          clearWaking()
        }
      },
      () => {
        if (!controller.signal.aborted && probeController === controller) {
          clearWaking()
        }
      }
    )
  }, WAKE_AFTER_MS)

  let response: Response
  try {
    response = await send()
    clearTimeout(timer)
    clearWaking()
  } catch (error) {
    clearTimeout(timer)
    if (isAbortError(error, init.signal)) {
      clearWaking()
      throw error
    }
    abortProbe()
    let catchTimer: ReturnType<typeof setTimeout> | null = null
    if (!stopWaking) {
      const waitBeforeBanner = Math.max(
        0,
        startedAt + WAKE_AFTER_MS - Date.now()
      )
      if (waitBeforeBanner === 0) {
        stopWaking = beginWaking()
      } else {
        catchTimer = setTimeout(() => {
          stopWaking = beginWaking()
        }, waitBeforeBanner)
      }
    }
    try {
      // The request died while the server was starting: retry once it is up.
      await waitForHealth(deadlineMs, init.signal)
    } finally {
      if (catchTimer !== null) clearTimeout(catchTimer)
      clearWaking()
    }
    response = await send()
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
