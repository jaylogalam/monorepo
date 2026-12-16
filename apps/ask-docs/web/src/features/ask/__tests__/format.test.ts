import { describe, expect, it } from "vitest"

import { documentUrl } from "../api/ask-api"
import {
  formatTurnTimestamp,
  highlightPassage,
  parseAnswerCitations,
} from "../lib/format"

describe("parseAnswerCitations", () => {
  it("turns valid [N] markers into citation parts and leaves invalid ones as text", () => {
    const parts = parseAnswerCitations(
      "Up to 16 weeks [1] in two blocks [2] or [99] and again [1].",
      new Set([1, 2])
    )
    expect(parts).toEqual([
      { type: "text", value: "Up to 16 weeks " },
      { type: "citation", index: 1 },
      { type: "text", value: " in two blocks " },
      { type: "citation", index: 2 },
      { type: "text", value: " or [99] and again " },
      { type: "citation", index: 1 },
      { type: "text", value: "." },
    ])
  })
})

describe("highlightPassage", () => {
  it("highlights meaningful words case-insensitively while preserving original case", () => {
    const segments = highlightPassage(
      "Parental leave includes ZX-9000 and v1.2 (not v1X2).",
      "What is the parental leave, ZX-9000, and v1.2 limit?"
    )
    expect(segments.filter((s) => s.mark).map((s) => s.text)).toEqual([
      "Parental",
      "leave",
      "ZX-9000",
      "v1.2",
    ])
    expect(segments.map((s) => s.text).join("")).toBe(
      "Parental leave includes ZX-9000 and v1.2 (not v1X2)."
    )
  })

  it("returns unhighlighted text when query only has stopwords", () => {
    expect(highlightPassage("Some content", "how do i get the")).toEqual([
      { text: "Some content", mark: false },
    ])
  })
})

describe("documentUrl", () => {
  it("appends #page=N only for PDFs with a page number", () => {
    expect(documentUrl("https://files.test/a.pdf", "pdf", 12)).toBe(
      "https://files.test/a.pdf#page=12"
    )
    expect(documentUrl("https://files.test/a.pdf", "pdf", null)).toBe(
      "https://files.test/a.pdf"
    )
    expect(documentUrl("https://files.test/a.docx", "docx", 3)).toBe(
      "https://files.test/a.docx"
    )
  })
})

describe("formatTurnTimestamp", () => {
  it("formats today, yesterday, and older dates", () => {
    const now = new Date(2026, 11, 17, 15, 0)
    expect(formatTurnTimestamp(new Date(2026, 11, 17, 12, 48).toISOString(), now)).toMatch(
      /^Today, 12:48 PM$/
    )
    expect(formatTurnTimestamp(new Date(2026, 11, 16, 9, 5).toISOString(), now)).toMatch(
      /^Yesterday, 9:05 AM$/
    )
    expect(formatTurnTimestamp(new Date(2026, 10, 2, 8, 30).toISOString(), now)).toMatch(
      /^Nov 2, 8:30 AM$/
    )
  })
})
