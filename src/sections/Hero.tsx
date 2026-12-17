import { useRef } from 'react'
import { gsap } from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { useGSAP } from '@gsap/react'
import { Sketch } from '../components/Sketch'
import { contacts } from '../config/contacts'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { introStore, useIntroDone } from '../hooks/useIntroStore'
import { swarm } from '../lib/swarm'
import '../styles/sketch.css'
import '../styles/hero.css'

gsap.registerPlugin(useGSAP, MotionPathPlugin)

/**
 * Hero en "modo boceto": al terminar la intro se dibujan los wireframes y los cursores
 * del enjambre los visitan uno por uno; con cada "click" el boceto se cambia por el contenido real.
 */
export default function Hero() {
  const reduced = useReducedMotion()
  const introDone = useIntroDone()
  const rootRef = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = rootRef.current
      if (!root || !introDone) return

      const blocks = gsap.utils
        .toArray<HTMLElement>('.sketch', root)
        .sort((a, b) => Number(a.dataset.step) - Number(b.dataset.step))
      const boxes = blocks.map((b) => b.querySelector('.sketch__box'))
      const contents = blocks.map((b) => b.querySelector('.sketch__content'))

      // Movimiento reducido: el contenido aparece con un fade, sin bocetos ni cursores.
      if (reduced) {
        gsap.to(contents, { autoAlpha: 1, duration: 0.6, ease: 'power1.out' })
        return
      }

      // Intro saltada: todo armado al instante y los cursores a deambular.
      if (introStore.wasSkipped()) {
        gsap.set(contents, { autoAlpha: 1 })
        swarm.wander()
        return () => swarm.stop()
      }

      swarm.stop()
      const cursors = swarm.cursors
      const n = cursors.length
      const tl = gsap.timeline({ onComplete: () => swarm.wander() })

      // 1) Se dibujan todos los bocetos, de izquierda a derecha.
      tl.fromTo(
        boxes,
        { autoAlpha: 0, scaleX: 0 },
        { autoAlpha: 1, scaleX: 1, transformOrigin: 'left center', duration: 0.4, ease: 'power2.out', stagger: 0.07 },
      )

      // 2) Dos agentes visitan cada bloque, hacen click y aparece el contenido real.
      blocks.forEach((block, i) => {
        const r = block.getBoundingClientRect()
        const at = 0.5 + i * 0.24
        const helpers = n ? [cursors[(i * 2) % n], cursors[(i * 2 + 1) % n]] : []

        helpers.forEach((c, k) => {
          const target = {
            x: r.left + r.width * gsap.utils.random(0.15, 0.85),
            y: r.top + r.height * gsap.utils.random(0.25, 0.8),
          }
          const via = { x: target.x + gsap.utils.random(-140, 140), y: target.y + gsap.utils.random(-120, 120) }
          tl.to(
            c,
            { motionPath: { path: [via, target], curviness: 1.2 }, duration: 0.5, ease: 'power2.inOut' },
            at + k * 0.06,
          )
        })
        if (helpers.length) {
          tl.to(helpers, { scale: 0.8, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at + 0.52)
        }
        tl.to(boxes[i], { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }, at + 0.6)
        tl.fromTo(
          contents[i],
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' },
          at + 0.6,
        )
      })

      return () => swarm.stop()
    },
    { scope: rootRef, dependencies: [introDone, reduced] },
  )

  return (
    <section ref={rootRef} className="hero" aria-label="Presentación">
      <header className="hero__nav">
        <Sketch label="logo" step={0}>
          <span className="hero__logo">
            alfx<span className="hero__logo-dot">.</span>
          </span>
        </Sketch>
        <Sketch label="contacto" step={1}>
          <a className="hero__nav-link" href={contacts.whatsapp} target="_blank" rel="noopener noreferrer">
            Contacto
          </a>
        </Sketch>
      </header>

      <Sketch label="titular xl" step={2} className="hero__word">
        <span aria-hidden="true">PORTFOLIO</span>
      </Sketch>

      <Sketch label="imagen" step={3} className="hero__photo" image>
        <picture>
          <source srcSet={`${import.meta.env.BASE_URL}assets/foto/alejandro.webp`} type="image/webp" />
          <img
            src={`${import.meta.env.BASE_URL}assets/foto/alejandro.png`}
            alt="Alejandro, desarrollador full-stack y mobile"
            width={1086}
            height={1448}
            fetchPriority="high"
          />
        </picture>
      </Sketch>

      <div className="hero__text">
        <Sketch label="etiqueta" step={4}>
          <p className="hero__eyebrow">Desarrollador Full-Stack &amp; Mobile</p>
        </Sketch>
        <Sketch label="título" step={5}>
          <h1 className="hero__title">
            Hola, soy{' '}
            <span className="hero__name">
              Alejandro<span className="hero__logo-dot">.</span>
            </span>
          </h1>
        </Sketch>
        <Sketch label="párrafo" step={6}>
          <p className="hero__lead">
            Construyo apps y sistemas web para comercios y comunidades locales. Hoy desarrollo{' '}
            <strong>Unidas Market</strong>, un marketplace hiperlocal para Colonias Unidas, Chaco.
          </p>
        </Sketch>
        <Sketch label="botones" step={7}>
          <div className="hero__ctas">
            <a className="hero__btn hero__btn--primary" href={contacts.whatsapp} target="_blank" rel="noopener noreferrer">
              Escribime por WhatsApp
            </a>
            <a className="hero__btn" href={contacts.github} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </div>
        </Sketch>
        <Sketch label="meta" step={8}>
          <p className="hero__meta">Chaco, Argentina · React Native · Expo · Supabase</p>
        </Sketch>
      </div>
    </section>
  )
}
