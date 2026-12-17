import { Fragment } from "react"

import { openDocumentFile } from "../api/ask-api"
import type { AskStatus, Citation, Passage } from "../api/types"
import {
  formatTurnTimestamp,
  highlightPassage,
  parseAnswerCitations,
} from "../lib/format"

export type Turn = {
  key: string
  question: string
  createdAt: string
  answer: string
  status: "streaming" | AskStatus
  notice: string | null
  /** null until the passages arrive */
  passages: Passage[] | null
  citations: Citation[]
}

const where = (p: { page_number: number | null; heading: string | null }) =>
  p.page_number ? `p. ${p.page_number}` : p.heading ? `§ ${p.heading}` : ""

function OpenButton({
  documentId,
  page,
  label,
}: {
  documentId: string
  page: number | null
  label: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => void openDocumentFile(documentId, page)}
      className="shrink-0 text-xs font-medium text-primary hover:underline"
    >
      Open
    </button>
  )
}

function Heading({
  title,
  aside,
}: {
  title: string
  aside?: string
}) {
  return (
    <div className="flex items-baseline justify-between border-b pb-3">
      <h2 className="font-heading text-lg font-semibold">{title}</h2>
      {aside && (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {aside}
        </span>
      )}
    </div>
  )
}

function PassageSkeleton() {
  return (
    <section aria-label="Loading passages" className="flex flex-col">
      <Heading title="Passages" aside="Searching documents…" />
      <div className="divide-y">
        {[3, 2].map((lines) => (
          <div key={lines} className="flex animate-pulse flex-col gap-3 py-5">
            <div className="flex items-center gap-2.5">
              <div className="h-4 w-8 rounded-sm bg-surface-high" />
              <div className="h-4 w-44 rounded-sm bg-surface-high" />
            </div>
            <div className="flex flex-col gap-2">
              {Array.from({ length: lines }, (_, i) => (
                <div key={i} className="h-3.5 w-full rounded-sm bg-muted" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function PassageList({
  turn,
  title,
  aside,
}: {
  turn: Turn
  title: string
  aside?: string
}) {
  const passages = turn.passages ?? []
  if (passages.length === 0) return null
  return (
    <section aria-label={title} className="flex flex-col">
      <Heading title={title} aside={aside} />
      <div className="divide-y">
        {passages.map((p) => (
          <article
            key={p.id}
            id={`passage-${turn.key}-${p.index}`}
            className="flex flex-col gap-2 py-5"
          >
            <header className="flex items-baseline justify-between gap-4">
              <div className="flex min-w-0 items-baseline gap-2.5">
                <span className="font-mono text-xs text-muted-foreground">
                  {p.file_type.toUpperCase()}
                </span>
                <h3 className="text-sm font-semibold">{p.title}</h3>
                <span className="text-[13px] text-muted-foreground">
                  {where(p)}
                </span>
              </div>
              <OpenButton
                documentId={p.document_id}
                page={p.page_number}
                label={`Open ${p.title}`}
              />
            </header>
            <p className="leading-relaxed text-muted-foreground">
              {highlightPassage(p.content, turn.question).map((s, i) =>
                s.mark ? (
                  <mark
                    key={i}
                    className="rounded-sm bg-highlight px-1 text-on-highlight"
                  >
                    {s.text}
                  </mark>
                ) : (
                  <Fragment key={i}>{s.text}</Fragment>
                )
              )}
            </p>
          </article>
        ))}
      </div>
    </section>
  )
}

function Answer({ turn }: { turn: Turn }) {
  const streaming = turn.status === "streaming"
  const valid = new Set((turn.passages ?? []).map((p) => p.index))
  const jump = (index: number) =>
    document
      .getElementById(`passage-${turn.key}-${index}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" })
  return (
    <section
      aria-label={streaming ? "Streaming answer" : "Answer"}
      className="flex flex-col gap-5"
    >
      <p className="text-pretty text-base leading-relaxed">
        {parseAnswerCitations(turn.answer, valid).map((part, i) =>
          part.type === "text" ? (
            <Fragment key={i}>{part.value}</Fragment>
          ) : (
            <a
              key={i}
              href={`#passage-${turn.key}-${part.index}`}
              onClick={(e) => {
                e.preventDefault()
                jump(part.index)
              }}
              className="font-mono text-xs text-primary hover:underline"
            >
              [{part.index}]
            </a>
          )
        )}
        {streaming && (
          <span
            aria-hidden="true"
            className="ml-1 inline-block h-5 w-0.5 animate-pulse bg-primary align-middle"
          />
        )}
      </p>
      {turn.citations.length > 0 && (
        <div className="flex flex-col gap-2 border-t pt-4">
          <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Sources
          </span>
          <ol className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {turn.citations.map((c) => (
              <li key={c.index} className="inline-flex items-baseline gap-2">
                <span className="font-mono text-xs text-primary">
                  [{c.index}]
                </span>
                <span className="text-xs font-medium">{c.title}</span>
                <span className="text-[13px] text-muted-foreground">
                  {where(c)}
                </span>
                <OpenButton
                  documentId={c.document_id}
                  page={c.page_number}
                  label={`Open source ${c.index}`}
                />
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  )
}

export function AnswerTurn({ turn }: { turn: Turn }) {
  const { status, passages } = turn
  const count = passages?.length ?? 0
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="text-center">
          <time
            dateTime={turn.createdAt}
            className="font-mono text-xs text-muted-foreground"
          >
            {formatTurnTimestamp(turn.createdAt)}
          </time>
        </div>
        <div className="flex justify-end">
          <div className="max-w-xl rounded-2xl rounded-br-sm border bg-surface-high px-4 py-2.5 text-base">
            {turn.question}
          </div>
        </div>
      </div>

      {(status === "streaming" || status === "answered") && turn.answer && (
        <Answer turn={turn} />
      )}

      {status === "not_in_documents" && (
        <section className="flex flex-col gap-1.5 border-l-2 py-1 pl-5">
          <h2 className="font-heading text-lg font-semibold">
            Not in the documents
          </h2>
          <p className="text-pretty leading-relaxed text-muted-foreground">
            This question isn&apos;t covered by the indexed company documents.
            Review the closest passages below, or check with the document
            owner.
          </p>
        </section>
      )}

      {passages === null ? (
        <PassageSkeleton />
      ) : status === "not_in_documents" ? (
        <PassageList
          turn={turn}
          title="Closest passages"
          aside={`${count} ${count === 1 ? "passage" : "passages"}`}
        />
      ) : status === "streaming" || status === "answered" ? (
        <PassageList
          turn={turn}
          title="Passages"
          aside={`${count} matching ${count === 1 ? "passage" : "passages"}`}
        />
      ) : (
        <PassageList turn={turn} title="Passages" />
      )}
    </div>
  )
}
