import { gsap } from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { swarm } from './swarm'
import { sound } from './sound'
import { i18n } from '../i18n/lang'
import { STRINGS } from '../i18n/strings'

gsap.registerPlugin(MotionPathPlugin)

/** Celular: secciones altas y scroll rápido, así que los agentes trabajan más ligero y arrancan antes. */
const compact = () => window.innerWidth < 640
/** Separación entre un bloque y el siguiente al construir. */
const pace = () => (compact() ? 0.15 : 0.24)
/** Dónde arranca la construcción de una tanda (ScrollTrigger `start`). */
export const buildStart = () => (compact() ? 'top 90%' : 'top 75%')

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
export function addFlight(
  tl: gsap.core.Timeline,
  cursor: HTMLElement,
  getTarget: () => Point,
  at: number,
  action = '',
) {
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
        swarm.work(cursor, action)
        sound.whoosh()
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

/** Verbos de lo que hacen los agentes, en el idioma actual. */
const does = () => STRINGS[i18n.get()].agentDoes

/** Nombre del bloque (la etiqueta celeste del boceto), para decir qué hace cada agente. */
function labelOf(block: HTMLElement) {
  return block.querySelector('.sketch__tag')?.textContent ?? ''
}

/**
 * Desplazamiento inicial de un bloque que los agentes tienen que llevar a su lugar.
 * `data-carry="x,y,rot"`: x en fracción del ancho de pantalla, y del alto, rot en grados.
 * En pantallas angostas el viaje es más corto para no salirse.
 */
function carryFrom(block: HTMLElement) {
  const spec = block.dataset.carry
  if (!spec) return null
  const [x = 0, y = 0, rot = 0] = spec.split(',').map(Number)
  const k = window.innerWidth < 900 ? 0.45 : 1
  return { x: x * window.innerWidth * k, y: y * window.innerHeight * k, rotate: rot }
}

/**
 * Acarreo: los dos agentes se paran sobre el bloque, lo "agarran" con un click,
 * lo arrastran hasta su lugar (ellos se mueven junto con él) y lo sueltan.
 * Devuelve cuánto dura, para que lo siguiente espere.
 */
function addCarry(
  tl: gsap.core.Timeline,
  block: HTMLElement,
  helpers: HTMLElement[],
  from: { x: number; y: number; rotate: number },
  at: number,
) {
  const label = labelOf(block)
  helpers.forEach((c, k) => addFlight(tl, c, () => pointIn(block), at + k * 0.05, `${does().move} ${label}`))
  const grab = at + 0.55
  if (helpers.length) tl.to(helpers, { scale: 0.8, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' }, grab)
  tl.call(sound.grab, [], grab)
  tl.call(() => block.classList.add('is-carried'), [], grab + 0.1)
  tl.to(block, { x: 0, y: 0, rotate: 0, duration: 1, ease: 'power2.inOut' }, grab + 0.15)
  if (helpers.length) {
    tl.to(helpers, { x: `-=${from.x}`, y: `-=${from.y}`, duration: 1, ease: 'power2.inOut' }, grab + 0.15)
  }
  tl.call(sound.drop, [], grab + 1.12)
  tl.call(() => block.classList.remove('is-carried'), [], grab + 1.2)
  helpers.forEach((c) => tl.call(() => swarm.done(c), [], grab + 1.25))
  return grab + 1.3 - at
}

/**
 * Construcción: se dibujan los bocetos y dos agentes visitan cada bloque;
 * con su "click" el boceto se cambia por el contenido real.
 */
export function buildTimeline(blocks: HTMLElement[]) {
  const boxes = blocks.map((b) => b.querySelector('.sketch__box'))
  const contents = blocks.map((b) => b.querySelector('.sketch__content'))
  const tl = gsap.timeline()

  // Los bloques "a mover" arrancan corridos: el boceto se dibuja ahí y después lo llevan a su lugar.
  const carries = blocks.map(carryFrom)
  blocks.forEach((b, i) => {
    const from = carries[i]
    if (from) tl.set(b, from, 0)
  })

  tl.fromTo(
    boxes,
    { autoAlpha: 0, scaleX: 0 },
    { autoAlpha: 1, scaleX: 1, transformOrigin: 'left center', duration: 0.4, ease: 'power2.out', stagger: 0.07 },
  )

  blocks.forEach((block, i) => {
    const at = (compact() ? 0.3 : 0.5) + i * pace()
    const helpers = helpersFor(i)
    const label = labelOf(block)
    helpers.forEach((c, k) => addFlight(tl, c, () => pointIn(block), at + k * 0.06, `${does().build} ${label}`))
    if (helpers.length) {
      tl.to(helpers, { scale: 0.8, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at + 0.52)
    }
    tl.call(sound.click, [], at + 0.52)
    tl.call(sound.pop, [], at + 0.6)
    tl.to(boxes[i], { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }, at + 0.6)
    tl.fromTo(contents[i], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, at + 0.6)
    const from = carries[i]
    if (from) addCarry(tl, block, helpers, from, at + 1.15)
    else helpers.forEach((c) => tl.call(() => swarm.done(c), [], at + 0.8))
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
    const at = i * (compact() ? 0.15 : 0.22)
    const helpers = helpersFor(i)
    const label = labelOf(block)
    helpers.forEach((c, k) => addFlight(tl, c, () => pointIn(block), at + k * 0.06, `${does().review} ${label}`))
    if (helpers.length) {
      tl.to(helpers, { scale: 0.8, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at + 0.52)
    }
    tl.call(() => block.classList.add('is-marking'), [], at + 0.55)
    tl.call(sound.mark, [], at + 0.55)
    tl.fromTo(
      box,
      { autoAlpha: 0, scale: 1.04 },
      { autoAlpha: 1, scale: 1, transformOrigin: 'center center', duration: 0.25, ease: 'power2.out' },
      at + 0.55,
    )
    tl.to(box, { autoAlpha: 0, duration: 0.35, ease: 'power1.in' }, at + 1.5)
    tl.call(() => block.classList.remove('is-marking'), [], at + 1.9)
    helpers.forEach((c) => tl.call(() => swarm.done(c), [], at + 0.8))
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
