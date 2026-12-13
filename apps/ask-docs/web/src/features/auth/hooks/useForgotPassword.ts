import { useNavigate } from "react-router"

import * as api from "../api"
import { useAuthRequest } from "./useAuthRequest"

/** Forgot-password form: emails a reset code, then goes to the reset step. */
export function useForgotPassword() {
  const request = useAuthRequest()
  const navigate = useNavigate()
  return {
    ...request,
    sendResetCode: (email: string) =>
      request.run(
        () => api.sendCode(email, "forget-password"),
        () => navigate(`/reset?email=${encodeURIComponent(email)}`)
      ),
  }
}
