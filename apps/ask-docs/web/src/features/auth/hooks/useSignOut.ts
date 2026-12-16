import { useMutation } from "@tanstack/react-query"

import { signOut } from "../api"
import { clearRememberedPassword } from "./useSignIn"

/** Signs out of Neon Auth and forgets the remembered password. */
export function useSignOut() {
  return useMutation({
    mutationFn: async () => {
      clearRememberedPassword()
      await signOut()
    },
  })
}
