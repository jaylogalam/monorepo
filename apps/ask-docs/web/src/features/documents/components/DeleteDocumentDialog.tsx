import { useEffect } from "react"
import { XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

import type { DocumentItem } from "../api/types"

export function DeleteDocumentDialog({
  doc,
  pending,
  onCancel,
  onConfirm,
}: {
  doc: DocumentItem | null
  pending: boolean
  onCancel: () => void
  onConfirm: (doc: DocumentItem) => void
}) {
  useEffect(() => {
    if (!doc) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pending) onCancel()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [doc, pending, onCancel])

  if (!doc) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4 backdrop-blur-[1px] sm:p-8"
      onClick={(e) => {
        if (e.target === e.currentTarget && !pending) onCancel()
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="del-title"
        aria-describedby="del-desc"
        className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-xl"
      >
        <header className="flex items-start justify-between gap-4">
          <h2
            id="del-title"
            className="font-heading text-lg leading-[26px] font-semibold text-foreground"
          >
            Delete &ldquo;{doc.title}&rdquo;?
          </h2>
          <button
            type="button"
            disabled={pending}
            aria-label="Close dialog"
            onClick={onCancel}
            className="rounded p-1 text-muted-foreground hover:bg-surface-low disabled:pointer-events-none disabled:opacity-40"
          >
            <XIcon className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </header>
        <p
          id="del-desc"
          className="text-sm leading-[22px] text-muted-foreground"
        >
          This document and all of its indexed passages will be permanently
          deleted. Staff will no longer see it in Ask results.
        </p>
        <footer className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={onCancel}
            className="rounded px-4 py-2 text-sm font-medium"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={() => onConfirm(doc)}
            className="rounded px-4 py-2 text-sm font-medium"
          >
            {pending ? "Deleting…" : "Delete document"}
          </Button>
        </footer>
      </div>
    </div>
  )
}
