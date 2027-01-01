import type {
  Organization,
  OrgInvite,
  PendingUserInvite,
  Project,
  Role,
  UserProfile,
  UserSession,
} from "@/lib/workspace"
import { PROTOTYPE_CONFIG } from "@/prototype/config"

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

export function createMockOrganization(
  name: string,
  slug: string,
  user: UserProfile
): Organization {
  const now = Date.now()
  return {
    id: `org_${now}`,
    name,
    slug,
    plan: "free",
    billingInterval: "monthly",
    billingStatus: "active",
    renewsLabel: PROTOTYPE_CONFIG.labels.freePlanWithQuota,
    currentUserRole: "Owner",
    projects: [],
    members: [
      {
        id: `m_${now}`,
        name: user.name,
        email: user.email,
        role: "Owner",
        isSelf: true,
      },
    ],
    invites: [],
  }
}

export function createMockJoinedOrganization(
  invite: PendingUserInvite,
  user: UserProfile
): Organization {
  const now = Date.now()
  return {
    id: `org_${now}`,
    name: invite.orgName,
    slug: invite.slug,
    plan: invite.plan,
    billingInterval: "monthly",
    billingStatus: "active",
    renewsLabel: PROTOTYPE_CONFIG.labels.freePlanWithQuota,
    currentUserRole: invite.role,
    projects: [
      {
        id: `p_${now}`,
        name: "Edge Gateway",
        description: "Invited workspace starter project.",
        status: "active",
        updated: PROTOTYPE_CONFIG.labels.justNow,
      },
    ],
    members: [
      {
        id: `m_owner_${now}`,
        name: "Jordan Lee",
        email: `jordan@${invite.slug}.dev`,
        role: "Owner",
      },
      {
        id: `m_self_${now}`,
        name: user.name,
        email: user.email,
        role: invite.role,
        isSelf: true,
      },
    ],
    invites: [],
  }
}

export function createMockProject(name: string, description: string): Project {
  return {
    id: `p_${Date.now()}`,
    name,
    description,
    status: "active",
    updated: PROTOTYPE_CONFIG.labels.justNow,
  }
}

export function createMockInvite(
  email: string,
  role: Exclude<Role, "Owner">
): OrgInvite {
  return {
    id: `i_${Date.now()}`,
    email,
    role,
    expires: PROTOTYPE_CONFIG.labels.inviteExpires,
  }
}
