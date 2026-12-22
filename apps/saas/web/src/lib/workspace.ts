// shortcut: in-memory UI prototype state without backend API; replace with server queries when API is wired

export type Role = "Owner" | "Admin" | "Member" | "Viewer"

export type PlanId = "free" | "pro" | "team"

export type BillingInterval = "monthly" | "annual"

export type BillingStatus = "active" | "confirming" | "past_due"

export type ProjectStatus = "active" | "archived"

export type Project = {
  id: string
  name: string
  description: string
  status: ProjectStatus
  updated: string
}

export type Member = {
  id: string
  name: string
  email: string
  role: Role
  isSelf?: boolean
}

export type OrgInvite = {
  id: string
  email: string
  role: Exclude<Role, "Owner">
  expires: string
}

export type PendingUserInvite = {
  id: string
  orgName: string
  slug: string
  role: Role
  expires: string
  plan: PlanId
}

export type Organization = {
  id: string
  name: string
  slug: string
  plan: PlanId
  billingInterval: BillingInterval
  billingStatus: BillingStatus
  renewsLabel: string
  currentUserRole: Role
  projects: Project[]
  members: Member[]
  invites: OrgInvite[]
}

export type UserProfile = {
  id: string
  name: string
  email: string
  verified: boolean
}

export type UserSession = {
  id: string
  device: string
  meta: string
  current: boolean
}

export type Route =
  | { screen: "picker" }
  | { screen: "onboarding" }
  | { screen: "account" }
  | { screen: "projects"; slug: string }
  | { screen: "members"; slug: string }
  | { screen: "usage"; slug: string }
  | { screen: "billing"; slug: string }
  | { screen: "upgrade"; slug: string }
  | { screen: "settings"; slug: string }

export type PlanInfo = {
  id: PlanId
  name: string
  description: string
  monthlyPrice: string
  annualPrice: string
  membersLimit: number | null
  projectsLimit: number | null
}

export const PLANS: Record<PlanId, PlanInfo> = {
  free: {
    id: "free",
    name: "Free",
    description: "For solo experiments and validating early ideas.",
    monthlyPrice: "$0",
    annualPrice: "$0",
    membersLimit: 3,
    projectsLimit: 5,
  },
  pro: {
    id: "pro",
    name: "Pro",
    description: "Expanded quotas and hosted billing for growing teams.",
    monthlyPrice: "$19",
    annualPrice: "$190",
    membersLimit: 15,
    projectsLimit: 100,
  },
  team: {
    id: "team",
    name: "Team",
    description: "Uncapped workspaces for scaling multi-team organizations.",
    monthlyPrice: "$49",
    annualPrice: "$490",
    membersLimit: null,
    projectsLimit: null,
  },
}

export const RESERVED_SLUGS = [
  "admin",
  "api",
  "billing",
  "login",
  "signup",
  "settings",
  "onboarding",
  "organizations",
  "account",
]

export const INITIAL_USER: UserProfile = {
  id: "usr_01J9MAYA42",
  name: "Maya Lin",
  email: "maya@acme.dev",
  verified: true,
}

export const INITIAL_SESSIONS: UserSession[] = [
  {
    id: "sess_chrome",
    device: "Chrome on macOS",
    meta: "San Francisco · Current",
    current: true,
  },
  {
    id: "sess_safari",
    device: "Safari on iOS",
    meta: "San Francisco · 2d ago",
    current: false,
  },
]

export const INITIAL_ORGS: Organization[] = [
  {
    id: "org_01J9ACME84",
    name: "Acme",
    slug: "acme",
    plan: "pro",
    billingInterval: "monthly",
    billingStatus: "active",
    renewsLabel: "Renews Jan 20, 2027",
    currentUserRole: "Owner",
    projects: [
      {
        id: "p1",
        name: "Tenant Auth Gateway",
        description:
          "Better Auth session middleware and email verification hooks.",
        status: "active",
        updated: "2h ago",
      },
      {
        id: "p2",
        name: "Billing Sync Worker",
        description:
          "Idempotent Stripe webhook consumer with cold-start retry.",
        status: "active",
        updated: "6h ago",
      },
      {
        id: "p3",
        name: "Customer Portal",
        description:
          "Self-serve workspace switcher and organization slug router.",
        status: "active",
        updated: "Yesterday",
      },
      {
        id: "p4",
        name: "Invite Token Service",
        description:
          "Single-use 7-day invitation links bound to invited email.",
        status: "active",
        updated: "Dec 18",
      },
      {
        id: "p5",
        name: "Legacy CSV Exporter",
        description: "Replaced by streaming export endpoint in v2.",
        status: "archived",
        updated: "Dec 10",
      },
      {
        id: "p6",
        name: "Sandbox Seed Script",
        description: "Initial demo data loader for local Postgres setup.",
        status: "archived",
        updated: "Nov 29",
      },
    ],
    members: [
      {
        id: "m1",
        name: "Maya Lin",
        email: "maya@acme.dev",
        role: "Owner",
        isSelf: true,
      },
      {
        id: "m2",
        name: "Devon Brooks",
        email: "devon@acme.dev",
        role: "Admin",
      },
      {
        id: "m3",
        name: "Priya Nair",
        email: "priya@acme.dev",
        role: "Member",
      },
      {
        id: "m4",
        name: "Jonas Lindqvist",
        email: "jonas@acme.dev",
        role: "Member",
      },
      {
        id: "m5",
        name: "Elena Rostova",
        email: "elena@acme.dev",
        role: "Member",
      },
      {
        id: "m6",
        name: "Samir Patel",
        email: "samir@acme.dev",
        role: "Viewer",
      },
    ],
    invites: [
      {
        id: "i1",
        email: "claire@acme.dev",
        role: "Member",
        expires: "5d left",
      },
      {
        id: "i2",
        email: "omar@partner.io",
        role: "Viewer",
        expires: "6d left",
      },
    ],
  },
  {
    id: "org_01J9NRTH22",
    name: "Northstar Labs",
    slug: "northstar",
    plan: "free",
    billingInterval: "monthly",
    billingStatus: "active",
    renewsLabel: "Upgrade for 100 projects",
    currentUserRole: "Member",
    projects: [
      {
        id: "n1",
        name: "API Rate Limiter",
        description: "Per-tenant token bucket in Redis.",
        status: "active",
        updated: "1d ago",
      },
      {
        id: "n2",
        name: "Docs Microsite",
        description: "Static API reference deployed on Vercel.",
        status: "active",
        updated: "Dec 15",
      },
      {
        id: "n3",
        name: "Webhook Playground",
        description: "Local Stripe CLI tunnel helper.",
        status: "archived",
        updated: "Dec 04",
      },
    ],
    members: [
      {
        id: "nm1",
        name: "Alex Rivera",
        email: "alex@northstar.dev",
        role: "Owner",
      },
      {
        id: "nm2",
        name: "Maya Lin",
        email: "maya@acme.dev",
        role: "Member",
        isSelf: true,
      },
    ],
    invites: [],
  },
]

