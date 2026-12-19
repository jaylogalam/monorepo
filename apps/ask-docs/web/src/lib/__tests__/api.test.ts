import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth", () => ({
  authClient: { signOut: vi.fn().mockResolvedValue(undefined) },
  clearJwtCache: vi.fn(),
  getJwt: vi.fn().mockResolvedValue("fake-jwt"),
}))

import { ApiError, apiFetch, isServerWaking } from "../api"

describe("apiFetch server wake-up", () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    vi.useFakeTimers()
    fetchMock.mockReset()
    vi.stubGlobal("fetch", fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it("shows waking banner at 3s, polls /health every 5s once, and times out at 90s", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"))

    const promise = apiFetch("/me")
    const assertion = expect(promise).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof ApiError &&
        err.status === 0 &&
        err.message === "The server didn't respond"
    )

    // Allow initial /me rejection and first /health attempt to settle at t=0.
    await vi.advanceTimersByTimeAsync(0)
    expect(isServerWaking()).toBe(false)
    expect(
      fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/health"))
    ).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(2_999)
    expect(isServerWaking()).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    expect(isServerWaking()).toBe(true)
    expect(
      fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/health"))
    ).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(2_000)
    expect(
      fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/health"))
    ).toHaveLength(2)

    await vi.advanceTimersByTimeAsync(85_000)
    await assertion
    expect(isServerWaking()).toBe(false)
    // 18 attempts at t = 0, 5s, ..., 85s (no duplicate poller).
    expect(
      fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/health"))
    ).toHaveLength(18)
  })

  it("recovers when /health returns 200 and retries the original request", async () => {
    let meCalls = 0
    let healthCalls = 0
    fetchMock.mockImplementation((input) => {
      const url = String(input)
      if (url.endsWith("/health")) {
        healthCalls += 1
        if (healthCalls < 2) {
          return Promise.reject(new TypeError("Failed to fetch"))
        }
        return Promise.resolve(
          new Response(JSON.stringify({ status: "ok" }), { status: 200 })
        )
      }
      meCalls += 1
      if (meCalls === 1) {
        return Promise.reject(new TypeError("Failed to fetch"))
      }
      return Promise.resolve(
        new Response(JSON.stringify({ id: "u1" }), { status: 200 })
      )
    })

    const promise = apiFetch("/me")
    await vi.advanceTimersByTimeAsync(3_000)
    expect(isServerWaking()).toBe(true)

    await vi.advanceTimersByTimeAsync(2_000)
    const response = await promise
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ id: "u1" })
    expect(isServerWaking()).toBe(false)
    expect(meCalls).toBe(2)
    expect(healthCalls).toBe(2)
  })

  it("rejects immediately on AbortSignal without waking or polling /health", async () => {
    const controller = new AbortController()
    fetchMock.mockImplementation((_input, init) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener(
          "abort",
          () => reject(new DOMException("Aborted", "AbortError")),
          { once: true }
        )
      })
    })

    const promise = apiFetch("/me", { signal: controller.signal })
    const assertion = expect(promise).rejects.toMatchObject({
      name: "AbortError",
    })

    await vi.advanceTimersByTimeAsync(0)
    controller.abort()
    await assertion
    expect(isServerWaking()).toBe(false)
    expect(
      fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/health"))
    ).toHaveLength(0)

    await vi.advanceTimersByTimeAsync(10_000)
    expect(isServerWaking()).toBe(false)
    expect(
      fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/health"))
    ).toHaveLength(0)
  })

  it("clears waking banner and cancels health probe when a slow request resolves", async () => {
    let resolveMe: ((value: Response) => void) | undefined
    let probeAborted = false
    fetchMock.mockImplementation((input, init) => {
      const url = String(input)
      if (url.endsWith("/health")) {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener(
            "abort",
            () => {
              probeAborted = true
              reject(new DOMException("Aborted", "AbortError"))
            },
            { once: true }
          )
        })
      }
      return new Promise((resolve) => {
        resolveMe = resolve
      })
    })

    const promise = apiFetch("/me")
    await vi.advanceTimersByTimeAsync(3_000)
    expect(isServerWaking()).toBe(true)
    expect(
      fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/health"))
    ).toHaveLength(1)

    resolveMe?.(new Response(JSON.stringify({ id: "u1" }), { status: 200 }))
    const response = await promise
    expect(response.status).toBe(200)
    expect(isServerWaking()).toBe(false)
    expect(probeAborted).toBe(true)

    await vi.advanceTimersByTimeAsync(15_000)
    expect(
      fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/health"))
    ).toHaveLength(1)
  })
})
