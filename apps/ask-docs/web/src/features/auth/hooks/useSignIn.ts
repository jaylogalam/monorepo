import { signInAndCheck } from "./signInFlow"
import { useAuthRequest } from "./useAuthRequest"
import { useFinishSignIn } from "./useFinishSignIn"

/** Sign-in form: Neon Auth, then the allowlist; navigates to the outcome. */
export function useSignIn() {
  const request = useAuthRequest()
  const finishSignIn = useFinishSignIn()
  return {
    ...request,
    signIn: (email: string, password: string) =>
      request.run(
        () => signInAndCheck(email, password),
        (outcome) => finishSignIn(email, outcome)
      ),
  }
}
