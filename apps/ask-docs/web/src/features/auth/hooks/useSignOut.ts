import { useNavigate } from "react-router"

import * as api from "../api"
import { clearRememberedPassword } from "./signInFlow"

/** Signs out of Neon Auth and returns to sign-in. */
export function useSignOut() {
  const navigate = useNavigate()
  return async () => {
    clearRememberedPassword()
    await api.signOut()
    navigate("/sign-in")
  }
}
