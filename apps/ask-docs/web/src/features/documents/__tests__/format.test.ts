import { describe, expect, it } from "vitest"

import { formatUploadDate, statusLabel } from "../lib/format"

describe("formatUploadDate", () => {
  it("formats ISO dates as Mon DD, YYYY", () => {
    expect(formatUploadDate("2026-10-14T15:00:00.000Z")).toMatch(/2026$/)
    expect(formatUploadDate(new Date(2026, 9, 14, 12, 0).toISOString())).toBe(
      "Oct 14, 2026"
    )
  })
})

describe("statusLabel", () => {
  it("maps all six document statuses to display labels", () => {
    expect(statusLabel("ready")).toBe("Ready")
    expect(statusLabel("replacing")).toBe("Replacing…")
    expect(statusLabel("indexing")).toBe("Indexing")
    expect(statusLabel("queued")).toBe("Queued")
    expect(statusLabel("waiting_for_quota")).toBe("Waiting for quota")
    expect(statusLabel("failed")).toBe("Failed")
  })
})
