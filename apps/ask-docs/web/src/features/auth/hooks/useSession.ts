import { sessionStore } from "../mocks/scenarioStore"
import { useStore } from "../mocks/store"

export function useSession() {
  return useStore(sessionStore).user
}
