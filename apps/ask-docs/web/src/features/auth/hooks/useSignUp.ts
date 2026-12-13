import { useNavigate } from "react-router"

import * as api from "../api"
import { rememberPassword } from "./signInFlow"
import { useAuthRequest } from "./useAuthRequest"

/** Sign-up form: creates the account, then goes to the code step. */
export function useSignUp() {
  const request = useAuthRequest()
  const navigate = useNavigate()
  return {
    ...request,
    signUp: (email: string, password: string) =>
      request.run(
        async () => {
          const result = await api.signUp(email, password)
          if (result.ok) rememberPassword(email, password)
          return result
        },
        () => navigate(`/verify?email=${encodeURIComponent(email)}`)
      ),
  }
}
