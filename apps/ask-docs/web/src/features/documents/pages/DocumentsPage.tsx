import { useEffect, useMemo, useRef, useState } from "react"
import { FileUpIcon, InfoIcon, SearchIcon } from "lucide-react"
import { toast } from "sonner"

import { AppShell } from "@/components/AppShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { isAdminRole, type SessionUser } from "@/features/auth"

import {
  useDeleteDocument,
  useDocuments,
  useRetryDocument,
} from "../api/documents-api"
import type { DocumentItem } from "../api/types"
import { DeleteDocumentDialog } from "../components/DeleteDocumentDialog"
import { DocumentsTable } from "../components/DocumentsTable"
import { UploadDialog } from "../components/UploadDialog"
import { statusLabel } from "../lib/format"

const INDEXING_TOAST_ID = "documents-indexing-notice"
const INDEXING_NOTICE =
  "Indexing pauses when no one has this page open; keep it open until all documents are ready."

export function DocumentsPage({ user }: { user: SessionUser }) {
  const isAdmin = isAdminRole(user.role)
  const docsQuery = useDocuments()
  const retryMutation = useRetryDocument()
  const deleteMutation = useDeleteDocument()

  const [query, setQuery] = useState("")
  const [uploadOpen, setUploadOpen] = useState(false)
  const [replaceTarget, setReplaceTarget] = useState<DocumentItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null)

  const dismissedForBatch = useRef(false)
  const wasActiveIndexing = useRef(false)
  const activeReplacingIds = useRef<Set<string>>(new Set())
  const seenReplacementErrors = useRef<Set<string>>(new Set())

  useEffect(() => {
    document.title = "Documents — AskDocs"
  }, [])

  const data = docsQuery.data
  const activeIndexing = Boolean(data?.active_indexing)

  // FR-17: show indexing keep-open notice to admins while indexing runs.
  useEffect(() => {
    if (!isAdmin) return
    if (!activeIndexing) {
      if (wasActiveIndexing.current) {
        toast.dismiss(INDEXING_TOAST_ID)
      }
      wasActiveIndexing.current = false
      dismissedForBatch.current = false
      return
    }
    wasActiveIndexing.current = true
    if (!dismissedForBatch.current) {
      toast.info(INDEXING_NOTICE, {
        id: INDEXING_TOAST_ID,
        duration: Infinity,
        icon: <InfoIcon className="size-4" aria-hidden="true" />,
        onDismiss: () => {
          dismissedForBatch.current = true
        },
      })
    }
  }, [isAdmin, activeIndexing])

  useEffect(() => {
    return () => {
      toast.dismiss(INDEXING_TOAST_ID)
    }
  }, [])

  // One-time error toast when a replacement job fails while old version stays Ready.
  useEffect(() => {
    if (!data || !isAdmin) return
    const nextReplacing = new Set<string>()
    for (const doc of data.documents) {
      if (doc.status === "replacing") {
        nextReplacing.add(doc.id)
      } else if (
        doc.status === "ready" &&
        doc.last_replacement_error &&
        activeReplacingIds.current.has(doc.id) &&
        !seenReplacementErrors.current.has(doc.last_replacement_error.job_id)
      ) {
        seenReplacementErrors.current.add(doc.last_replacement_error.job_id)
        toast.error(
          `Couldn't replace "${doc.title}": ${doc.last_replacement_error.reason}`
        )
      }
    }
    activeReplacingIds.current = nextReplacing
  }, [data, isAdmin])

  const filteredDocuments = useMemo(() => {
    const items = data?.documents ?? []
    const needle = query.trim().toLowerCase()
    if (!needle) return items
    return items.filter(
      (doc) =>
        doc.title.toLowerCase().includes(needle) ||
        doc.file_type.toLowerCase().includes(needle) ||
        statusLabel(doc.status).toLowerCase().includes(needle)
    )
  }, [data?.documents, query])

  const openUpload = () => {
    setReplaceTarget(null)
    setUploadOpen(true)
  }

  const openReplace = (doc: DocumentItem) => {
    setReplaceTarget(doc)
    setUploadOpen(true)
  }

  const handleConfirmDelete = (doc: DocumentItem) => {
    deleteMutation.mutate(doc.id, {
      onSuccess: () => setDeleteTarget(null),
    })
  }

  const total = data?.total ?? 0
  const maxDocuments = data?.max_documents ?? 1000
  const isEmpty = data !== undefined && total === 0

  return (
    <AppShell user={user}>
      <main className="auth-dots mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-10 md:px-8">
        {docsQuery.isPending ? (
          <div className="flex flex-1 items-center justify-center">
            <Spinner className="size-6 text-primary" />
            <span className="sr-only">Loading documents…</span>
          </div>
        ) : docsQuery.isError ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-[28px] sm:leading-9">
              Documents
            </h1>
            <p className="text-sm text-destructive">
              Couldn&apos;t load documents right now.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void docsQuery.refetch()}
              className="rounded px-4 py-2 text-sm font-medium"
            >
              Try again
            </Button>
          </div>
        ) : isEmpty ? (
          <>
            <div className="flex items-center justify-between gap-4">
              <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-[28px] sm:leading-9">
                Documents
              </h1>
              {isAdmin && (
                <Button
                  type="button"
                  onClick={openUpload}
                  className="rounded px-4 py-2 text-sm font-medium"
                >
                  <FileUpIcon className="size-4 shrink-0" aria-hidden="true" />
                  <span>Upload documents</span>
                </Button>
              )}
            </div>

            {isAdmin ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 border-t border-border py-20 text-center">
                <div className="flex max-w-md flex-col gap-1.5">
                  <h2 className="font-heading text-[22px] leading-[30px] font-semibold text-foreground">
                    No documents yet. Upload your first document.
                  </h2>
                  <p className="text-sm leading-[22px] text-muted-foreground">
                    Add company policies, handbooks, or manuals (PDF, DOCX, TXT,
                    or Markdown, up to 20 MB each) so staff can start asking
                    questions.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={openUpload}
                  className="mt-2 rounded px-5 py-2.5 text-sm font-medium"
                >
                  <FileUpIcon className="size-4 shrink-0" aria-hidden="true" />
                  <span>Upload your first document</span>
                </Button>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 border-t border-border py-20 text-center">
                <h2 className="font-heading text-[22px] leading-[30px] font-semibold text-foreground">
                  No documents yet
                </h2>
                <p className="max-w-md text-sm leading-[22px] text-muted-foreground">
                  The company library doesn&apos;t have any indexed documents
                  yet. An admin can upload policies and handbooks from this
                  page.
                </p>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-[28px] sm:leading-9">
                  Documents
                </h1>
                {isAdmin ? (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Manage the company library, replace outdated policies, and
                    monitor indexing.
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                    {total} company {total === 1 ? "document" : "documents"} in
                    the library
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div
                  className={`relative flex items-center ${
                    isAdmin ? "w-full sm:w-64" : "w-full sm:w-80"
                  }`}
                >
                  <SearchIcon
                    className="pointer-events-none absolute left-3 size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={
                      isAdmin ? "Filter documents…" : "Search documents…"
                    }
                    aria-label={
                      isAdmin ? "Filter documents" : "Search documents"
                    }
                    className="rounded border-border bg-card pr-3.5 pl-10 text-sm"
                  />
                </div>
                {isAdmin && (
                  <Button
                    type="button"
                    onClick={openUpload}
                    className="rounded px-4 py-2 text-sm font-medium"
                  >
                    <FileUpIcon
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Upload documents</span>
                  </Button>
                )}
              </div>
            </div>

            <DocumentsTable
              documents={filteredDocuments}
              isAdmin={isAdmin}
              filterQuery={query}
              onReplace={openReplace}
              onRetry={(doc) => retryMutation.mutate(doc.id)}
              onDelete={setDeleteTarget}
            />
          </>
        )}
      </main>

      {isAdmin && (
        <>
          <UploadDialog
            open={uploadOpen}
            replaceTarget={replaceTarget}
            currentTotal={total}
            maxDocuments={maxDocuments}
            onClose={() => setUploadOpen(false)}
          />
          <DeleteDocumentDialog
            doc={deleteTarget}
            pending={deleteMutation.isPending}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={handleConfirmDelete}
          />
        </>
      )}
    </AppShell>
  )
}
