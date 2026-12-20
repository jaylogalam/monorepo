import { useEffect, useRef, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ChevronDownIcon,
  FileCheck2Icon,
  FileTextIcon,
  FileUpIcon,
  FileXIcon,
  XIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { ApiError } from "@/lib/api"

import { documentKeys, uploadDocumentWithProgress } from "../api/documents-api"
import type { DocumentItem } from "../api/types"

const ACCEPTED_EXTENSIONS = new Set([".pdf", ".docx", ".txt", ".md"])
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024

type QueueItem = {
  id: string
  fileName: string
  status: "queued" | "uploading" | "done" | "error" | "library_full"
  progress: number
  error?: string
}

function fileExtension(name: string): string {
  const dot = name.lastIndexOf(".")
  return dot === -1 ? "" : name.slice(dot).toLowerCase()
}

function buildQueueSummary(items: QueueItem[]): string {
  const uploading = items.filter(
    (i) => i.status === "uploading" || i.status === "queued"
  ).length
  const uploaded = items.filter((i) => i.status === "done").length
  const failed = items.filter(
    (i) => i.status === "error" || i.status === "library_full"
  ).length
  const parts: string[] = []
  if (uploading > 0) parts.push(`${uploading} uploading`)
  else if (uploaded > 0) parts.push(`${uploaded} uploaded`)
  if (failed > 0) parts.push(`${failed} failed`)
  if (parts.length === 0) return "0 files"
  return parts.join(" · ")
}

export function UploadDialog({
  open,
  replaceTarget,
  currentTotal,
  maxDocuments,
  onClose,
}: {
  open: boolean
  replaceTarget: DocumentItem | null
  currentTotal: number
  maxDocuments: number
  onClose: () => void
}) {
  if (!open) return null
  return (
    <UploadDialogContent
      replaceTarget={replaceTarget}
      currentTotal={currentTotal}
      maxDocuments={maxDocuments}
      onClose={onClose}
    />
  )
}

function UploadDialogContent({
  replaceTarget,
  currentTotal,
  maxDocuments,
  onClose,
}: {
  replaceTarget: DocumentItem | null
  currentTotal: number
  maxDocuments: number
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<QueueItem[]>([])
  const [collapsed, setCollapsed] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isUploading) {
        onClose()
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [isUploading, onClose])

  const patchItem = (id: string, change: Partial<QueueItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...change } : item))
    )
  }

  const handleFiles = async (fileList: FileList | File[]) => {
    const picked = Array.from(fileList)
    if (picked.length === 0 || isUploading) return

    const files = replaceTarget ? picked.slice(0, 1) : picked
    const initialItems: QueueItem[] = []
    const validToUpload: Array<{ id: string; file: File }> = []
    let remainingSlots = replaceTarget
      ? Infinity
      : Math.max(0, maxDocuments - currentTotal)

    for (const file of files) {
      const id = crypto.randomUUID()
      const ext = fileExtension(file.name)
      if (!ACCEPTED_EXTENSIONS.has(ext)) {
        initialItems.push({
          id,
          fileName: file.name,
          status: "error",
          progress: 0,
          error: "Unsupported type · Use PDF, DOCX, TXT, or MD",
        })
        continue
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        initialItems.push({
          id,
          fileName: file.name,
          status: "error",
          progress: 0,
          error: "File is larger than 20 MB",
        })
        continue
      }
      if (file.size === 0) {
        initialItems.push({
          id,
          fileName: file.name,
          status: "error",
          progress: 0,
          error: "File is empty",
        })
        continue
      }
      if (remainingSlots <= 0) {
        initialItems.push({
          id,
          fileName: file.name,
          status: "library_full",
          progress: 0,
          error: `The library is full (${maxDocuments.toLocaleString()} documents)`,
        })
        continue
      }
      remainingSlots -= 1
      initialItems.push({
        id,
        fileName: file.name,
        status: "queued",
        progress: 0,
      })
      validToUpload.push({ id, file })
    }

    setItems(initialItems)
    setCollapsed(false)
    if (fileInputRef.current) fileInputRef.current.value = ""

    if (validToUpload.length === 0) return

    setIsUploading(true)
    let replaceSucceeded = false
    for (const { id, file } of validToUpload) {
      patchItem(id, { status: "uploading", progress: 0 })
      try {
        await uploadDocumentWithProgress(
          file,
          (pct) => patchItem(id, { progress: pct }),
          replaceTarget?.id
        )
        patchItem(id, { status: "done", progress: 100 })
        if (replaceTarget) replaceSucceeded = true
        void queryClient.invalidateQueries({ queryKey: documentKeys.list })
      } catch (err) {
        const message = err instanceof ApiError ? err.message : "Upload failed"
        const isFull =
          err instanceof ApiError &&
          err.status === 409 &&
          message.startsWith("The library is full")
        patchItem(id, {
          status: isFull ? "library_full" : "error",
          progress: 0,
          error: message,
        })
      }
    }
    setIsUploading(false)
    if (replaceSucceeded) {
      onClose()
    }
  }

  const showDropzone = items.length === 0
  const showQueue = items.length > 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4 backdrop-blur-[1px] sm:p-8"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isUploading) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-title"
        className="flex w-full max-w-xl flex-col gap-5 rounded-xl border border-border bg-card p-6 shadow-xl"
      >
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="upload-title"
              className="font-heading text-[22px] leading-[30px] font-semibold text-foreground"
            >
              {replaceTarget
                ? `Replace "${replaceTarget.title}"`
                : "Upload documents"}
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {replaceTarget
                ? "Accepted types: PDF, DOCX, TXT, Markdown (max 20 MB)"
                : "Accepted types: PDF, DOCX, TXT, Markdown (max 20 MB per file)"}
            </p>
          </div>
          <button
            type="button"
            disabled={isUploading}
            aria-label="Close dialog"
            onClick={onClose}
            className="rounded p-1.5 text-muted-foreground hover:bg-surface-low disabled:pointer-events-none disabled:opacity-40"
          >
            <XIcon className="size-5 shrink-0" aria-hidden="true" />
          </button>
        </header>

        {showDropzone && (
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              if (e.dataTransfer.files.length > 0) {
                void handleFiles(e.dataTransfer.files)
              }
            }}
            className={`flex flex-col items-center gap-2 rounded-lg border border-dashed border-primary p-6 text-center transition-colors ${
              dragging ? "bg-muted" : "bg-primary-tint"
            }`}
          >
            <FileUpIcon
              className="size-7 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-foreground">
              {replaceTarget
                ? "Choose a replacement file or drag it here"
                : "Choose files to upload or drag them here"}
            </p>
            <p className="text-[13px] text-muted-foreground">
              PDF, DOCX, TXT, MD · Max 20 MB
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple={!replaceTarget}
              accept=".pdf,.docx,.txt,.md"
              className="sr-only"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  void handleFiles(e.target.files)
                }
              }}
            />
            <Button
              type="button"
              className="mt-2 rounded px-4 py-2 text-xs font-medium"
              onClick={() => fileInputRef.current?.click()}
            >
              {replaceTarget ? "Select file" : "Select files"}
            </Button>
          </div>
        )}

        {showQueue && (
          <>
            <section
              aria-label="Upload status"
              className="overflow-hidden rounded-lg border border-border bg-card"
            >
              <div className="flex items-center justify-between gap-3 border-b border-border bg-surface-low px-4 py-2.5">
                <span className="text-sm font-semibold text-foreground">
                  {buildQueueSummary(items)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-expanded={!collapsed}
                    aria-controls="upload-queue-list"
                    aria-label={
                      collapsed
                        ? "Expand upload queue"
                        : "Collapse upload queue"
                    }
                    onClick={() => setCollapsed((v) => !v)}
                    className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <ChevronDownIcon
                      className={`size-4 transition-transform ${
                        collapsed ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {!isUploading && (
                    <button
                      type="button"
                      aria-label="Clear upload queue"
                      onClick={() => setItems([])}
                      className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <XIcon className="size-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {!collapsed && (
                <div
                  id="upload-queue-list"
                  className="max-h-72 divide-y divide-border/60 overflow-y-auto"
                >
                  {items.map((item) => {
                    if (
                      item.status === "uploading" ||
                      item.status === "queued"
                    ) {
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col gap-1.5 px-4 py-3"
                        >
                          <div className="flex items-center justify-between gap-2.5">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <FileTextIcon
                                className="size-4 shrink-0 text-primary"
                                aria-hidden="true"
                              />
                              <span className="truncate text-[13px] text-foreground">
                                {item.fileName}
                              </span>
                            </div>
                            <span className="shrink-0 font-mono text-xs text-primary tabular-nums">
                              {item.progress}%
                            </span>
                          </div>
                          <div className="pl-6">
                            <div className="h-1 w-full overflow-hidden rounded-full bg-surface-high">
                              <div
                                className="h-full rounded-full bg-primary transition-[width] duration-150"
                                style={{ width: `${item.progress}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      )
                    }

                    if (item.status === "done") {
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2.5 px-4 py-3"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <FileCheck2Icon
                              className="size-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <span className="truncate text-[13px] text-foreground">
                              {item.fileName}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono text-xs text-primary">
                            Uploaded
                          </span>
                        </div>
                      )
                    }

                    if (item.status === "library_full") {
                      return (
                        <div
                          key={item.id}
                          role="alert"
                          className="flex items-start justify-between gap-2.5 bg-warning-container/40 px-4 py-2.5"
                        >
                          <div className="flex min-w-0 items-start gap-2.5">
                            <AlertTriangleIcon
                              className="mt-0.5 size-4 shrink-0 text-warning"
                              aria-hidden="true"
                            />
                            <p className="text-[13px] text-foreground">
                              {item.error}
                            </p>
                          </div>
                        </div>
                      )
                    }

                    return (
                      <div
                        key={item.id}
                        role="alert"
                        className="flex items-start justify-between gap-2.5 px-4 py-2.5"
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <FileXIcon
                            className="mt-0.5 size-4 shrink-0 text-destructive"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] text-foreground">
                              {item.fileName}
                            </p>
                            <p className="text-[13px] text-destructive">
                              {item.error}
                            </p>
                          </div>
                        </div>
                        <AlertCircleIcon
                          className="mt-0.5 size-4 shrink-0 text-destructive"
                          aria-hidden="true"
                        />
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            <footer className="flex items-center justify-end gap-3 border-t border-border pt-2">
              <Button
                type="button"
                disabled={isUploading}
                onClick={onClose}
                className="rounded px-4 py-2 text-sm font-medium"
              >
                Done
              </Button>
            </footer>
          </>
        )}
      </div>
    </div>
  )
}
