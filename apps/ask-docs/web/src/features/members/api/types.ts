import type { MemberRole } from "@/features/auth"

export type AssignableRole = "admin" | "member"

export type MemberItem = {
  id: string
  email: string
  role: MemberRole
  signed_in: boolean
  created_at: string
}

export type MemberListResponse = {
  members: MemberItem[]
}
