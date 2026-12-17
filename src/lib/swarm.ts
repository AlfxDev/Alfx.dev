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
  /** Marca a un agente como trabajando: se despliega su nombre y, si hay, lo que está haciendo. */
  work(cursor: HTMLElement, action = '') {
    cursor.classList.add('is-working')
    const label = cursor.querySelector('.agent-cursor__action')
    if (label) label.textContent = action
  },
  /** Un agente terminó su tarea: pliega su nombre. */
  done(cursor: HTMLElement) {
    cursor.classList.remove('is-working')
  },
  /** Un agente se acopla sobre algo (su ficha en los créditos): visible, quieto y sin nombre desplegado. */
  dock(cursor: HTMLElement) {
    cursor.classList.add('is-docked')
  },
  /** Todos vuelven a estar ociosos (nombre plegado). */
  rest() {
    cursors.forEach((c) => c.classList.remove('is-working', 'is-docked'))
  },
  /** Corta cualquier movimiento en curso de los cursores. */
  stop() {
    epoch++
    gsap.killTweensOf(cursors)
    gsap.killTweensOf(arrows)
  },
  /**
   * Reposo: esperan en los costados de la pantalla, fuera del contenido, flotando despacio.
   * La mitad del enjambre a cada lado.
   */
  wander() {
    swarm.stop()
    swarm.rest()
    const W = window.innerWidth
    const band = Math.min(70, W * 0.05) // ancho de la franja lateral
    const randY = () => gsap.utils.random(0.12, 0.88) * window.innerHeight
    gsap.set(cursors, { autoAlpha: 1 })
    cursors.forEach((c, i) => {
      const left = i % 2 === 0
      const randX = () => (left ? gsap.utils.random(4, band - 30) : gsap.utils.random(W - band, W - 44))
      // Primero se apartan rápido hacia su costado; después flotan lento ahí.
      gsap.to(c, {
        x: randX(),
        y: randY(),
        duration: gsap.utils.random(0.7, 1.1),
        ease: 'power2.out',
        delay: gsap.utils.random(0, 0.25),
        onComplete: () => {
          gsap.to(c, {
            x: randX,
            y: randY,
            duration: () => gsap.utils.random(2.8, 5.5),
            ease: 'sine.inOut',
            repeat: -1,
            repeatRefresh: true,
          })
        },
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
