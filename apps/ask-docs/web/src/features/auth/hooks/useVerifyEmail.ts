import * as api from "../api"
import { verifyAndSignIn } from "./signInFlow"
import { useAuthRequest } from "./useAuthRequest"
import { useFinishSignIn } from "./useFinishSignIn"

/** Verification code form: confirms the code, signs in, and resends codes. */
export function useVerifyEmail() {
  const request = useAuthRequest()
  const finishSignIn = useFinishSignIn()
  return {
    ...request,
    verify: (email: string, code: string) =>
      request.run(
        () => verifyAndSignIn(email, code),
        (outcome) => finishSignIn(email, outcome)
      ),
    /** Sends a fresh code without the busy state; true when it was sent. */
    async resendCode(email: string) {
      const result = await api.sendCode(email, "email-verification")
      request.setError(result.ok ? null : result.code)
      return result.ok
    },
  }
}
