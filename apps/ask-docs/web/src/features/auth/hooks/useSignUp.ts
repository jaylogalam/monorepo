import { useMutation } from "@tanstack/react-query"

import { signUp } from "../api"
import { rememberPassword } from "./useSignIn"

/** Creates the account and remembers the password for the verify step. */
export function useSignUp() {
  return useMutation({
    mutationFn: async (request: {
      name: string
      email: string
      password: string
    }) => {
      await signUp(request)
      rememberPassword(request.email, request.password)
    },
  })
}
