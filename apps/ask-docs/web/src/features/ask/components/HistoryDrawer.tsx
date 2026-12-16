import { useEffect, useRef, useState } from "react"
import { HistoryIcon, PlusIcon, Trash2Icon } from "lucide-react"

import { useConversations, useDeleteConversation } from "../api/ask-api"
import { formatTurnTimestamp } from "../lib/format"

export function HistoryDrawer({
  activeId,
  onSelect,
  onNew,
  onDeleted,
}: {
  activeId: string | null
  onSelect: (id: string) => void
  onNew: () => void
  onDeleted: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const conversations = useConversations(open)
  const remove = useDeleteConversation()

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener("click", onClick)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("click", onClick)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-label="Conversation history"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
      >
        <HistoryIcon className="size-5" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Conversation history"
          className="absolute right-0 top-full z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-md border bg-card py-1.5 shadow-sm"
        >
          <button
            type="button"
            onClick={() => {
              close()
              onNew()
            }}
            className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs font-medium text-primary hover:bg-muted"
          >
            <PlusIcon className="size-4" aria-hidden="true" />
            New thread
          </button>
          <ul className="max-h-80 overflow-y-auto border-t">
            {conversations.isPending && (
              <li className="px-4 py-3 text-[13px] text-muted-foreground">
                Loading…
              </li>
            )}
            {conversations.data?.length === 0 && (
              <li className="px-4 py-3 text-[13px] text-muted-foreground">
                No past threads yet.
              </li>
            )}
            {conversations.data?.map((c) => (
              <li
                key={c.id}
                data-testid="history-item"
                className={`flex items-center gap-1 pr-2 hover:bg-muted ${
                  c.id === activeId ? "bg-muted" : ""
                }`}
              >
                <button
                  type="button"
                  aria-current={c.id === activeId ? "true" : undefined}
                  onClick={() => {
                    close()
                    onSelect(c.id)
                  }}
                  className="flex min-w-0 flex-1 flex-col px-4 py-2 text-left"
                >
                  <span className="truncate text-sm">{c.title}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {formatTurnTimestamp(c.updated_at)}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Delete conversation"
                  onClick={() =>
                    remove.mutate(c.id, { onSuccess: () => onDeleted(c.id) })
                  }
                  className="rounded p-1.5 text-muted-foreground hover:text-destructive"
                >
                  <Trash2Icon className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
