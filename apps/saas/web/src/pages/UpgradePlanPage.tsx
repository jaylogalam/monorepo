import { CheckCircle2, RefreshCw } from "lucide-react"
import * as React from "react"

import { StandaloneHeader } from "@/components/standalone-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import {
  PLANS,
  type BillingInterval,
  type Organization,
  type PlanId,
  type UserProfile,
} from "@/lib/workspace"

type UpgradePlanPageProps = {
  org: Organization
  user: UserProfile
  onNavigate: (path: string) => void
  onSignOut: () => void
  onSelectPlan: (plan: PlanId, interval: BillingInterval) => void
}

const PLAN_FEATURES: Record<PlanId, { heading: string; bullets: string[] }> = {
  free: {
    heading: "Included in Free:",
    bullets: [
      "3 member seats & pending invites",
      "5 active or archived projects",
      "Role-based access control",
      "Custom organization URL slug",
    ],
  },
  pro: {
    heading: "Everything in Free, plus:",
    bullets: [
      "15 member seats & pending invites",
      "100 projects per organization",
      "Self-serve Stripe billing portal",
      "Automatic webhook plan sync",
    ],
  },
  team: {
    heading: "Everything in Pro, plus:",
    bullets: [
      "Unlimited member seats & invites",
      "Unlimited projects per organization",
      "Multi-owner governance controls",
      "Priority renewal & dunning alerts",
    ],
  },
}

const PLAN_ORDER: PlanId[] = ["free", "pro", "team"]

export function UpgradePlanPage({
  org,
  user,
  onNavigate,
  onSignOut,
  onSelectPlan,
}: UpgradePlanPageProps) {
  const [interval, setInterval] = React.useState<BillingInterval>(
    org.billingInterval
  )
  const [banner, setBanner] = React.useState<string | null>(null)

  function handleAction(planId: PlanId) {
    onSelectPlan(planId, interval)
    if (planId === "free") {
      setBanner(
        "Opened Stripe billing portal and scheduled downgrade to Free (prototype)."
      )
      return
    }
    const price =
      interval === "monthly"
        ? `${PLANS[planId].monthlyPrice}/month`
        : `${PLANS[planId].annualPrice}/year`
    setBanner(
      `Simulated hosted Stripe checkout for ${PLANS[planId].name} (${price}). Plan updated.`
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <StandaloneHeader
        user={user}
        onNavigate={onNavigate}
        onSignOut={onSignOut}
        backTo={`/${org.slug}/billing`}
        backLabel="Back to billing"
        showAccount={false}
      />

      <main className="flex-1">
        <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8 md:px-8">
          {/* Header & Interval Toggle */}
          <section className="flex flex-col items-center gap-4 text-center">
            <div className="flex max-w-2xl flex-col gap-1.5">
              <h1 className="text-2xl font-semibold tracking-tight text-balance text-foreground">
                Change subscription plan for {org.name}
              </h1>
              <p className="text-sm text-pretty text-muted-foreground">
                Upgrades redirect to hosted Stripe checkout and sync
                automatically via webhook.
              </p>
            </div>

            <Tabs
              value={interval}
              onValueChange={(value) =>
                setInterval(String(value) as BillingInterval)
              }
            >
              <TabsList aria-label="Billing interval">
                <TabsTrigger value="monthly">Monthly</TabsTrigger>
                <TabsTrigger value="annual">
                  <span>Annual</span>
                  <span className="font-mono text-xs text-primary">-17%</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </section>

          {/* Checkout Banner */}
          {banner ? (
            <div
              role="status"
              className="flex flex-col justify-between gap-3 rounded-md border border-primary/25 bg-primary/8 px-4 py-3 text-sm text-foreground sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-2.5">
                <RefreshCw
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{banner}</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setBanner(null)}
                className="shrink-0 rounded-md bg-background"
              >
                Dismiss
              </Button>
            </div>
          ) : null}

          {/* 3-Column Comparison Grid */}
          <section
            aria-label="Subscription plans"
            className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-3"
          >
            {PLAN_ORDER.map((planId) => {
              const plan = PLANS[planId]
              const isCurrent = org.plan === planId
              const isRecommended = planId === "team" && !isCurrent
              const price =
                interval === "monthly" ? plan.monthlyPrice : plan.annualPrice
              const features = PLAN_FEATURES[planId]

              return (
                <article
                  key={plan.id}
                  className={cn(
                    "flex h-full flex-col justify-between gap-6 border-t-2 pt-6",
                    planId === "team" ? "border-primary" : "border-border"
                  )}
                >
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-semibold text-foreground">
                          {plan.name}
                        </h2>
                        <p className="mt-1 text-xs text-pretty text-muted-foreground">
                          {plan.description}
                        </p>
                      </div>
                      {isCurrent ? (
                        <Badge variant="success" dot>
                          Current plan
                        </Badge>
                      ) : isRecommended ? (
                        <Badge variant="info">Recommended</Badge>
                      ) : null}
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                        {price}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {interval === "monthly" ? "/ month" : "/ year"}
                      </span>
                    </div>

                    {isCurrent ? (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled
                        className="w-full rounded-md"
                      >
                        Current plan
                      </Button>
                    ) : planId === "free" ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleAction("free")}
                        className="w-full rounded-md"
                      >
                        Downgrade in portal
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        onClick={() => handleAction(planId)}
                        className="w-full rounded-md"
                      >
                        Upgrade to {plan.name}
                      </Button>
                    )}

                    <p className="text-xs text-pretty text-muted-foreground">
                      {planId === "free"
                        ? "Up to 3 members and 5 projects. Downgraded workspaces keep existing records intact."
                        : planId === "pro"
                          ? `Up to 15 members and 100 projects on ${org.name}.`
                          : "Prorated immediately for your current billing cycle via hosted Stripe checkout."}
                    </p>

                    <div className="flex flex-col gap-2.5 border-t border-border pt-3">
                      <div className="text-xs font-medium text-foreground">
                        {features.heading}
                      </div>
                      <ul className="flex flex-col gap-2 text-xs text-muted-foreground">
                        {features.bullets.map((bullet) => (
                          <li key={bullet} className="flex items-start gap-2">
                            <CheckCircle2
                              className="mt-0.5 size-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </article>
              )
            })}
          </section>
        </div>
      </main>
    </div>
  )
}
