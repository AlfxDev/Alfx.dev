import { useRef, useState } from 'react'
import { gsap } from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { useGSAP } from '@gsap/react'
import { AgentCursor } from '../components/AgentCursor'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { introStore, useIntroDone } from '../hooks/useIntroStore'
import '../styles/intro.css'

gsap.registerPlugin(useGSAP, MotionPathPlugin)

/** Menos cursores en pantallas chicas: rinde mejor y no satura. */
const COUNT_DESKTOP = 14
const COUNT_MOBILE = 8
/** Algunos agentes llevan etiqueta con su rol. */
const LABELS = ['diseño', 'código', 'datos', 'deploy']

/** La flecha del SVG apunta hacia arriba a la izquierda (-135°). */
const ARROW_BASE_DEG = -135

export default function Intro() {
  const reduced = useReducedMotion()
  const introDone = useIntroDone()
  const rootRef = useRef<HTMLElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const [count] = useState(() =>
    window.matchMedia('(max-width: 640px)').matches ? COUNT_MOBILE : COUNT_DESKTOP,
  )

  useGSAP(
    (_context, contextSafe) => {
      const root = rootRef.current
      if (!root) return
      const cursors = gsap.utils.toArray<HTMLElement>('.agent-cursor', root)
      const arrows = gsap.utils.toArray<SVGElement>('.agent-cursor__arrow', root)
      const logo = root.querySelector('.intro__logo')
      const W = root.clientWidth
      const H = root.clientHeight
      const cx = W / 2
      const cy = H / 2

      const randX = () => gsap.utils.random(0.06, 0.94) * root.clientWidth
      const randY = () => gsap.utils.random(0.08, 0.92) * root.clientHeight

      /**
       * Estado final: los agentes quedan deambulando despacio.
       * contextSafe: se llama desde onComplete, así sus tweens también se limpian al desmontar.
       */
      const startAmbient = contextSafe!(() => {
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
      })

      // Recarga en caliente con la intro ya terminada: saltar al estado final.
      if (introStore.get()) {
        gsap.set(logo, { opacity: 1, scale: 1 })
        gsap.set(cursors, { x: randX, y: randY, autoAlpha: reduced ? 0 : 1 })
        if (!reduced) startAmbient()
        return
      }

      // Movimiento reducido: sin enjambre, el logo aparece con un fade.
      if (reduced) {
        gsap.set(cursors, { autoAlpha: 0 })
        tlRef.current = gsap
          .timeline({ onComplete: () => introStore.setDone(true) })
          .fromTo(logo, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power1.out' })
        return
      }

      const R = Math.min(W, H) * 0.22 // anillo de llegada
      const r = R * 0.5 // anillo del "click"
      const angles = cursors.map((_, i) => (i / cursors.length) * Math.PI * 2 - Math.PI / 2)
      /** Rotación para que la punta de la flecha mire al centro. */
      const aimDeg = (a: number) => ((a + Math.PI) * 180) / Math.PI - ARROW_BASE_DEG

      gsap.set(logo, { opacity: 0, scale: 0.6 })

      const tl = gsap.timeline({
        onComplete: () => {
          introStore.setDone(true)
          startAmbient()
        },
      })

      // 1) Entran volando desde fuera de pantalla por caminos curvos al anillo.
      cursors.forEach((c, i) => {
        const a = angles[i]
        const out = gsap.utils.random(0, Math.PI * 2)
        const dist = Math.max(W, H) * 0.75
        const start = { x: cx + Math.cos(out) * dist, y: cy + Math.sin(out) * dist }
        const end = { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R }
        const at = gsap.utils.random(0, 0.4)
        const dur = gsap.utils.random(1.4, 1.9)

        gsap.set(c, { x: start.x, y: start.y, autoAlpha: 1 })
        gsap.set(arrows[i], { rotation: gsap.utils.random(-25, 25) })
        tl.to(
          c,
          {
            motionPath: {
              path: [{ x: randX(), y: randY() }, { x: randX(), y: randY() }, end],
              curviness: 1.4,
            },
            duration: dur,
            ease: 'power2.inOut',
          },
          at,
        )
        tl.to(arrows[i], { rotation: aimDeg(a), duration: 0.5, ease: 'power2.out' }, at + dur - 0.5)
      })

      // 2) Se juntan alrededor del centro y hacen "click" a la vez: aparece el logo.
      tl.addLabel('gather', '+=0.1')
      tl.to(
        cursors,
        {
          x: (i: number) => cx + Math.cos(angles[i]) * r,
          y: (i: number) => cy + Math.sin(angles[i]) * r,
          duration: 0.45,
          ease: 'power3.in',
        },
        'gather',
      )
      tl.to(cursors, { scale: 0.8, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' })
      tl.to(logo, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(2.2)' }, '<')

      // 3) Se dispersan por la pantalla.
      tl.to(
        cursors,
        {
          x: randX,
          y: randY,
          duration: 0.9,
          ease: 'power3.out',
          stagger: 0.02,
        },
        '<0.15',
      )
      tl.to(arrows, { rotation: () => gsap.utils.random(-14, 14), duration: 0.6, ease: 'power2.out' }, '<')

      tlRef.current = tl
    },
    { scope: rootRef, dependencies: [reduced, count] },
  )

  /** "Saltar intro": lleva la animación a su estado final al instante. */
  const skip = () => {
    tlRef.current?.progress(1)
  }

  return (
    <section ref={rootRef} className={introDone ? 'intro is-done' : 'intro'} aria-label="Intro">
      <div className="intro__logo">
        <span>alfx</span>
        <span className="intro__logo-dot">.</span>
      </div>

      <div className="intro__swarm">
        {Array.from({ length: count }, (_, i) => (
          <AgentCursor key={i} label={i % 3 === 0 ? LABELS[(i / 3) % LABELS.length] : undefined} />
        ))}
      </div>

      {!introDone && (
        <button type="button" className="intro__skip" onClick={skip}>
          Saltar intro
        </button>
      )}
    </section>
  )
}
