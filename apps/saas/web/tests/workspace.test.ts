import assert from "node:assert/strict"
import test from "node:test"

import {
  canEditMember,
  getInitials,
  getQuotaStatus,
  getRolePermissions,
  INITIAL_ORGS,
  isSoleOwner,
  parseRoute,
  toSlug,
  validateSlug,
} from "../src/lib/workspace.ts"

test("toSlug normalizes text and enforces 48-char limit", () => {
  assert.equal(toSlug("  Acme Labs! "), "acme-labs")
  assert.equal(toSlug("A".repeat(60)).length, 48)
})

test("validateSlug enforces format, reserved words, and uniqueness", () => {
  assert.equal(validateSlug("acme-studio", ["acme"]), null)
  assert.ok(validateSlug("ab", []))
  assert.ok(validateSlug("Bad_Slug", []))
  assert.ok(validateSlug("billing", []))
  assert.ok(validateSlug("acme", ["acme"]))
})

test("parseRoute resolves all 9 screen paths and fallbacks", () => {
  assert.deepEqual(parseRoute("/organizations", "acme"), { screen: "picker" })
  assert.deepEqual(parseRoute("/onboarding", "acme"), { screen: "onboarding" })
  assert.deepEqual(parseRoute("/account", "acme"), { screen: "account" })
  assert.deepEqual(parseRoute("/acme/projects", "acme"), {
    screen: "projects",
    slug: "acme",
  })
  assert.deepEqual(parseRoute("/acme", "acme"), {
    screen: "projects",
    slug: "acme",
  })
  assert.deepEqual(parseRoute("/acme/members", "acme"), {
    screen: "members",
    slug: "acme",
  })
  assert.deepEqual(parseRoute("/acme/usage", "acme"), {
    screen: "usage",
    slug: "acme",
  })
  assert.deepEqual(parseRoute("/acme/billing", "acme"), {
    screen: "billing",
    slug: "acme",
  })
  assert.deepEqual(parseRoute("/acme/billing/upgrade", "acme"), {
    screen: "upgrade",
    slug: "acme",
  })
  assert.deepEqual(parseRoute("/acme/settings", "acme"), {
    screen: "settings",
    slug: "acme",
  })
  assert.deepEqual(parseRoute("/", "acme"), {
    screen: "projects",
    slug: "acme",
  })
  assert.deepEqual(parseRoute("/", null), { screen: "onboarding" })
})

test("RBAC permissions and sole-owner guards match spec", () => {
  assert.deepEqual(getRolePermissions("Viewer"), {
    canWriteProjects: false,
    canInvite: false,
    canSeeInvites: false,
    canEditSettings: false,
    canSeeSettings: false,
    canManageBilling: false,
    canSeeBilling: false,
  })
  assert.equal(getRolePermissions("Admin").canManageBilling, false)
  assert.equal(getRolePermissions("Admin").canEditSettings, true)
  assert.equal(getRolePermissions("Owner").canManageBilling, true)

  const acme = INITIAL_ORGS[0]
  assert.equal(isSoleOwner(acme.members), true)
  assert.equal(canEditMember("Owner", acme.members[0], 1), false)
  assert.equal(canEditMember("Owner", acme.members[1], 1), true)
  assert.equal(canEditMember("Admin", acme.members[1], 1), false)
  assert.equal(canEditMember("Admin", acme.members[2], 1), true)
})

test("getQuotaStatus detects over-limit downgrade and unlimited Team plan", () => {
  const acme = INITIAL_ORGS[0]
  const proQuota = getQuotaStatus(acme)
  assert.equal(proQuota.isOverLimit, false)
  assert.equal(proQuota.projectsUsed, 6)
  assert.equal(proQuota.membersUsed, 8)

  const downgradedQuota = getQuotaStatus({ ...acme, plan: "free" })
  assert.equal(downgradedQuota.projectsOver, true)
  assert.equal(downgradedQuota.membersOver, true)
  assert.equal(downgradedQuota.isOverLimit, true)

  const teamQuota = getQuotaStatus({ ...acme, plan: "team" })
  assert.equal(teamQuota.isOverLimit, false)
  assert.equal(teamQuota.projectsLimit, null)
})

test("getInitials extracts up to 2 uppercase initials", () => {
  assert.equal(getInitials("Maya Lin"), "ML")
  assert.equal(getInitials("  alice "), "A")
  assert.equal(getInitials(""), "ML")
})
