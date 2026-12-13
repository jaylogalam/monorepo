import { useNavigate } from "react-router"

import type { SignInOutcome } from "../types"

/** Navigates to the page a sign-in outcome leads to. */
export function useFinishSignIn() {
  const navigate = useNavigate()
  return (email: string, outcome: SignInOutcome) => {
    const query = `?email=${encodeURIComponent(email)}`
    switch (outcome.kind) {
      case "signed-in":
        return navigate("/", { replace: true })
      case "refused":
        return navigate(`/refused${query}`, { replace: true })
      case "unverified":
        return navigate(`/verify${query}`, { state: { notice: "unverified" } })
      case "verified":
        return navigate(`/sign-in${query}`, {
          state: { notice: "email-verified" },
        })
    }
  }
}
