import { useEffect, useRef } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * Lenis sincronizado con GSAP ScrollTrigger.
 * Lenis corre sobre el ticker de GSAP (un solo rAF) y avisa a ScrollTrigger en cada scroll.
 * Con `enabled = false` (reduced motion) se usa el scroll nativo.
 * Con `locked = true` el scroll queda bloqueado (lenis.stop() + overflow hidden).
 */
export function useSmoothScroll(enabled: boolean, locked = false) {
  const lenisRef = useRef<Lenis | null>(null)
  const lockedRef = useRef(locked)

  // Bloqueo: vale también sin Lenis (reduced motion) gracias al overflow hidden.
  useEffect(() => {
    lockedRef.current = locked
    const root = document.documentElement
    root.style.overflow = locked ? 'hidden' : ''
    document.body.style.overflow = locked ? 'hidden' : ''
    const lenis = lenisRef.current
    if (lenis) {
      if (locked) lenis.stop()
      else lenis.start()
    }
  }, [locked])

  useEffect(() => {
    if (!enabled) return

    const lenis = new Lenis({ autoRaf: false })
    lenisRef.current = lenis
    if (lockedRef.current) lenis.stop()
    lenis.on('scroll', ScrollTrigger.update)

    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      gsap.ticker.lagSmoothing(500, 33)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [enabled])
}
