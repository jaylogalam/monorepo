import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { signOutSession } from "@/features/auth/api/auth-actions"
import { ApiError, apiRequest } from "@/lib/api"
import { authClient } from "@/lib/auth"

export type MemberRole = "superadmin" | "admin" | "member"

export type SessionUser = {
  id: string
  email: string
  role: MemberRole
}

export function isAdminRole(role: string): boolean {
  return role === "admin" || role === "superadmin"
}

export function isSuperAdminRole(role: string): boolean {
  return role === "superadmin"
}

export function useAuthSession() {
  return authClient.useSession()
}

export function useMember(userId: string | undefined) {
  return useQuery<SessionUser>({
    queryKey: ["auth", "me", userId ?? null] as const,
    queryFn: () => apiRequest<SessionUser>("/me"),
    enabled: Boolean(userId),
    staleTime: 60_000,
    retry: (failureCount, error) => {
      if (
        error instanceof ApiError &&
        (error.status === 0 || error.status === 401 || error.status === 403)
      ) {
        return false
      }
      return failureCount < 1
    },
  })
}

export function useSignOut() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: signOutSession,
    onSettled: () => {
      queryClient.clear()
    },
  })
}
