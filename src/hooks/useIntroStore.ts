import { useSyncExternalStore } from 'react'

/** Store global mínimo: indica si la intro (enjambre de cursores) terminó. */
let introDone = false
/** true si se terminó con "Saltar intro": lo que sigue aparece ya armado. */
let skipped = false
const listeners = new Set<() => void>()

export const introStore = {
  get: () => introDone,
  wasSkipped: () => skipped,
  setDone(value: boolean, viaSkip = false) {
    if (value === introDone) return
    introDone = value
    skipped = value && viaSkip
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
