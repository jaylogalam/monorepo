import { delayMs, wakeUpMs } from "./fixtures"
import {
  scenarioStore,
  sessionStore,
  wakingStore,
  type Role,
} from "./scenarioStore"

export type AuthErrorCode =
  | "wrong-credentials"
  | "email-taken"
  | "wrong-code"
  | "expired-code"
  | "too-many-tries"
  | "network"

export type Result<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: AuthErrorCode }

export type SignInOutcome =
  | { kind: "signed-in" }
  | { kind: "refused" }
  | { kind: "unverified" }

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Applies the network scenario and the delay, then runs the answer. */
async function respond<T>(answer: () => Result<T>): Promise<Result<T>> {
  const { network, delay } = scenarioStore.get()
  if (network === "waking") {
    const banner = setTimeout(
      () => wakingStore.set({ waking: true }),
      wakeUpMs.banner
    )
    await sleep(wakeUpMs.answer)
    clearTimeout(banner)
    wakingStore.set({ waking: false })
    scenarioStore.set({ network: "ok" })
  } else {
    await sleep(delayMs[delay])
  }
  if (network === "offline") return { ok: false, code: "network" }
  return answer()
}

function signInAs(email: string, role: Role): Result<SignInOutcome> {
  sessionStore.set({ user: { email, role } })
  return { ok: true, data: { kind: "signed-in" } }
}

function codeResult(): Result | null {
  switch (scenarioStore.get().code) {
    case "wrong":
      return { ok: false, code: "wrong-code" }
    case "expired":
      return { ok: false, code: "expired-code" }
    case "locked":
      return { ok: false, code: "too-many-tries" }
    default:
      return null
  }
}

export const mockAuthClient = {
  signIn(email: string, _password: string) {
    return respond<SignInOutcome>(() => {
      const { signIn } = scenarioStore.get()
      if (signIn === "wrong-credentials")
        return { ok: false, code: "wrong-credentials" }
      if (signIn === "unverified")
        return { ok: true, data: { kind: "unverified" } }
      if (signIn === "not-allowlisted")
        return { ok: true, data: { kind: "refused" } }
      return signInAs(email, signIn)
    })
  },

  signUp(_email: string, _password: string) {
    return respond<void>(() =>
      scenarioStore.get().signUp === "email-taken"
        ? { ok: false, code: "email-taken" }
        : { ok: true, data: undefined }
    )
  },

  verifyEmail(email: string, _code: string) {
    return respond<SignInOutcome>(() => {
      const failure = codeResult()
      if (failure) return failure as Result<SignInOutcome>
      if (scenarioStore.get().signIn === "not-allowlisted")
        return { ok: true, data: { kind: "refused" } }
      const { signIn } = scenarioStore.get()
      return signInAs(email, signIn === "admin" ? "admin" : "member")
    })
  },

  /** Always succeeds, so the form never shows which emails have accounts. */
  sendCode(_email: string) {
    return respond<void>(() => ({ ok: true, data: undefined }))
  },

  resetPassword(_email: string, _code: string, _password: string) {
    return respond<void>(() => codeResult() ?? { ok: true, data: undefined })
  },

  signOut() {
    sessionStore.set({ user: null })
  },
}
