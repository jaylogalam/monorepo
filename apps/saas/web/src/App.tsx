import * as React from "react"

import { parseRoute } from "@/lib/workspace"
import { OrganizationBillingPage } from "@/pages/OrganizationBillingPage"
import { OrganizationMembersPage } from "@/pages/OrganizationMembersPage"
import { OrganizationOnboardingPage } from "@/pages/OrganizationOnboardingPage"
import { OrganizationPickerPage } from "@/pages/OrganizationPickerPage"
import { OrganizationSettingsPage } from "@/pages/OrganizationSettingsPage"
import { OrganizationUsagePage } from "@/pages/OrganizationUsagePage"
import { ProjectsWorkspacePage } from "@/pages/ProjectsWorkspacePage"
import { UpgradePlanPage } from "@/pages/UpgradePlanPage"
import { UserAccountPage } from "@/pages/UserAccountPage"
import {
  PROTOTYPE_CONFIG,
  PrototypeChrome,
  usePrototypeWorkspace,
} from "@/prototype"

export function App() {
  const [pathname, setPathname] = React.useState(() => window.location.pathname)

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

  const { state, actions, prototype } = usePrototypeWorkspace(navigate)
  const { orgs, pendingInvites, user, sessions } = state

  const fallbackSlug = orgs[0]?.slug ?? null
  const route = parseRoute(pathname, fallbackSlug)
  const routeOrg =
    "slug" in route ? orgs.find((item) => item.slug === route.slug) : undefined
  const activeOrg = routeOrg ?? orgs[0]

  const onboardingPreviewProps = PROTOTYPE_CONFIG.enabled
    ? {
        defaultOrgName: PROTOTYPE_CONFIG.onboardingDefaults.name,
        defaultOrgSlug: PROTOTYPE_CONFIG.onboardingDefaults.slug,
        freeOwnedCountOverride: prototype.onboardingCapOverride
          ? PROTOTYPE_CONFIG.freeOrgCapPreviewCount
          : undefined,
        onToggleFreeCapPreview: prototype.toggleOnboardingCapOverride,
      }
    : {}

  function renderPage() {
    if (route.screen === "onboarding") {
      return (
        <OrganizationOnboardingPage
          orgs={orgs}
          pendingInvites={pendingInvites}
          user={user}
          onNavigate={navigate}
          onSignOut={actions.signOut}
          onCreateOrg={actions.createOrg}
          onAcceptInvite={actions.acceptUserInvite}
          onDeclineInvite={actions.declineUserInvite}
          {...onboardingPreviewProps}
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
          onSignOut={actions.signOut}
          onAcceptInvite={actions.acceptUserInvite}
          onDeclineInvite={actions.declineUserInvite}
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
          onSignOut={actions.signOut}
          onUpdateProfile={actions.updateProfile}
          onUpdatePassword={actions.updatePassword}
          onLeaveOrg={(orgId) => actions.leaveOrg(orgId, route.screen)}
          onRevokeSession={actions.revokeSession}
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
          onSignOut={actions.signOut}
          onAcceptInvite={actions.acceptUserInvite}
          onDeclineInvite={actions.declineUserInvite}
        />
      ) : (
        <OrganizationOnboardingPage
          orgs={orgs}
          pendingInvites={pendingInvites}
          user={user}
          onNavigate={navigate}
          onSignOut={actions.signOut}
          onCreateOrg={actions.createOrg}
          onAcceptInvite={actions.acceptUserInvite}
          onDeclineInvite={actions.declineUserInvite}
          {...onboardingPreviewProps}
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
          onSignOut={actions.signOut}
          onChangeMemberRole={(memberId, role) =>
            actions.changeMemberRole(routeOrg.id, memberId, role)
          }
          onRemoveMember={(memberId) =>
            actions.removeMember(routeOrg.id, memberId)
          }
          onSendInvite={(email, role) =>
            actions.sendInvite(routeOrg.id, email, role)
          }
          onResendInvite={(inviteId) =>
            actions.resendInvite(routeOrg.id, inviteId)
          }
          onRevokeInvite={(inviteId) =>
            actions.revokeInvite(routeOrg.id, inviteId)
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
          onSignOut={actions.signOut}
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
          onSignOut={actions.signOut}
          onSetInterval={(interval) =>
            actions.setBillingInterval(routeOrg.id, interval)
          }
          onRefreshSync={() => actions.refreshBillingSync(routeOrg.id)}
          onOpenBillingPortal={(reason) =>
            actions.openBillingPortal(routeOrg, reason)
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
          onSignOut={actions.signOut}
          onSelectPlan={(plan, interval) =>
            actions.selectPlan(routeOrg.id, plan, interval)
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
          onSignOut={actions.signOut}
          onUpdateSettings={(name, slug) =>
            actions.updateOrgSettings(routeOrg.id, name, slug)
          }
          onLeaveOrg={() => actions.leaveOrg(routeOrg.id, route.screen)}
        />
      )
    }

    return (
      <ProjectsWorkspacePage
        org={routeOrg}
        orgs={orgs}
        user={user}
        onNavigate={navigate}
        onSignOut={actions.signOut}
        onCreateProject={(name, description) =>
          actions.createProject(routeOrg.id, name, description)
        }
        onUpdateProject={(id, name, description) =>
          actions.updateProject(routeOrg.id, id, name, description)
        }
        onToggleArchive={(id) => actions.toggleArchiveProject(routeOrg.id, id)}
        onDeleteProject={(id) => actions.deleteProject(routeOrg.id, id)}
      />
    )
  }

  return (
    <PrototypeChrome
      route={route}
      activeOrg={activeOrg}
      signOutBanner={prototype.signOutBanner}
      onDismissSignOutBanner={prototype.dismissSignOutBanner}
      onNavigate={navigate}
      onChangeRole={(role) =>
        activeOrg && prototype.setRolePreview(activeOrg.id, role)
      }
      onChangeBillingPreview={(previewState) =>
        activeOrg && prototype.setBillingPreview(activeOrg.id, previewState)
      }
    >
      {renderPage()}
    </PrototypeChrome>
  )
}
