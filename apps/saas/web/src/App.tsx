import * as React from "react"

import { PrototypeControls } from "@/components/prototype-controls"
import {
  INITIAL_ORGS,
  INITIAL_PENDING_USER_INVITES,
  INITIAL_SESSIONS,
  INITIAL_USER,
  parseRoute,
  type BillingInterval,
  type Organization,
  type PendingUserInvite,
  type PlanId,
  type Role,
  type UserProfile,
  type UserSession,
} from "@/lib/workspace"
import { OrganizationBillingPage } from "@/pages/OrganizationBillingPage"
import { OrganizationMembersPage } from "@/pages/OrganizationMembersPage"
import { OrganizationOnboardingPage } from "@/pages/OrganizationOnboardingPage"
import { OrganizationPickerPage } from "@/pages/OrganizationPickerPage"
import { OrganizationSettingsPage } from "@/pages/OrganizationSettingsPage"
import { OrganizationUsagePage } from "@/pages/OrganizationUsagePage"
import { ProjectsWorkspacePage } from "@/pages/ProjectsWorkspacePage"
import { UpgradePlanPage } from "@/pages/UpgradePlanPage"
import { UserAccountPage } from "@/pages/UserAccountPage"

export function App() {
  const [pathname, setPathname] = React.useState(() => window.location.pathname)
  const [orgs, setOrgs] = React.useState<Organization[]>(INITIAL_ORGS)
  const [pendingInvites, setPendingInvites] = React.useState<
    PendingUserInvite[]
  >(INITIAL_PENDING_USER_INVITES)
  const [user, setUser] = React.useState<UserProfile>(INITIAL_USER)
  const [sessions, setSessions] =
    React.useState<UserSession[]>(INITIAL_SESSIONS)
  const [signOutBanner, setSignOutBanner] = React.useState(false)

  React.useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname)
    }
    window.addEventListener("popstate", onPopState)
    return () => {
      window.removeEventListener("popstate", onPopState)
    }
  }, [])

  const navigate = React.useCallback(
    (to: string, options?: { replace?: boolean }) => {
      if (to === window.location.pathname) {
        return
      }
      if (options?.replace) {
        window.history.replaceState(null, "", to)
      } else {
        window.history.pushState(null, "", to)
      }
      setPathname(to)
      window.scrollTo({ top: 0 })
    },
    []
  )

  const fallbackSlug = orgs[0]?.slug ?? null
  const route = parseRoute(pathname, fallbackSlug)
  const routeOrg =
    "slug" in route ? orgs.find((item) => item.slug === route.slug) : undefined
  const activeOrg = routeOrg ?? orgs[0]

  function updateOrg(
    orgId: string,
    updater: (org: Organization) => Organization
  ) {
    setOrgs((prev) =>
      prev.map((item) => (item.id === orgId ? updater(item) : item))
    )
  }

  function handleSignOut() {
    setSignOutBanner(true)
    navigate("/organizations")
  }

  function handleCreateOrg(name: string, slug: string) {
    const nextOrg: Organization = {
      id: `org_${Date.now()}`,
      name,
      slug,
      plan: "free",
      billingInterval: "monthly",
      billingStatus: "active",
      renewsLabel: "Free plan · 5 projects",
      currentUserRole: "Owner",
      projects: [],
      members: [
        {
          id: `m_${Date.now()}`,
          name: user.name,
          email: user.email,
          role: "Owner",
          isSelf: true,
        },
      ],
      invites: [],
    }
    setOrgs((prev) => [...prev, nextOrg])
    navigate(`/${slug}/projects`)
  }

  function handleAcceptUserInvite(inviteId: string) {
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
    const joinedOrg: Organization = {
      id: `org_${Date.now()}`,
      name: invite.orgName,
      slug: invite.slug,
      plan: invite.plan,
      billingInterval: "monthly",
      billingStatus: "active",
      renewsLabel: "Free plan · 5 projects",
      currentUserRole: invite.role,
      projects: [
        {
          id: `p_${Date.now()}`,
          name: "Edge Gateway",
          description: "Invited workspace starter project.",
          status: "active",
          updated: "Just now",
        },
      ],
      members: [
        {
          id: `m_owner_${Date.now()}`,
          name: "Jordan Lee",
          email: `jordan@${invite.slug}.dev`,
          role: "Owner",
        },
        {
          id: `m_self_${Date.now()}`,
          name: user.name,
          email: user.email,
          role: invite.role,
          isSelf: true,
        },
      ],
      invites: [],
    }
    setOrgs((prev) => [...prev, joinedOrg])
    navigate(`/${joinedOrg.slug}/projects`)
  }

  function handleDeclineUserInvite(inviteId: string) {
    setPendingInvites((prev) => prev.filter((i) => i.id !== inviteId))
  }

  function handleLeaveOrg(orgId: string) {
    const remaining = orgs.filter((o) => o.id !== orgId)
    setOrgs(remaining)
    if (route.screen !== "account") {
      navigate(remaining[0] ? `/${remaining[0].slug}/projects` : "/onboarding")
    }
  }

  function handleChangeRole(role: Role) {
    if (!activeOrg) {
      return
    }
    updateOrg(activeOrg.id, (o) => ({
      ...o,
      currentUserRole: role,
      members: o.members.map((m) => (m.isSelf ? { ...m, role } : m)),
    }))
  }

  function handleChangeBillingPreview(
    state: "active" | "confirming" | "past_due" | "over_limit"
  ) {
    if (!activeOrg) {
      return
    }
    if (state === "over_limit") {
      updateOrg(activeOrg.id, (o) => ({
        ...o,
        plan: "free",
        billingStatus: "active",
        renewsLabel: "Downgraded",
      }))
      return
    }
    updateOrg(activeOrg.id, (o) => ({
      ...o,
      plan: o.plan === "free" ? "pro" : o.plan,
      billingStatus: state,
      renewsLabel: "Renews Jan 20, 2027",
    }))
  }

  function renderPage() {
    if (route.screen === "onboarding") {
      return (
        <OrganizationOnboardingPage
          orgs={orgs}
          pendingInvites={pendingInvites}
          user={user}
          onNavigate={navigate}
          onSignOut={handleSignOut}
          onCreateOrg={handleCreateOrg}
          onAcceptInvite={handleAcceptUserInvite}
          onDeclineInvite={handleDeclineUserInvite}
        />
      )
    }

    if (route.screen === "picker") {
      return (
        <OrganizationPickerPage
          orgs={orgs}
          pendingInvites={pendingInvites}
          user={user}
          onNavigate={navigate}
          onSignOut={handleSignOut}
          onAcceptInvite={handleAcceptUserInvite}
          onDeclineInvite={handleDeclineUserInvite}
        />
      )
    }

    if (route.screen === "account") {
      return (
        <UserAccountPage
          user={user}
          orgs={orgs}
          sessions={sessions}
          onNavigate={navigate}
          onSignOut={handleSignOut}
          onUpdateProfile={(name) => {
            setUser((prev) => ({ ...prev, name }))
            setOrgs((prev) =>
              prev.map((o) => ({
                ...o,
                members: o.members.map((m) => (m.isSelf ? { ...m, name } : m)),
              }))
            )
          }}
          onLeaveOrg={handleLeaveOrg}
          onRevokeSession={(sessionId) =>
            setSessions((prev) => prev.filter((s) => s.id !== sessionId))
          }
        />
      )
    }

    if (!routeOrg) {
      return orgs.length > 0 ? (
        <OrganizationPickerPage
          orgs={orgs}
          pendingInvites={pendingInvites}
          user={user}
          onNavigate={navigate}
          onSignOut={handleSignOut}
          onAcceptInvite={handleAcceptUserInvite}
          onDeclineInvite={handleDeclineUserInvite}
        />
      ) : (
        <OrganizationOnboardingPage
          orgs={orgs}
          pendingInvites={pendingInvites}
          user={user}
          onNavigate={navigate}
          onSignOut={handleSignOut}
          onCreateOrg={handleCreateOrg}
          onAcceptInvite={handleAcceptUserInvite}
          onDeclineInvite={handleDeclineUserInvite}
        />
      )
    }

    if (route.screen === "members") {
      return (
        <OrganizationMembersPage
          org={routeOrg}
          orgs={orgs}
          user={user}
          onNavigate={navigate}
          onSignOut={handleSignOut}
          onChangeMemberRole={(memberId, role) =>
            updateOrg(routeOrg.id, (o) => ({
              ...o,
              members: o.members.map((m) =>
                m.id === memberId ? { ...m, role } : m
              ),
              currentUserRole: o.members.some(
                (m) => m.id === memberId && m.isSelf
              )
                ? role
                : o.currentUserRole,
            }))
          }
          onRemoveMember={(memberId) =>
            updateOrg(routeOrg.id, (o) => ({
              ...o,
              members: o.members.filter((m) => m.id !== memberId),
            }))
          }
          onSendInvite={(email, role) =>
            updateOrg(routeOrg.id, (o) => ({
              ...o,
              invites: [
                {
                  id: `i_${Date.now()}`,
                  email,
                  role,
                  expires: "7d left",
                },
                ...o.invites,
              ],
            }))
          }
          onResendInvite={(inviteId) =>
            updateOrg(routeOrg.id, (o) => ({
              ...o,
              invites: o.invites.map((i) =>
                i.id === inviteId ? { ...i, expires: "7d left" } : i
              ),
            }))
          }
          onRevokeInvite={(inviteId) =>
            updateOrg(routeOrg.id, (o) => ({
              ...o,
              invites: o.invites.filter((i) => i.id !== inviteId),
            }))
          }
        />
      )
    }

    if (route.screen === "usage") {
      return (
        <OrganizationUsagePage
          org={routeOrg}
          orgs={orgs}
          user={user}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )
    }

    if (route.screen === "billing") {
      return (
        <OrganizationBillingPage
          org={routeOrg}
          orgs={orgs}
          user={user}
          onNavigate={navigate}
          onSignOut={handleSignOut}
          onSetInterval={(interval: BillingInterval) =>
            updateOrg(routeOrg.id, (o) => ({ ...o, billingInterval: interval }))
          }
          onRefreshSync={() =>
            updateOrg(routeOrg.id, (o) => ({ ...o, billingStatus: "active" }))
          }
        />
      )
    }

    if (route.screen === "upgrade") {
      return (
        <UpgradePlanPage
          org={routeOrg}
          user={user}
          onNavigate={navigate}
          onSignOut={handleSignOut}
          onSelectPlan={(plan: PlanId, interval: BillingInterval) =>
            updateOrg(routeOrg.id, (o) => ({
              ...o,
              plan,
              billingInterval: interval,
              billingStatus: "active",
              renewsLabel:
                plan === "free" ? "Free plan" : "Renews Jan 20, 2027",
            }))
          }
        />
      )
    }

    if (route.screen === "settings") {
      return (
        <OrganizationSettingsPage
          key={routeOrg.id}
          org={routeOrg}
          orgs={orgs}
          user={user}
          onNavigate={navigate}
          onSignOut={handleSignOut}
          onUpdateSettings={(name, slug) =>
            updateOrg(routeOrg.id, (o) => ({ ...o, name, slug }))
          }
          onLeaveOrg={() => handleLeaveOrg(routeOrg.id)}
        />
      )
    }

    return (
      <ProjectsWorkspacePage
        org={routeOrg}
        orgs={orgs}
        user={user}
        onNavigate={navigate}
        onSignOut={handleSignOut}
        onCreateProject={(name, description) =>
          updateOrg(routeOrg.id, (o) => ({
            ...o,
            projects: [
              {
                id: `p_${Date.now()}`,
                name,
                description,
                status: "active",
                updated: "Just now",
              },
              ...o.projects,
            ],
          }))
        }
        onUpdateProject={(id, name, description) =>
          updateOrg(routeOrg.id, (o) => ({
            ...o,
            projects: o.projects.map((p) =>
              p.id === id ? { ...p, name, description, updated: "Just now" } : p
            ),
          }))
        }
        onToggleArchive={(id) =>
          updateOrg(routeOrg.id, (o) => ({
            ...o,
            projects: o.projects.map((p) =>
              p.id === id
                ? {
                    ...p,
                    status: p.status === "active" ? "archived" : "active",
                    updated: "Just now",
                  }
                : p
            ),
          }))
        }
        onDeleteProject={(id) =>
          updateOrg(routeOrg.id, (o) => ({
            ...o,
            projects: o.projects.filter((p) => p.id !== id),
          }))
        }
      />
    )
  }

  return (
    <>
      {signOutBanner ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 border-b border-border bg-muted px-4 py-2 text-xs text-foreground md:px-8"
        >
          <span>
            Signed out in prototype mode. No backend session exists yet.
          </span>
          <button
            type="button"
            onClick={() => setSignOutBanner(false)}
            className="font-medium underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {renderPage()}

      <PrototypeControls
        route={route}
        activeOrg={activeOrg}
        onNavigate={navigate}
        onChangeRole={handleChangeRole}
        onChangeBillingPreview={handleChangeBillingPreview}
      />
    </>
  )
}
