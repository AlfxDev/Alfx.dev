import { gsap } from 'gsap'

/**
 * Enjambre de cursores compartido entre secciones.
 * La intro registra los elementos; el hero (y luego otras secciones) los toma prestados
 * para "construir" y después los devuelve a deambular.
 */
let cursors: HTMLElement[] = []
let arrows: SVGElement[] = []
/** Construcciones en curso que tienen los cursores prestados. */
let busy = 0
/** Sube cada vez que se cortan los movimientos: los vuelos viejos lo comparan y se detienen. */
let epoch = 0

export const swarm = {
  get cursors() {
    return cursors
  },
  get arrows() {
    return arrows
  },
  get epoch() {
    return epoch
  },
  register(c: HTMLElement[], a: SVGElement[]) {
    cursors = c
    arrows = a
    return () => {
      if (cursors === c) {
        swarm.stop()
        busy = 0
        cursors = []
        arrows = []
      }
    }
  },
  /** Una sección toma los cursores para construirse. */
  begin() {
    busy++
    swarm.stop()
  },
  /** La sección terminó; si nadie más los usa, vuelven a deambular. */
  end() {
    busy = Math.max(0, busy - 1)
    if (busy === 0) swarm.wander()
  },
  /** Corta cualquier movimiento en curso de los cursores. */
  stop() {
    epoch++
    gsap.killTweensOf(cursors)
    gsap.killTweensOf(arrows)
  },
  /** Deambular lento por toda la pantalla (estado de reposo). */
  wander() {
    swarm.stop()
    const randX = () => gsap.utils.random(0.06, 0.94) * window.innerWidth
    const randY = () => gsap.utils.random(0.08, 0.92) * window.innerHeight
    gsap.set(cursors, { autoAlpha: 1 })
    cursors.forEach((c, i) => {
      gsap.to(c, {
        x: randX,
        y: randY,
        duration: () => gsap.utils.random(2.8, 5.5),
        ease: 'sine.inOut',
        repeat: -1,
        repeatRefresh: true,
        delay: gsap.utils.random(0, 0.8),
      })
      gsap.to(arrows[i], {
        rotation: () => gsap.utils.random(-14, 14),
        duration: () => gsap.utils.random(1.5, 3),
        ease: 'sine.inOut',
        repeat: -1,
        repeatRefresh: true,
      })
    })
  },
}
