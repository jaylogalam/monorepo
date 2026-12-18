export function usagePercent(used: number, limit: number): number {
  if (limit <= 0) return used > 0 ? 100 : 0
  return Math.min(100, Math.max(0, Math.round((used / limit) * 100)))
}

export function barTone(
  used: number,
  limit: number
): "primary" | "warning" | "destructive" {
  const pct = usagePercent(used, limit)
  if (pct >= 100) return "destructive"
  if (pct >= 75) return "warning"
  return "primary"
}

export function formatNumber(value: number): string {
  return value.toLocaleString("en-US")
}
