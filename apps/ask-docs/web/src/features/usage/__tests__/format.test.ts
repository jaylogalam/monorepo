import { describe, expect, it } from "vitest"

import { barTone, formatNumber, usagePercent } from "../lib/format"

describe("usagePercent", () => {
  it("computes clamped percentages and handles zero limits", () => {
    expect(usagePercent(0, 1000)).toBe(0)
    expect(usagePercent(412, 1500)).toBe(27)
    expect(usagePercent(1600, 1500)).toBe(100)
    expect(usagePercent(0, 0)).toBe(0)
    expect(usagePercent(5, 0)).toBe(100)
  })
})

describe("barTone", () => {
  it("returns primary below 75%, warning at 75-99%, destructive at 100%", () => {
    expect(barTone(74, 100)).toBe("primary")
    expect(barTone(75, 100)).toBe("warning")
    expect(barTone(99, 100)).toBe("warning")
    expect(barTone(100, 100)).toBe("destructive")
    expect(barTone(150, 100)).toBe("destructive")
  })
})

describe("formatNumber", () => {
  it("formats numbers with US thousands separators", () => {
    expect(formatNumber(0)).toBe("0")
    expect(formatNumber(1500)).toBe("1,500")
  })
})
