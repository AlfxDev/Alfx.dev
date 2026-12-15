import { useEffect, useRef, type RefObject } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { about } from '../config/about'
import { FelpaFigure } from '../components/Felpa'
import { introStore, useFelpaReady } from '../hooks/useIntroStore'
import '../styles/about.css'

gsap.registerPlugin(ScrollTrigger)

/** Largo del tramo fijado (en % del alto de pantalla). */
const PIN_LENGTH = '+=250%'
/** Brillo mínimo de la lámpara al final: solo un resplandor. */
const LAMP_MIN = 0.12
/** Progreso del scroll en el que la felpa pasa a señalar. */
const POSE_AT = 0.16

/** Textos de "Quién soy". `itemRef` registra cada bloque para animarlo. */
function AboutText({ itemRef }: { itemRef?: (el: HTMLElement | null, i: number) => void }) {
  return (
    <div className="about__text">
      <div className="about__item" ref={(el) => itemRef?.(el, 0)}>
        <h1 className="about__name">{about.name}</h1>
        <p className="about__handle">{about.handle}</p>
      </div>
      {about.lines.map((line, i) => (
        <p key={line} className="about__item about__line" ref={(el) => itemRef?.(el, i + 1)}>
          {line}
        </p>
      ))}
    </div>
  )
}

/**
 * Escena con scroll: fija el escenario de la intro (lámpara, cono, charco y felpa son
 * los mismos nodos) y con scrub atenúa la luz, corre a la felpa al costado señalando y
 * hace entrar los textos uno por uno. Solo transform, opacity y --lamp (→ opacity).
 */
export function AboutScene({ stageRef }: { stageRef: RefObject<HTMLDivElement | null> }) {
  const felpaReady = useFelpaReady()
  const items = useRef<HTMLElement[]>([])

  useEffect(() => {
    const stage = stageRef.current
    if (!felpaReady || !stage) return
    // Nodos de la intro y de la felpa: se animan en su lugar, sin recomponer la escena.
    const scene = stage.querySelector<HTMLElement>('.intro')
    const walker = stage.querySelector<HTMLElement>('.felpa__walker')
    if (!scene || !walker) return

    const ctx = gsap.context(() => {
      const cssNumber = (name: string) =>
        parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name))

      gsap.set(walker, { transformOrigin: '50% 100%' })

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: stage,
          start: 'top top',
          end: PIN_LENGTH,
          pin: true,
          scrub: 0.5,
          invalidateOnRefresh: true,
          onUpdate: (self) => introStore.setScrollPose(self.progress >= POSE_AT ? 'senalando' : null),
        },
      })

      // 1. La luz se atenúa de a poco hasta quedar casi a oscuras.
      tl.fromTo(scene, { '--lamp': 1 }, { '--lamp': LAMP_MIN, duration: 0.42, ease: 'power1.in' }, 0)

      // 2. La felpa pasa al costado (y en celular se achica). La posición final sale de
      //    variables CSS (about.css): el centro de la felpa en el walker es su offsetLeft,
      //    porque el walker se centra con un -50% de su ancho.
      tl.fromTo(
        walker,
        { x: 0, scale: 1 },
        {
          x: () => (cssNumber('--about-felpa-x') / 100) * window.innerWidth - walker.offsetLeft,
          scale: () => cssNumber('--about-felpa-scale'),
          duration: 0.26,
          ease: 'power1.inOut',
        },
        0.18,
      )

      // 3. Los textos entran uno por uno.
      items.current.forEach((el, i) => {
        tl.fromTo(el, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.1, ease: 'power1.out' }, 0.44 + i * 0.12)
      })

      // Tramo final quieto con todo visible.
      tl.to({}, { duration: 0.08 }, 0.92)
    }, stage)

    return () => {
      ctx.revert()
      introStore.setScrollPose(null)
    }
  }, [felpaReady, stageRef])

  return (
    <div className="about about--scene" aria-label="Quién soy" role="region">
      <AboutText
        itemRef={(el, i) => {
          if (el) items.current[i] = el
        }}
      />
    </div>
  )
}

/** Versión sin movimiento (prefers-reduced-motion): estática, con todo visible. */
export function AboutStatic() {
  return (
    <section className="about about--static" aria-label="Quién soy">
      <div className="about__felpa">
        <FelpaFigure pose="senalando" />
      </div>
      <AboutText />
    </section>
  )
}
