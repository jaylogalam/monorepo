import { useSyncExternalStore } from "react"

export type Store<T> = {
  get: () => T
  set: (patch: Partial<T>) => void
  reset: () => void
  subscribe: (listener: () => void) => () => void
}

/** Minimal external store; `storageKey` persists it in sessionStorage. */
export function createStore<T extends object>(
  initial: T,
  storageKey?: string
): Store<T> {
  let state = initial
  if (storageKey) {
    try {
      const saved = sessionStorage.getItem(storageKey)
      if (saved) state = { ...initial, ...JSON.parse(saved) }
    } catch {
      // unreadable saved state: start from the initial value
    }
  }
  const listeners = new Set<() => void>()
  const update = (next: T) => {
    state = next
    if (storageKey) sessionStorage.setItem(storageKey, JSON.stringify(next))
    listeners.forEach((listener) => listener())
  }
  return {
    get: () => state,
    set: (patch) => update({ ...state, ...patch }),
    reset: () => update(initial),
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get)
}
