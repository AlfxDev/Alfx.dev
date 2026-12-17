import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { scroll } from '../lib/scroll'

gsap.registerPlugin(ScrollTrigger)

/**
 * Lenis sincronizado con GSAP ScrollTrigger.
 * Lenis corre sobre el ticker de GSAP (un solo rAF) y avisa a ScrollTrigger en cada scroll.
 * Con `enabled = false` (reduced motion) se usa el scroll nativo.
 */
export function useSmoothScroll(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return

    const lenis = new Lenis({ autoRaf: false, anchors: true })
    lenis.on('scroll', ScrollTrigger.update)
    scroll.attach(lenis)

    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      gsap.ticker.lagSmoothing(500, 33)
      scroll.attach(null)
      lenis.destroy()
    }
  }, [enabled])
}
