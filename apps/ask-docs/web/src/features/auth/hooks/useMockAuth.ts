import { useState } from "react"
import { useNavigate } from "react-router"

import { authPaths, withEmail } from "../paths"
import {
  mockAuthClient,
  type AuthErrorCode,
  type Result,
  type SignInOutcome,
} from "../mocks/mockAuthClient"

/** Mock auth calls with busy and error state; navigates on success. */
export function useMockAuth() {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<AuthErrorCode | null>(null)

  async function run<T>(
    call: () => Promise<Result<T>>,
    onSuccess: (data: T) => void
  ) {
    setBusy(true)
    setError(null)
    const result = await call()
    setBusy(false)
    if (result.ok) onSuccess(result.data)
    else setError(result.code)
  }

  function finishSignIn(email: string, outcome: SignInOutcome) {
    if (outcome.kind === "signed-in") navigate(authPaths.ask)
    else if (outcome.kind === "refused") navigate(authPaths.refused)
    else
      navigate(withEmail(authPaths.verify, email), {
        state: { notice: "unverified" },
      })
  }

  return {
    busy,
    error,
    clearError: () => setError(null),

    signIn: (email: string, password: string) =>
      run(
        () => mockAuthClient.signIn(email, password),
        (outcome) => finishSignIn(email, outcome)
      ),

    signUp: (email: string, password: string) =>
      run(
        () => mockAuthClient.signUp(email, password),
        () => navigate(withEmail(authPaths.verify, email))
      ),

    verify: (email: string, code: string) =>
      run(
        () => mockAuthClient.verifyEmail(email, code),
        (outcome) => finishSignIn(email, outcome)
      ),

    sendResetCode: (email: string) =>
      run(
        () => mockAuthClient.sendCode(email),
        () => navigate(withEmail(authPaths.reset, email))
      ),

    resetPassword: (email: string, code: string, password: string) =>
      run(
        () => mockAuthClient.resetPassword(email, code, password),
        () =>
          navigate(withEmail(authPaths.signIn, email), {
            state: { notice: "password-changed" },
          })
      ),

    /** Sends a fresh code without the busy state; true when it was sent. */
    async resendCode(email: string) {
      const result = await mockAuthClient.sendCode(email)
      setError(result.ok ? null : result.code)
      return result.ok
    },

    signOut() {
      mockAuthClient.signOut()
      navigate(authPaths.signIn)
    },
  }
}
