import { createStore } from "./store"

export type Role = "admin" | "member"
export type SessionUser = { email: string; role: Role }

export type Scenario = {
  signIn:
    | "member"
    | "admin"
    | "wrong-credentials"
    | "unverified"
    | "not-allowlisted"
  signUp: "ok" | "email-taken"
  code: "ok" | "wrong" | "expired" | "locked"
  network: "ok" | "waking" | "offline"
  delay: "none" | "normal" | "slow"
}

export const defaultScenario: Scenario = {
  signIn: "member",
  signUp: "ok",
  code: "ok",
  network: "ok",
  delay: "normal",
}

/** The scenario the toolbar edits; survives reloads in this tab. */
export const scenarioStore = createStore(
  defaultScenario,
  "askdocs.auth.scenario"
)

/** The mock signed-in user. */
export const sessionStore = createStore<{ user: SessionUser | null }>(
  { user: null },
  "askdocs.auth.session"
)

/** True while the mock server is "waking up" (drives the banner). */
export const wakingStore = createStore({ waking: false })
