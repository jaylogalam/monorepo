import { describe, expect, it } from "vitest"

import { parseSseBuffer } from "../api/sse"

describe("parseSseBuffer", () => {
  it("splits complete frames across chunk boundaries", () => {
    const first = parseSseBuffer(
      'event: meta\ndata: {"conversation_id":"c1","conversation_title":"Hi","created_at":"2026-12-16T00:00:00Z"}\n\nevent: tok'
    )
    expect(first.events).toEqual([
      {
        event: "meta",
        data: {
          conversation_id: "c1",
          conversation_title: "Hi",
          created_at: "2026-12-16T00:00:00Z",
        },
      },
    ])
    expect(first.rest).toBe("event: tok")

    const second = parseSseBuffer(
      `${first.rest}en\r\ndata: {"text":"Hello"}\r\n\r\n`
    )
    expect(second.events).toEqual([{ event: "token", data: { text: "Hello" } }])
    expect(second.rest).toBe("")
  })

  it("ignores comment lines, empty frames, and handles multiline data", () => {
    const { events, rest } = parseSseBuffer(
      ': keepalive\n\nevent: done\ndata: {"message_id":"m1",\ndata: "status":"answered","notice":null,"citations":[],"remaining_answers":29,"daily_limit":30}\n\n'
    )
    expect(rest).toBe("")
    expect(events).toEqual([
      {
        event: "done",
        data: {
          message_id: "m1",
          status: "answered",
          notice: null,
          citations: [],
          remaining_answers: 29,
          daily_limit: 30,
        },
      },
    ])
  })
})
