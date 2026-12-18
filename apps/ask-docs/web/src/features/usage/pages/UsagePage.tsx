import { useEffect } from "react"

import { AppShell } from "@/components/AppShell"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { SessionUser } from "@/features/auth"

import { useUsage } from "../api/usage-api"
import { barTone, formatNumber, usagePercent } from "../lib/format"

const BAR_CLASS: Record<"primary" | "warning" | "destructive", string> = {
  primary: "bg-primary",
  warning: "bg-warning",
  destructive: "bg-destructive",
}

export function UsagePage({ user }: { user: SessionUser }) {
  const usageQuery = useUsage()

  useEffect(() => {
    document.title = "Usage — AskDocs"
  }, [])

  const data = usageQuery.data

  return (
    <AppShell user={user}>
      <main className="auth-dots mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-10 md:px-8">
        {usageQuery.isPending ? (
          <div className="flex flex-1 items-center justify-center">
            <Spinner className="size-6 text-primary" />
            <span className="sr-only">Loading usage…</span>
          </div>
        ) : usageQuery.isError || !data ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-[28px] sm:leading-9">
              Today&apos;s quota
            </h1>
            <p className="text-sm text-destructive">
              Couldn&apos;t load usage right now.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void usageQuery.refetch()}
              className="rounded px-4 py-2 text-sm font-medium"
            >
              Try again
            </Button>
          </div>
        ) : (
          <>
            <div>
              <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-[28px] sm:leading-9">
                Today&apos;s quota
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Daily API provider usage and per-member question counts.
              </p>
            </div>

            <section
              aria-label="Provider quotas"
              className="grid grid-cols-1 divide-y divide-border border-y border-border md:grid-cols-3 md:divide-x md:divide-y-0"
            >
              {data.providers.map((provider, index) => {
                const pct = usagePercent(provider.used, provider.limit)
                const tone = barTone(provider.used, provider.limit)
                const padClass =
                  index === 0
                    ? "md:pr-8"
                    : index === data.providers.length - 1
                      ? "md:pl-8"
                      : "md:px-8"

                return (
                  <article
                    key={provider.key}
                    className={`flex flex-col justify-between gap-4 py-6 ${padClass}`}
                  >
                    <div className="flex items-baseline justify-between">
                      <h2 className="text-base font-semibold text-foreground">
                        {provider.label}
                      </h2>
                      <span className="font-mono text-xs text-muted-foreground">
                        {data.resets_at}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1.5 tabular-nums">
                      <span className="font-heading text-2xl font-semibold text-foreground sm:text-[28px] sm:leading-9">
                        {formatNumber(provider.used)}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        / {formatNumber(provider.limit)} requests
                      </span>
                    </div>
                    <div className="flex flex-col gap-2">
                      <div
                        role="progressbar"
                        aria-label={provider.label}
                        aria-valuenow={provider.used}
                        aria-valuemin={0}
                        aria-valuemax={provider.limit}
                        className="h-1.5 w-full overflow-hidden bg-muted"
                      >
                        <div
                          className={`h-full transition-all ${BAR_CLASS[tone]}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {formatNumber(provider.remaining)} remaining
                      </p>
                    </div>
                  </article>
                )
              })}
            </section>

            <section
              aria-label="Requests per user today"
              className="flex flex-col gap-4"
            >
              <h2 className="font-heading text-lg leading-[26px] font-semibold text-foreground">
                Requests per user today
              </h2>
              <div className="w-full overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead className="border-t border-b border-border">
                    <tr>
                      <th
                        scope="col"
                        className="py-3 pr-4 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground"
                      >
                        Email
                      </th>
                      <th
                        scope="col"
                        className="py-3 pl-4 text-right font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground"
                      >
                        Answers used today
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {data.users.length === 0 ? (
                      <tr>
                        <td
                          colSpan={2}
                          className="py-12 text-center text-sm text-muted-foreground"
                        >
                          No answers used today.
                        </td>
                      </tr>
                    ) : (
                      data.users.map((row) => (
                        <tr key={row.member_id}>
                          <td className="py-3.5 pr-4 text-sm font-semibold text-foreground">
                            {row.email}
                          </td>
                          <td className="py-3.5 pl-4 text-right font-mono text-xs text-foreground tabular-nums">
                            {row.used} / {row.limit}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </AppShell>
  )
}
