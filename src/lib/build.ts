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

/**
 * Timeline de "construcción": se dibujan los bocetos y dos cursores del enjambre visitan
 * cada bloque; con su "click" el boceto se cambia por el contenido real.
 * El destino de cada cursor se calcula recién cuando arranca su vuelo, así sigue
 * siendo correcto aunque la página se haya movido con el scroll.
 */
export function buildTimeline(blocks: HTMLElement[]) {
  const boxes = blocks.map((b) => b.querySelector('.sketch__box'))
  const contents = blocks.map((b) => b.querySelector('.sketch__content'))
  const cursors = swarm.cursors
  const n = cursors.length
  const tl = gsap.timeline()

  // 1) Se dibujan los bocetos.
  tl.fromTo(
    boxes,
    { autoAlpha: 0, scaleX: 0 },
    { autoAlpha: 1, scaleX: 1, transformOrigin: 'left center', duration: 0.4, ease: 'power2.out', stagger: 0.07 },
  )

  // 2) Cada bloque: vuelan dos agentes, "click", y aparece el contenido.
  blocks.forEach((block, i) => {
    const at = 0.5 + i * 0.24
    const helpers = n ? [cursors[(i * 2) % n], cursors[(i * 2 + 1) % n]] : []

    helpers.forEach((c, k) => {
      tl.to(
        c,
        {
          // Valor función: GSAP lo evalúa al arrancar el vuelo (los tipos no lo contemplan).
          motionPath: (() => {
            const r = block.getBoundingClientRect()
            // Nunca fuera de pantalla, aunque el bloque todavía no se vea entero.
            const clampY = gsap.utils.clamp(40, window.innerHeight - 40)
            const target = {
              x: r.left + r.width * gsap.utils.random(0.15, 0.85),
              y: clampY(r.top + Math.min(r.height, window.innerHeight) * gsap.utils.random(0.25, 0.8)),
            }
            const via = {
              x: target.x + gsap.utils.random(-140, 140),
              y: target.y + gsap.utils.random(-120, 120),
            }
            return { path: [via, target], curviness: 1.2 }
          }) as unknown as gsap.TweenVars['motionPath'],
          duration: 0.5,
          ease: 'power2.inOut',
        },
        at + k * 0.06,
      )
    })
    if (helpers.length) {
      tl.to(helpers, { scale: 0.8, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at + 0.52)
    }
    tl.to(boxes[i], { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }, at + 0.6)
    tl.fromTo(contents[i], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, at + 0.6)
  })

  return tl
}
