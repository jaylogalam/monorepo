import { useMutation } from "@tanstack/react-query"

import { verifyEmail } from "../api"
import type { SignInOutcome } from "../types"
import { rememberedPasswordFor, useSignIn } from "./useSignIn"

/** Confirms the emailed code, then signs in with the remembered password if there is one. */
export function useVerifyEmail() {
  const signIn = useSignIn()
  return useMutation({
    mutationFn: async (request: {
      email: string
      code: string
    }): Promise<SignInOutcome> => {
      await verifyEmail(request)
      const password = rememberedPasswordFor(request.email)
      if (password === undefined) return { kind: "verified" }
      return signIn.mutateAsync({ email: request.email, password })
    },
  })
}
