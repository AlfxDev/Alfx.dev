import type Lenis from 'lenis'

/**
 * Bloqueo de scroll compartido. Se usa mientras corren la intro y el armado del hero,
 * para que la página no se mueva debajo de los cursores.
 * Funciona con Lenis y también con el scroll nativo (movimiento reducido).
 */
let lenis: Lenis | null = null
let locked = false

export const scroll = {
  /** Lo llama useSmoothScroll al crear o destruir Lenis. */
  attach(instance: Lenis | null) {
    lenis = instance
    if (lenis && locked) lenis.stop()
  },
  lock() {
    locked = true
    lenis?.stop()
    document.documentElement.classList.add('is-scroll-locked')
  },
  unlock() {
    locked = false
    lenis?.start()
    document.documentElement.classList.remove('is-scroll-locked')
  },
}
