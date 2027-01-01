export type Role = "Owner" | "Admin" | "Member" | "Viewer"

export type CapabilityLevel = "full" | "limited" | "readonly" | "none"

export type RoleCapability = {
  area:
    "Projects" | "Members & invites" | "Workspace settings" | "Billing & plans"
  level: CapabilityLevel
  detail: string
}

export type RoleDefinition = {
  role: Role
  summary: string
  capabilities: RoleCapability[]
}

export const ROLE_ORDER: Role[] = ["Owner", "Admin", "Member", "Viewer"]

export const ROLE_DEFINITIONS: Record<Role, RoleDefinition> = {
  Owner: {
    role: "Owner",
    summary: "Full workspace control, billing, plans, and all member roles.",
    capabilities: [
      {
        area: "Projects",
        level: "full",
        detail: "Create, edit, archive, and delete",
      },
      {
        area: "Members & invites",
        level: "full",
        detail: "Manage all roles including Owners and Admins",
      },
      {
        area: "Workspace settings",
        level: "full",
        detail: "Edit workspace name and URL slug",
      },
      {
        area: "Billing & plans",
        level: "full",
        detail: "Manage subscriptions, invoices, and upgrades",
      },
    ],
  },
  Admin: {
    role: "Admin",
    summary: "Manage settings, projects, and Member or Viewer access.",
    capabilities: [
      {
        area: "Projects",
        level: "full",
        detail: "Create, edit, archive, and delete",
      },
      {
        area: "Members & invites",
        level: "limited",
        detail: "Invite, update, and remove Members and Viewers",
      },
      {
        area: "Workspace settings",
        level: "full",
        detail: "Edit workspace name and URL slug",
      },
      {
        area: "Billing & plans",
        level: "readonly",
        detail: "View current plan and usage only",
      },
    ],
  },
  Member: {
    role: "Member",
    summary: "Create and update workspace projects without admin access.",
    capabilities: [
      {
        area: "Projects",
        level: "full",
        detail: "Create, edit, archive, and delete",
      },
      {
        area: "Members & invites",
        level: "readonly",
        detail: "View member roster only",
      },
      {
        area: "Workspace settings",
        level: "none",
        detail: "No access",
      },
      {
        area: "Billing & plans",
        level: "readonly",
        detail: "View current plan and usage only",
      },
    ],
  },
  Viewer: {
    role: "Viewer",
    summary: "Read-only access to projects, member roster, and plan summary.",
    capabilities: [
      {
        area: "Projects",
        level: "readonly",
        detail: "Browse active and archived projects only",
      },
      {
        area: "Members & invites",
        level: "readonly",
        detail: "View member roster only",
      },
      {
        area: "Workspace settings",
        level: "none",
        detail: "No access",
      },
      {
        area: "Billing & plans",
        level: "readonly",
        detail: "View current plan and usage only",
      },
    ],
  },
}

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
    return fallbackSlug ? { screen: "picker" } : { screen: "onboarding" }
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

  return fallbackSlug ? { screen: "picker" } : { screen: "onboarding" }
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
  return initials || "?"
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
