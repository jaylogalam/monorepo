export type DocumentStatus =
  | "queued"
  | "indexing"
  | "waiting_for_quota"
  | "replacing"
  | "ready"
  | "failed"

export type DocumentFileType = "pdf" | "docx" | "txt" | "md"

export type ReplacementError = {
  job_id: string
  reason: string
  failed_at: string
}

export type DocumentItem = {
  id: string
  title: string
  file_type: DocumentFileType
  page_count: number | null
  status: DocumentStatus
  progress: number | null
  error_reason: string | null
  last_replacement_error: ReplacementError | null
  created_at: string
  updated_at: string
}

export type DocumentListResponse = {
  documents: DocumentItem[]
  total: number
  max_documents: number
  active_indexing: boolean
}
