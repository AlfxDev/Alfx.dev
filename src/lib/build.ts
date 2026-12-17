import { gsap } from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { swarm } from './swarm'

gsap.registerPlugin(MotionPathPlugin)

/** Bloques `.sketch` dentro de `root`, ordenados por `data-step`. */
export function getSketches(root: Element) {
  return gsap.utils
    .toArray<HTMLElement>('.sketch', root)
    .sort((a, b) => Number(a.dataset.step) - Number(b.dataset.step))
}

/** Junta los bloques `.sketch` de varios elementos (el propio elemento o sus descendientes). */
export function collectSketches(elements: (Element | null)[]) {
  return elements
    .flatMap((el) => (!el ? [] : el.matches('.sketch') ? [el as HTMLElement] : getSketches(el)))
    .sort((a, b) => Number(a.dataset.step) - Number(b.dataset.step))
}

/** Muestra el contenido real sin bocetos (intro saltada o movimiento reducido). */
export function revealSketches(blocks: HTMLElement[], fade = false) {
  const contents = blocks.map((b) => b.querySelector('.sketch__content'))
  if (fade) return gsap.to(contents, { autoAlpha: 1, duration: 0.6, ease: 'power1.out' })
  return gsap.set(contents, { autoAlpha: 1 })
}

/** Dos cursores por bloque, rotando por el enjambre. */
function helpersFor(i: number) {
  const cursors = swarm.cursors
  const n = cursors.length
  return n ? [cursors[(i * 2) % n], cursors[(i * 2 + 1) % n]] : []
}

export interface Point {
  x: number
  y: number
}

/** Mantiene un punto dentro de la pantalla. */
export function onScreen(p: Point): Point {
  return {
    x: gsap.utils.clamp(16, window.innerWidth - 16, p.x),
    y: gsap.utils.clamp(40, window.innerHeight - 40, p.y),
  }
}

/** Punto al azar dentro del bloque, siempre dentro de la pantalla. */
export function pointIn(block: Element): Point {
  const r = block.getBoundingClientRect()
  return onScreen({
    x: r.left + r.width * gsap.utils.random(0.15, 0.85),
    y: r.top + Math.min(r.height, window.innerHeight) * gsap.utils.random(0.25, 0.8),
  })
}

/**
 * Vuelo de un cursor hasta un punto, dentro de una timeline.
 * El destino se calcula recién al arrancar (la página pudo moverse con el scroll):
 * en ese momento se arma un tween de MotionPath en pausa y la timeline lo avanza.
 * Si mientras tanto alguien cortó los movimientos (swarm.stop), el vuelo se detiene.
 */
export function addFlight(tl: gsap.core.Timeline, cursor: HTMLElement, getTarget: () => Point, at: number) {
  const proxy = { t: 0 }
  let path: gsap.core.Tween | null = null
  let epoch = -1
  tl.to(
    proxy,
    {
      t: 1,
      duration: 0.5,
      ease: 'power2.inOut',
      onStart: () => {
        epoch = swarm.epoch
        const target = getTarget()
        const via = { x: target.x + gsap.utils.random(-140, 140), y: target.y + gsap.utils.random(-120, 120) }
        path?.kill()
        path = gsap.to(cursor, { motionPath: { path: [via, target], curviness: 1.2 }, duration: 1, ease: 'none', paused: true })
      },
      onUpdate: () => {
        if (path && epoch === swarm.epoch) path.progress(proxy.t)
      },
      onComplete: () => {
        path?.kill()
        path = null
      },
    },
    at,
  )
}

/**
 * Construcción: se dibujan los bocetos y dos agentes visitan cada bloque;
 * con su "click" el boceto se cambia por el contenido real.
 */
export function buildTimeline(blocks: HTMLElement[]) {
  const boxes = blocks.map((b) => b.querySelector('.sketch__box'))
  const contents = blocks.map((b) => b.querySelector('.sketch__content'))
  const tl = gsap.timeline()

  tl.fromTo(
    boxes,
    { autoAlpha: 0, scaleX: 0 },
    { autoAlpha: 1, scaleX: 1, transformOrigin: 'left center', duration: 0.4, ease: 'power2.out', stagger: 0.07 },
  )

  blocks.forEach((block, i) => {
    const at = 0.5 + i * 0.24
    const helpers = helpersFor(i)
    helpers.forEach((c, k) => addFlight(tl, c, () => pointIn(block), at + k * 0.06))
    if (helpers.length) {
      tl.to(helpers, { scale: 0.8, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at + 0.52)
    }
    tl.to(boxes[i], { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }, at + 0.6)
    tl.fromTo(contents[i], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, at + 0.6)
  })

  return tl
}

/**
 * Marcado: con el contenido ya armado, los agentes vuelven a recorrer cada bloque
 * y lo señalan un momento con el recuadro de selección y su etiqueta, como en Figma.
 */
export function markTimeline(blocks: HTMLElement[]) {
  const tl = gsap.timeline()
  blocks.forEach((block, i) => {
    const box = block.querySelector('.sketch__box')
    const at = i * 0.22
    const helpers = helpersFor(i)
    helpers.forEach((c, k) => addFlight(tl, c, () => pointIn(block), at + k * 0.06))
    if (helpers.length) {
      tl.to(helpers, { scale: 0.8, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at + 0.52)
    }
    tl.call(() => block.classList.add('is-marking'), [], at + 0.55)
    tl.fromTo(
      box,
      { autoAlpha: 0, scale: 1.04 },
      { autoAlpha: 1, scale: 1, transformOrigin: 'center center', duration: 0.25, ease: 'power2.out' },
      at + 0.55,
    )
    tl.to(box, { autoAlpha: 0, duration: 0.35, ease: 'power1.in' }, at + 1.5)
    tl.call(() => block.classList.remove('is-marking'), [], at + 1.9)
  })
  return tl
}

/**
 * Controla una tanda de bloques: la primera vez que entra en pantalla se construye,
 * y cada vez que vuelve a entrar los agentes la marcan. No se repite si acaba de correr.
 */
export function sketchSection(blocks: HTMLElement[], built = false) {
  let running: gsap.core.Timeline | null = null
  let lastEnd = -Infinity
  const COOLDOWN = 4000

  return {
    run(onDone?: () => void) {
      if (!blocks.length || running || !swarm.cursors.length) return
      if (built && performance.now() - lastEnd < COOLDOWN) return
      swarm.begin()
      const tl = built ? markTimeline(blocks) : buildTimeline(blocks)
      built = true
      running = tl
      tl.eventCallback('onComplete', () => {
        running = null
        lastEnd = performance.now()
        swarm.end()
        onDone?.()
      })
    },
    /** Al desmontar: corta lo que esté corriendo y devuelve los cursores. */
    kill() {
      if (!running) return
      running.kill()
      running = null
      swarm.end()
    },
  }
}
