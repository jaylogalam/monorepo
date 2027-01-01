import * as React from "react"

import {
  PLANS,
  type BillingInterval,
  type Organization,
  type PendingUserInvite,
  type PlanId,
  type Role,
  type Route,
  type UserProfile,
  type UserSession,
} from "@/lib/workspace"
import { PROTOTYPE_CONFIG, type BillingPreviewState } from "@/prototype/config"
import {
  createMockInvite,
  createMockJoinedOrganization,
  createMockOrganization,
  createMockProject,
  INITIAL_ORGS,
  INITIAL_PENDING_USER_INVITES,
  INITIAL_SESSIONS,
  INITIAL_USER,
} from "@/prototype/seed"

export function usePrototypeWorkspace(
  navigate: (to: string, options?: { replace?: boolean }) => void
) {
  const [orgs, setOrgs] = React.useState<Organization[]>(INITIAL_ORGS)
  const [pendingInvites, setPendingInvites] = React.useState<
    PendingUserInvite[]
  >(INITIAL_PENDING_USER_INVITES)
  const [user, setUser] = React.useState<UserProfile>(INITIAL_USER)
  const [sessions, setSessions] =
    React.useState<UserSession[]>(INITIAL_SESSIONS)
  const [signOutBanner, setSignOutBanner] = React.useState(false)
  const [onboardingCapOverride, setOnboardingCapOverride] =
    React.useState(false)

  function updateOrg(
    orgId: string,
    updater: (org: Organization) => Organization
  ) {
    setOrgs((prev) =>
      prev.map((item) => (item.id === orgId ? updater(item) : item))
    )
  }

  const actions = {
    signOut() {
      setSignOutBanner(true)
      navigate("/organizations")
    },

    createOrg(name: string, slug: string) {
      const nextOrg = createMockOrganization(name, slug, user)
      setOrgs((prev) => [...prev, nextOrg])
      navigate(`/${slug}/projects`)
    },

    acceptUserInvite(inviteId: string) {
      const invite = pendingInvites.find((i) => i.id === inviteId)
      if (!invite) {
        return
      }
      setPendingInvites((prev) => prev.filter((i) => i.id !== inviteId))
      const existing = orgs.find((o) => o.slug === invite.slug)
      if (existing) {
        navigate(`/${existing.slug}/projects`)
        return
      }
      const joinedOrg = createMockJoinedOrganization(invite, user)
      setOrgs((prev) => [...prev, joinedOrg])
      navigate(`/${joinedOrg.slug}/projects`)
    },

    declineUserInvite(inviteId: string) {
      setPendingInvites((prev) => prev.filter((i) => i.id !== inviteId))
    },

    leaveOrg(orgId: string, currentScreen: Route["screen"]) {
      const remaining = orgs.filter((o) => o.id !== orgId)
      setOrgs(remaining)
      if (currentScreen !== "account") {
        navigate(
          remaining[0] ? `/${remaining[0].slug}/projects` : "/onboarding"
        )
      }
    },

    updateProfile(name: string) {
      setUser((prev) => ({ ...prev, name }))
      setOrgs((prev) =>
        prev.map((o) => ({
          ...o,
          members: o.members.map((m) => (m.isSelf ? { ...m, name } : m)),
        }))
      )
    },

    updatePassword(_currentPassword: string, _newPassword: string): string {
      return PROTOTYPE_CONFIG.messages.passwordUpdated
    },

    revokeSession(sessionId: string) {
      setSessions((prev) => prev.filter((s) => s.id !== sessionId))
    },

    changeMemberRole(orgId: string, memberId: string, role: Role) {
      updateOrg(orgId, (o) => ({
        ...o,
        members: o.members.map((m) => (m.id === memberId ? { ...m, role } : m)),
        currentUserRole: o.members.some((m) => m.id === memberId && m.isSelf)
          ? role
          : o.currentUserRole,
      }))
    },

    removeMember(orgId: string, memberId: string) {
      updateOrg(orgId, (o) => ({
        ...o,
        members: o.members.filter((m) => m.id !== memberId),
      }))
    },

    sendInvite(orgId: string, email: string, role: Exclude<Role, "Owner">) {
      updateOrg(orgId, (o) => ({
        ...o,
        invites: [createMockInvite(email, role), ...o.invites],
      }))
    },

    resendInvite(orgId: string, inviteId: string) {
      updateOrg(orgId, (o) => ({
        ...o,
        invites: o.invites.map((i) =>
          i.id === inviteId
            ? { ...i, expires: PROTOTYPE_CONFIG.labels.inviteExpires }
            : i
        ),
      }))
    },

    revokeInvite(orgId: string, inviteId: string) {
      updateOrg(orgId, (o) => ({
        ...o,
        invites: o.invites.filter((i) => i.id !== inviteId),
      }))
    },

    setBillingInterval(orgId: string, interval: BillingInterval) {
      updateOrg(orgId, (o) => ({ ...o, billingInterval: interval }))
    },

    refreshBillingSync(orgId: string) {
      updateOrg(orgId, (o) => ({ ...o, billingStatus: "active" }))
    },

    openBillingPortal(
      org: Organization,
      reason: "update_payment" | "manage"
    ): string {
      if (reason === "update_payment") {
        return PROTOTYPE_CONFIG.messages.billingPortalUpdatePayment
      }
      return PROTOTYPE_CONFIG.messages.billingPortalManage(org.name)
    },

    selectPlan(orgId: string, plan: PlanId, interval: BillingInterval): string {
      updateOrg(orgId, (o) => ({
        ...o,
        plan,
        billingInterval: interval,
        billingStatus: "active",
        renewsLabel:
          plan === "free"
            ? PROTOTYPE_CONFIG.labels.freePlan
            : PROTOTYPE_CONFIG.labels.paidPlanRenewal,
      }))
      if (plan === "free") {
        return PROTOTYPE_CONFIG.messages.downgradeScheduled
      }
      const price =
        interval === "monthly"
          ? `${PLANS[plan].monthlyPrice}/month`
          : `${PLANS[plan].annualPrice}/year`
      return PROTOTYPE_CONFIG.messages.checkoutSimulated(
        PLANS[plan].name,
        price
      )
    },

    updateOrgSettings(orgId: string, name: string, slug: string) {
      updateOrg(orgId, (o) => ({ ...o, name, slug }))
    },

    createProject(orgId: string, name: string, description: string) {
      updateOrg(orgId, (o) => ({
        ...o,
        projects: [createMockProject(name, description), ...o.projects],
      }))
    },

    updateProject(
      orgId: string,
      id: string,
      name: string,
      description: string
    ) {
      updateOrg(orgId, (o) => ({
        ...o,
        projects: o.projects.map((p) =>
          p.id === id
            ? {
                ...p,
                name,
                description,
                updated: PROTOTYPE_CONFIG.labels.justNow,
              }
            : p
        ),
      }))
    },

    toggleArchiveProject(orgId: string, id: string) {
      updateOrg(orgId, (o) => ({
        ...o,
        projects: o.projects.map((p) =>
          p.id === id
            ? {
                ...p,
                status: p.status === "active" ? "archived" : "active",
                updated: PROTOTYPE_CONFIG.labels.justNow,
              }
            : p
        ),
      }))
    },

    deleteProject(orgId: string, id: string) {
      updateOrg(orgId, (o) => ({
        ...o,
        projects: o.projects.filter((p) => p.id !== id),
      }))
    },
  }

  const prototype = {
    signOutBanner,
    dismissSignOutBanner: () => setSignOutBanner(false),
    onboardingCapOverride,
    toggleOnboardingCapOverride: () =>
      setOnboardingCapOverride((prev) => !prev),
    setRolePreview(orgId: string, role: Role) {
      updateOrg(orgId, (o) => ({
        ...o,
        currentUserRole: role,
        members: o.members.map((m) => (m.isSelf ? { ...m, role } : m)),
      }))
    },
    setBillingPreview(orgId: string, state: BillingPreviewState) {
      if (state === "over_limit") {
        updateOrg(orgId, (o) => ({
          ...o,
          plan: "free",
          billingStatus: "active",
          renewsLabel: PROTOTYPE_CONFIG.labels.downgraded,
        }))
        return
      }
      updateOrg(orgId, (o) => ({
        ...o,
        plan: o.plan === "free" ? "pro" : o.plan,
        billingStatus: state,
        renewsLabel: PROTOTYPE_CONFIG.labels.paidPlanRenewal,
      }))
    },
  }

  return {
    state: {
      orgs,
      pendingInvites,
      user,
      sessions,
    },
    actions,
    prototype,
  }
}
