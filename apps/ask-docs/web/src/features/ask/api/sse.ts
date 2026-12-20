import { apiFetch } from "@/lib/api"

import type { SseEvent } from "./types"

/** Splits complete SSE frames off the front of `buffer`; the incomplete tail is returned as `rest`. */
export function parseSseBuffer(buffer: string): {
  events: SseEvent[]
  rest: string
} {
  const normalized = buffer.replace(/\r\n/g, "\n")
  const frames = normalized.split("\n\n")
  const rest = frames.pop() ?? ""
  const events: SseEvent[] = []
  for (const frame of frames) {
    let event = ""
    const data: string[] = []
    for (const line of frame.split("\n")) {
      if (line.startsWith(":")) continue
      if (line.startsWith("event:")) event = line.slice(6).trim()
      else if (line.startsWith("data:"))
        data.push(line.slice(5).replace(/^ /, ""))
    }
    if (!event || data.length === 0) continue
    events.push({ event, data: JSON.parse(data.join("\n")) } as SseEvent)
  }
  return { events, rest }
}

export type AskParams = { question: string; conversationId?: string | null }

export async function streamAsk(
  params: AskParams,
  onEvent: (event: SseEvent) => void,
  signal?: AbortSignal
): Promise<void> {
  const response = await apiFetch("/ask", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify({
      question: params.question,
      conversation_id: params.conversationId ?? null,
    }),
    signal,
  })
  if (!response.body) throw new Error("No response body")
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const parsed = parseSseBuffer(buffer)
    buffer = parsed.rest
    parsed.events.forEach(onEvent)
  }
}
