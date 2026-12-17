import { useEffect, useRef, useState } from "react"
import { MoreHorizontalIcon } from "lucide-react"

import { openDocumentFile } from "@/features/ask/api/ask-api"

import type { DocumentItem } from "../api/types"
import { formatUploadDate } from "../lib/format"

function StatusCell({ doc }: { doc: DocumentItem }) {
  switch (doc.status) {
    case "ready":
      return (
        <span className="text-xs font-medium text-success">Ready</span>
      )
    case "replacing":
      return (
        <span className="text-xs font-medium text-primary">Replacing…</span>
      )
    case "indexing":
      return (
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-medium text-warning">Indexing</span>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {doc.progress ?? 0}%
          </span>
        </div>
      )
    case "queued":
      return (
        <span className="text-xs font-medium text-muted-foreground">
          Queued
        </span>
      )
    case "waiting_for_quota":
      return (
        <span className="text-xs font-medium text-warning">
          Waiting for quota
        </span>
      )
    case "failed":
      return (
        <span className="text-xs font-medium text-destructive">Failed</span>
      )
  }
}

function RowMenu({
  doc,
  open,
  onToggle,
  onClose,
  onReplace,
  onRetry,
  onDelete,
}: {
  doc: DocumentItem
  open: boolean
  onToggle: () => void
  onClose: () => void
  onReplace: (doc: DocumentItem) => void
  onRetry: (doc: DocumentItem) => void
  onDelete: (doc: DocumentItem) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose()
        btn.current?.focus()
      }
    }
    document.addEventListener("click", onClick)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("click", onClick)
      document.removeEventListener("keydown", onKey)
    }
  }, [open, onClose])

  const canOpen = doc.status === "ready" || doc.status === "replacing"
  const canReplace = doc.status === "ready"
  const canRetry = doc.status === "failed"
  const deleteDisabled = doc.status === "replacing"

  return (
    <div ref={root} className="relative inline-block text-left">
      <button
        ref={btn}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${doc.title}`}
        onClick={(e) => {
          e.stopPropagation()
          onToggle()
        }}
        className={`inline-flex size-8 items-center justify-center rounded transition-colors focus:outline-none focus:ring-1 focus:ring-ring ${
          open
            ? "bg-muted text-foreground"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }`}
      >
        <MoreHorizontalIcon className="size-4" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-20 mt-1 w-40 rounded-md border border-border bg-card py-1 text-left shadow-sm"
        >
          {canOpen && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose()
                void openDocumentFile(doc.id, null)
              }}
              className="w-full px-3.5 py-2 text-left text-xs font-medium text-foreground hover:bg-muted"
            >
              Open
            </button>
          )}
          {canReplace && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose()
                onReplace(doc)
              }}
              className="w-full px-3.5 py-2 text-left text-xs font-medium text-foreground hover:bg-muted"
            >
              Replace file
            </button>
          )}
          {canRetry && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose()
                onRetry(doc)
              }}
              className="w-full px-3.5 py-2 text-left text-xs font-medium text-primary hover:bg-muted"
            >
              Retry
            </button>
          )}
          {(canOpen || canReplace || canRetry) && (
            <div className="my-1 border-t border-border/60" />
          )}
          <button
            type="button"
            role="menuitem"
            disabled={deleteDisabled}
            onClick={() => {
              if (deleteDisabled) return
              onClose()
              onDelete(doc)
            }}
            className={`w-full px-3.5 py-2 text-left text-xs font-medium ${
              deleteDisabled
                ? "cursor-not-allowed text-muted-foreground opacity-40"
                : "text-destructive hover:bg-muted"
            }`}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  )
}

export function DocumentsTable({
  documents,
  isAdmin,
  filterQuery,
  onReplace,
  onRetry,
  onDelete,
}: {
  documents: DocumentItem[]
  isAdmin: boolean
  filterQuery: string
  onReplace: (doc: DocumentItem) => void
  onRetry: (doc: DocumentItem) => void
  onDelete: (doc: DocumentItem) => void
}) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)

  return (
    <div className="w-full overflow-x-auto md:overflow-visible">
      <table className="w-full border-collapse text-left">
        <thead className="border-t border-b border-border">
          <tr>
            <th
              scope="col"
              className="py-3 pr-4 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground"
            >
              Title
            </th>
            <th
              scope="col"
              className="px-4 py-3 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground"
            >
              Type
            </th>
            <th
              scope="col"
              className="px-4 py-3 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground"
            >
              Pages
            </th>
            <th
              scope="col"
              className="px-4 py-3 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground"
            >
              Uploaded
            </th>
            <th
              scope="col"
              className={`py-3 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground ${
                isAdmin ? "px-4" : "pl-4"
              }`}
            >
              Status
            </th>
            {isAdmin && (
              <th
                scope="col"
                className="py-3 pl-4 text-right font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground"
              >
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {documents.length === 0 ? (
            <tr>
              <td
                colSpan={isAdmin ? 6 : 5}
                className="py-12 text-center text-sm text-muted-foreground"
              >
                No documents match &ldquo;{filterQuery}&rdquo;.
              </td>
            </tr>
          ) : (
            documents.map((doc) => {
              const openable =
                doc.status === "ready" || doc.status === "replacing"
              return (
                <tr key={doc.id}>
                  <td className="py-3.5 pr-4">
                    {openable ? (
                      <button
                        type="button"
                        onClick={() => void openDocumentFile(doc.id, null)}
                        className="text-left text-sm font-semibold text-foreground hover:text-primary hover:underline"
                      >
                        {doc.title}
                      </button>
                    ) : (
                      <div className="text-sm font-semibold text-foreground">
                        {doc.title}
                      </div>
                    )}
                    {doc.status === "replacing" && (
                      <div className="text-[13px] text-muted-foreground">
                        Previous version remains searchable while replacing
                      </div>
                    )}
                    {doc.status === "failed" && doc.error_reason && (
                      <div className="text-[13px] text-destructive">
                        {doc.error_reason}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                    {doc.file_type.toUpperCase()}
                  </td>
                  <td className="px-4 py-3.5 text-sm text-muted-foreground tabular-nums">
                    {doc.page_count ?? "—"}
                  </td>
                  <td className="px-4 py-3.5 text-sm text-muted-foreground tabular-nums">
                    {formatUploadDate(doc.created_at)}
                  </td>
                  <td className={`py-3.5 ${isAdmin ? "px-4" : "pl-4"}`}>
                    <StatusCell doc={doc} />
                  </td>
                  {isAdmin && (
                    <td className="py-3.5 pl-4 text-right">
                      <RowMenu
                        doc={doc}
                        open={openMenuId === doc.id}
                        onToggle={() =>
                          setOpenMenuId((cur) =>
                            cur === doc.id ? null : doc.id
                          )
                        }
                        onClose={() => setOpenMenuId(null)}
                        onReplace={onReplace}
                        onRetry={onRetry}
                        onDelete={onDelete}
                      />
                    </td>
                  )}
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
