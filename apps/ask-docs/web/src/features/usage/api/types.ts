export type ProviderUsage = {
  key: string
  label: string
  used: number
  limit: number
  remaining: number
}

export type UserUsage = {
  member_id: string
  email: string
  used: number
  limit: number
}

export type UsageResponse = {
  date: string
  resets_at: string
  providers: ProviderUsage[]
  daily_member_limit: number
  users: UserUsage[]
}
