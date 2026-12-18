import { useQuery } from "@tanstack/react-query"

import { apiRequest } from "@/lib/api"

import type { UsageResponse } from "./types"

export const usageKeys = {
  today: ["usage", "today"] as const,
}

export function useUsage() {
  return useQuery({
    queryKey: usageKeys.today,
    queryFn: () => apiRequest<UsageResponse>("/usage"),
  })
}
