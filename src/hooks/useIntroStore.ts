import { useSyncExternalStore } from 'react'

/** Store global mínimo: indica si la intro (enjambre de cursores) terminó. */
let introDone = false
const listeners = new Set<() => void>()

export const introStore = {
  get: () => introDone,
  setDone(value: boolean) {
    if (value === introDone) return
    introDone = value
    listeners.forEach((l) => l())
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

/** Lee `introDone` desde cualquier sección. */
export function useIntroDone(): boolean {
  return useSyncExternalStore(introStore.subscribe, introStore.get, introStore.get)
}
