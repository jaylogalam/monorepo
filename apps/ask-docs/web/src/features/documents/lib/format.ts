import type { DocumentStatus } from "../api/types"

export function formatUploadDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
}

export function statusLabel(status: DocumentStatus): string {
  switch (status) {
    case "ready":
      return "Ready"
    case "replacing":
      return "Replacing…"
    case "indexing":
      return "Indexing"
    case "queued":
      return "Queued"
    case "waiting_for_quota":
      return "Waiting for quota"
    case "failed":
      return "Failed"
  }
}
