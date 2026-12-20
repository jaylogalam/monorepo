import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { ApiError, apiRequest } from "@/lib/api"

import type { AskQuota, ConversationDetail, ConversationSummary } from "./types"

export const askKeys = {
  quota: ["ask", "quota"] as const,
  conversations: ["ask", "conversations"] as const,
  conversation: (id: string) => ["ask", "conversation", id] as const,
}

export function useAskQuota() {
  return useQuery({
    queryKey: askKeys.quota,
    queryFn: () => apiRequest<AskQuota>("/ask/quota"),
  })
}

export function useConversations(enabled: boolean) {
  return useQuery({
    queryKey: askKeys.conversations,
    queryFn: () => apiRequest<ConversationSummary[]>("/conversations"),
    enabled,
  })
}

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: askKeys.conversation(id ?? ""),
    queryFn: () => apiRequest<ConversationDetail>(`/conversations/${id}`),
    enabled: Boolean(id),
    staleTime: Infinity,
  })
}

export function useDeleteConversation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<void>(`/conversations/${id}`, { method: "DELETE" }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: askKeys.conversations }),
  })
}

export function documentUrl(
  url: string,
  fileType: string,
  page: number | null
) {
  return fileType === "pdf" && page ? `${url}#page=${page}` : url
}

export async function openDocumentFile(
  documentId: string,
  page: number | null
): Promise<void> {
  try {
    const file = await apiRequest<{ url: string; file_type: string }>(
      `/documents/${documentId}/file`
    )
    window.open(
      documentUrl(file.url, file.file_type, page),
      "_blank",
      "noopener,noreferrer"
    )
  } catch (error) {
    toast.error(
      error instanceof ApiError ? error.message : "Couldn't open the document"
    )
  }
}
