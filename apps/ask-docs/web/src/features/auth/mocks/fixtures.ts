import type { Scenario } from "./scenarioStore"

type Option<K extends keyof Scenario> = { value: Scenario[K]; label: string }

export const signInOptions: Option<"signIn">[] = [
  { value: "member", label: "Signs in as member" },
  { value: "admin", label: "Signs in as admin" },
  { value: "wrong-credentials", label: "Wrong email or password" },
  { value: "unverified", label: "Account not verified yet" },
  { value: "not-allowlisted", label: "Not on the allowlist" },
]

export const signUpOptions: Option<"signUp">[] = [
  { value: "ok", label: "Sign-up works" },
  { value: "email-taken", label: "Email already registered" },
]

export const codeOptions: Option<"code">[] = [
  { value: "ok", label: "Code accepted" },
  { value: "wrong", label: "Wrong code" },
  { value: "expired", label: "Expired code" },
  { value: "locked", label: "Too many tries" },
]

export const networkOptions: Option<"network">[] = [
  { value: "ok", label: "Server answers" },
  { value: "waking", label: "Server waking up" },
  { value: "offline", label: "Network error" },
]

export const delayOptions: Option<"delay">[] = [
  { value: "none", label: "None" },
  { value: "normal", label: "Normal" },
  { value: "slow", label: "Slow" },
]

export const delayMs: Record<Scenario["delay"], number> = {
  none: 0,
  normal: 600,
  slow: 2500,
}

/** The server answers after this long while "waking"; the banner shows at 3 s. */
export const wakeUpMs = { banner: 3000, answer: 6000 }
