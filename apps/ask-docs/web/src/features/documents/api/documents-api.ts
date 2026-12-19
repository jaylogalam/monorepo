import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { ApiError, apiRequest, apiUpload } from "@/lib/api"

import type { DocumentItem, DocumentListResponse } from "./types"

export const documentKeys = {
  list: ["documents", "list"] as const,
}

export function useDocuments() {
  return useQuery({
    queryKey: documentKeys.list,
    queryFn: () => apiRequest<DocumentListResponse>("/documents"),
    refetchInterval: (query) =>
      query.state.data?.active_indexing ? 3_000 : false,
  })
}

export function uploadDocumentWithProgress(
  file: File,
  onProgress: (pct: number) => void,
  replaceDocumentId?: string
): Promise<DocumentItem> {
  const formData = new FormData()
  formData.append("file", file)
  const path = replaceDocumentId
    ? `/documents/${replaceDocumentId}/replace`
    : "/documents"
  return apiUpload<DocumentItem>(path, formData, onProgress)
}

export function useRetryDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (documentId: string) =>
      apiRequest<DocumentItem>(`/documents/${documentId}/retry`, {
        method: "POST",
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: documentKeys.list }),
    onError: (error) => {
      toast.error(
        error instanceof ApiError ? error.message : "Couldn't retry indexing"
      )
    },
  })
}

export function useDeleteDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (documentId: string) =>
      apiRequest<void>(`/documents/${documentId}`, { method: "DELETE" }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: documentKeys.list }),
    onError: (error) => {
      toast.error(
        error instanceof ApiError ? error.message : "Couldn't delete document"
      )
    },
  })
}
