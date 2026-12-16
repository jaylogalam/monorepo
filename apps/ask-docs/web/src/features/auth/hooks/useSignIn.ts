import { useMutation } from "@tanstack/react-query"

import { getMe, signIn } from "../api"
import type { SignInOutcome } from "../types"

/**
 * The password from sign-up or an unverified sign-in, kept in memory only, so
 * the verify step can sign in without asking for it again.
 */
let pending: { email: string; password: string } | null = null

export function rememberPassword(email: string, password: string) {
  pending = { email, password }
}

export function clearRememberedPassword() {
  pending = null
}

export function rememberedPasswordFor(email: string) {
  return pending?.email === email ? pending.password : undefined
}

/** Neon Auth sign-in, then `GET /me` for the allowlist. */
export function useSignIn() {
  return useMutation({
    mutationFn: async (request: {
      email: string
      password: string
    }): Promise<SignInOutcome> => {
      if ((await signIn(request)) === "unverified") {
        rememberPassword(request.email, request.password)
        return { kind: "unverified" }
      }
      clearRememberedPassword()
      const me = await getMe()
      return { kind: me.kind === "member" ? "signed-in" : "refused" }
    },
  })
}
