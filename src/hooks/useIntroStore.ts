import { useSyncExternalStore } from 'react'
import type { FelpaPoseName } from '../components/Felpa'

/** Store global mínimo: indica si la intro del foco terminó. */
let introDone = false
/** true si se terminó con "Saltar intro" (la felpa aparece ya en su lugar). */
let skipped = false
/** true cuando la felpa ya llegó y saluda: recién ahí se libera el scroll. */
let felpaReady = false
/** Pose impuesta por la escena de scroll ("Quién soy"); null = la de la intro. */
let scrollPose: FelpaPoseName | null = null
const listeners = new Set<() => void>()

export const introStore = {
  get: () => introDone,
  wasSkipped: () => skipped,
  isFelpaReady: () => felpaReady,
  getScrollPose: () => scrollPose,
  setFelpaReady() {
    if (felpaReady) return
    felpaReady = true
    listeners.forEach((l) => l())
  },
  setScrollPose(pose: FelpaPoseName | null) {
    if (pose === scrollPose) return
    scrollPose = pose
    listeners.forEach((l) => l())
  },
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

/** true cuando la felpa terminó de llegar y saluda. */
export function useFelpaReady(): boolean {
  return useSyncExternalStore(introStore.subscribe, introStore.isFelpaReady, introStore.isFelpaReady)
}

/** Pose que impone la escena de scroll (o null). */
export function useScrollPose(): FelpaPoseName | null {
  return useSyncExternalStore(introStore.subscribe, introStore.getScrollPose, introStore.getScrollPose)
}
