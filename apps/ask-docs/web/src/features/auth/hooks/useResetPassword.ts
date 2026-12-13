import { useNavigate } from "react-router"

import * as api from "../api"
import { useAuthRequest } from "./useAuthRequest"

/** Reset form: sets the new password with the code, and resends codes. */
export function useResetPassword() {
  const request = useAuthRequest()
  const navigate = useNavigate()
  return {
    ...request,
    resetPassword: (email: string, code: string, password: string) =>
      request.run(
        () => api.resetPassword(email, code, password),
        () =>
          navigate(`/sign-in?email=${encodeURIComponent(email)}`, {
            state: { notice: "password-changed" },
          })
      ),
    /** Sends a fresh code without the busy state; true when it was sent. */
    async resendCode(email: string) {
      const result = await api.sendCode(email, "forget-password")
      request.setError(result.ok ? null : result.code)
      return result.ok
    },
  }
}
