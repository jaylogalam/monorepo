const STOPWORDS = new Set(
  "a an and are as at be by can do does for from how i if in is it me my of on or the to was what when where which who why will with you your get".split(
    " "
  )
)

export type AnswerPart =
  | { type: "text"; value: string }
  | { type: "citation"; index: number }

/** Splits answer text on `[N]` markers; markers outside `valid` stay plain text. */
export function parseAnswerCitations(
  text: string,
  valid: ReadonlySet<number>
): AnswerPart[] {
  const parts: AnswerPart[] = []
  let last = 0
  for (const match of text.matchAll(/\[(\d+)\]/g)) {
    const index = Number(match[1])
    if (!valid.has(index)) continue
    if (match.index > last)
      parts.push({ type: "text", value: text.slice(last, match.index) })
    parts.push({ type: "citation", index })
    last = match.index + match[0].length
  }
  if (last < text.length) parts.push({ type: "text", value: text.slice(last) })
  return parts
}

export type Segment = { text: string; mark: boolean }

/** Marks the question's meaningful words inside a passage, keeping original casing. */
export function highlightPassage(content: string, query: string): Segment[] {
  const terms = [
    ...new Set(
      query
        .toLowerCase()
        .split(/\s+/)
        .map((t) => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
        .filter((t) => t.length > 1 && !STOPWORDS.has(t))
    ),
  ].sort((a, b) => b.length - a.length)
  if (terms.length === 0) return [{ text: content, mark: false }]
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  const pattern = new RegExp(`(${escaped.join("|")})`, "gi")
  // split() with a capture group puts the matches at the odd indexes.
  return content
    .split(pattern)
    .map((text, i) => ({ text, mark: i % 2 === 1 }))
    .filter((s) => s.text !== "")
}

const time = (d: Date) =>
  d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })

export function formatTurnTimestamp(iso: string, now = new Date()): string {
  const date = new Date(iso)
  const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000)
  if (days === 0) return `Today, ${time(date)}`
  if (days === 1) return `Yesterday, ${time(date)}`
  return `${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${time(date)}`
}
