export type BillingPreviewState =
  "active" | "confirming" | "past_due" | "over_limit"

export const PROTOTYPE_CONFIG = {
  enabled: import.meta.env.VITE_PROTOTYPE_MODE !== "false",
  showControls: import.meta.env.VITE_PROTOTYPE_MODE !== "false",
  defaultSlug: "acme",
  freeOrgCapPreviewCount: 2,
  onboardingDefaults: {
    name: "Acme Studio",
    slug: "acme-studio",
  },
  labels: {
    freePlan: "Free plan",
    freePlanWithQuota: "Free plan · 5 projects",
    paidPlanRenewal: "Renews Jan 20, 2027",
    downgraded: "Downgraded",
    inviteExpires: "7d left",
    justNow: "Just now",
  },
  messages: {
    signedOutBanner:
      "Signed out in prototype mode. No backend session exists yet.",
    billingPortalUpdatePayment:
      "Hosted Stripe Customer Portal session opened (prototype).",
    billingPortalManage: (orgName: string) =>
      `Opened Stripe billing portal for ${orgName} (prototype).`,
    downgradeScheduled:
      "Opened Stripe billing portal and scheduled downgrade to Free (prototype).",
    checkoutSimulated: (planName: string, price: string) =>
      `Simulated hosted Stripe checkout for ${planName} (${price}). Plan updated.`,
    passwordUpdated:
      "Password updated. Other active sessions remain signed in.",
  },
}
