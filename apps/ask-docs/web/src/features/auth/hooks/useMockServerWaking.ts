import { wakingStore } from "../mocks/scenarioStore"
import { useStore } from "../mocks/store"

export function useMockServerWaking(): boolean {
  return useStore(wakingStore).waking
}
