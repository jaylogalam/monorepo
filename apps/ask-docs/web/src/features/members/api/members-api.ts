import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { ApiError, apiRequest } from "@/lib/api"

import type {
  AssignableRole,
  MemberItem,
  MemberListResponse,
} from "./types"

export const memberKeys = {
  list: ["members", "list"] as const,
}

export function useMembers() {
  return useQuery({
    queryKey: memberKeys.list,
    queryFn: () => apiRequest<MemberListResponse>("/members"),
  })
}

export function useAddMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: { email: string; role: AssignableRole }) =>
      apiRequest<MemberItem>("/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }),
    onSuccess: (created) => {
      toast.success(`Added ${created.email}`)
      return queryClient.invalidateQueries({ queryKey: memberKeys.list })
    },
    onError: (error) => {
      if (
        error instanceof ApiError &&
        (error.status === 409 || error.status === 422)
      ) {
        return
      }
      toast.error(
        error instanceof ApiError ? error.message : "Couldn't add member"
      )
    },
  })
}

export function useUpdateMemberRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      memberId,
      role,
    }: {
      memberId: string
      role: AssignableRole
    }) =>
      apiRequest<MemberItem>(`/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      }),
    onSuccess: (updated) => {
      toast.success(
        updated.role === "admin"
          ? `${updated.email} is now an admin`
          : `${updated.email} is now a member`
      )
      return queryClient.invalidateQueries({ queryKey: memberKeys.list })
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError ? error.message : "Couldn't update role"
      )
    },
  })
}

export function useRemoveMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ memberId }: { memberId: string; email: string }) =>
      apiRequest<void>(`/members/${memberId}`, { method: "DELETE" }),
    onSuccess: (_data, variables) => {
      toast.success(`Removed ${variables.email}`)
      return queryClient.invalidateQueries({ queryKey: memberKeys.list })
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError ? error.message : "Couldn't remove member"
      )
    },
  })
}