export const INITIAL_PENDING_USER_INVITES: PendingUserInvite[] = [
  {
    id: "ui1",
    orgName: "Veloce Cloud",
    slug: "veloce",
    role: "Member",
    expires: "Expires in 5 days",
    plan: "free",
  },
]

export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
}

export function validateSlug(
  slug: string,
  takenSlugs: string[]
): string | null {
  if (!/^[a-z0-9-]{3,48}$/.test(slug)) {
    return "Slug must be 3 to 48 lowercase letters, digits, or hyphens."
  }
  if (RESERVED_SLUGS.includes(slug) || takenSlugs.includes(slug)) {
    return "This slug is already taken by another organization."
  }
  return null
}

export function parseRoute(
  pathname: string,
  fallbackSlug: string | null
): Route {
  const parts = pathname.split("/").filter(Boolean)
  if (parts.length === 0) {
    return fallbackSlug
      ? { screen: "projects", slug: fallbackSlug }
      : { screen: "onboarding" }
  }

  const [first, second, third] = parts
  if (first === "organizations" && parts.length === 1) {
    return { screen: "picker" }
  }
  if (first === "onboarding" && parts.length === 1) {
    return { screen: "onboarding" }
  }
  if (first === "account" && parts.length === 1) {
    return { screen: "account" }
  }

  if (parts.length === 1 || (parts.length === 2 && second === "projects")) {
    return { screen: "projects", slug: first }
  }
  if (parts.length === 2 && second === "members") {
    return { screen: "members", slug: first }
  }
  if (parts.length === 2 && second === "usage") {
    return { screen: "usage", slug: first }
  }
  if (parts.length === 2 && second === "billing") {
    return { screen: "billing", slug: first }
  }
  if (parts.length === 3 && second === "billing" && third === "upgrade") {
    return { screen: "upgrade", slug: first }
  }
  if (parts.length === 2 && second === "settings") {
    return { screen: "settings", slug: first }
  }

  return fallbackSlug
    ? { screen: "projects", slug: fallbackSlug }
    : { screen: "onboarding" }
}

export function getRolePermissions(role: Role) {
  return {
    canWriteProjects: role === "Owner" || role === "Admin" || role === "Member",
    canInvite: role === "Owner" || role === "Admin",
    canSeeInvites: role === "Owner" || role === "Admin",
    canEditSettings: role === "Owner" || role === "Admin",
    canSeeSettings: role === "Owner" || role === "Admin",
    canManageBilling: role === "Owner",
    canSeeBilling: role === "Owner",
  }
}

export function canEditMember(
  actorRole: Role,
  target: Member,
  ownerCount: number
): boolean {
  if (actorRole === "Owner") {
    const isSole = target.role === "Owner" && ownerCount <= 1
    return !isSole
  }
  if (actorRole === "Admin") {
    return target.role === "Member" || target.role === "Viewer"
  }
  return false
}

export function isSoleOwner(members: Member[]): boolean {
  const self = members.find((m) => m.isSelf)
  if (!self || self.role !== "Owner") {
    return false
  }
  const ownerCount = members.filter((m) => m.role === "Owner").length
  return ownerCount <= 1
}

export function getQuotaStatus(org: Organization) {
  const plan = PLANS[org.plan]
  const activeProjects = org.projects.filter(
    (p) => p.status === "active"
  ).length
  const archivedProjects = org.projects.filter(
    (p) => p.status === "archived"
  ).length
  const projectsUsed = org.projects.length
  const activeMembers = org.members.length
  const pendingInvites = org.invites.length
  const membersUsed = activeMembers + pendingInvites

  const projectsOver =
    plan.projectsLimit !== null && projectsUsed > plan.projectsLimit
  const membersOver =
    plan.membersLimit !== null && membersUsed > plan.membersLimit

  return {
    projectsUsed,
    projectsLimit: plan.projectsLimit,
    membersUsed,
    membersLimit: plan.membersLimit,
    activeProjects,
    archivedProjects,
    activeMembers,
    pendingInvites,
    projectsOver,
    membersOver,
    isOverLimit: projectsOver || membersOver,
  }
}

export function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
  return initials || "ML"
}

export function formatPlanPrice(
  planId: PlanId,
  interval: BillingInterval
): string {
  const plan = PLANS[planId]
  if (planId === "free") {
    return "$0"
  }
  return interval === "monthly"
    ? `${plan.monthlyPrice}/mo`
    : `${plan.annualPrice}/yr`
}
