import { useRef, useState } from 'react'
import { gsap } from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { useGSAP } from '@gsap/react'
import { AgentCursor } from '../components/AgentCursor'
import { Volume2, VolumeX } from 'lucide-react'
import { AGENTS } from '../config/agents'
import { useT } from '../i18n/strings'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { introStore, useIntroDone } from '../hooks/useIntroStore'
import { swarm } from '../lib/swarm'
import { sound } from '../lib/sound'
import '../styles/intro.css'

gsap.registerPlugin(useGSAP, MotionPathPlugin)

/** Los 14 agentes en todas las pantallas: cada uno tiene su ficha en los créditos.
 * En celular no saturan porque, ociosos, se ocultan. */
const COUNT_DESKTOP = 14
const COUNT_MOBILE = 14

/** La flecha del SVG apunta hacia arriba a la izquierda (-135°). */
const ARROW_BASE_DEG = -135

/**
 * Intro: capa fija sobre la página. Un telón oscuro con el logo y el enjambre de cursores.
 * Arranca con una pantalla de entrada ("con sonido" / "sin sonido"): ese click es el gesto
 * que el navegador exige para habilitar el audio, así la intro ya suena desde el principio.
 * Al terminar, el telón se va y los cursores quedan registrados en `swarm`
 * para que el hero los use para construirse.
 */
export default function Intro() {
  const t = useT()
  const reduced = useReducedMotion()
  const introDone = useIntroDone()
  const rootRef = useRef<HTMLDivElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const skippedRef = useRef(false)
  // Con la intro ya terminada (recarga en caliente) no hay pantalla de entrada.
  const [started, setStarted] = useState(() => introStore.get())
  const [count] = useState(() =>
    window.matchMedia('(max-width: 640px)').matches ? COUNT_MOBILE : COUNT_DESKTOP,
  )

  useGSAP(
    () => {
      const root = rootRef.current
      if (!root) return
      const cursors = gsap.utils.toArray<HTMLElement>('.agent-cursor', root)
      const arrows = gsap.utils.toArray<SVGElement>('.agent-cursor__arrow', root)
      const unregister = swarm.register(cursors, arrows)
      const curtain = root.querySelector('.intro__curtain')
      const logo = root.querySelector('.intro__logo')
      const finish = () => introStore.setDone(true, skippedRef.current)

      // Esperando la pantalla de entrada: los cursores quietos y ocultos.
      if (!started) {
        gsap.set(cursors, { autoAlpha: 0 })
        return unregister
      }

      // Recarga en caliente con la intro ya terminada: nada que animar.
      if (introStore.get()) {
        gsap.set(curtain, { autoAlpha: 0 })
        return unregister
      }

      // Movimiento reducido: sin enjambre, el logo aparece y se va con fades.
      if (reduced) {
        gsap.set(cursors, { autoAlpha: 0 })
        tlRef.current = gsap
          .timeline({ onComplete: finish })
          .fromTo(logo, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power1.out' })
          .to(curtain, { autoAlpha: 0, duration: 0.5, ease: 'power1.inOut' }, '+=0.5')
        return unregister
      }

      const W = window.innerWidth
      const H = window.innerHeight
      const randX = () => gsap.utils.random(0.06, 0.94) * W
      const randY = () => gsap.utils.random(0.08, 0.92) * H

      // Centro y tamaño reales del logo (antes de achicarlo para la entrada).
      const word = root.querySelector('.intro__logo-word') ?? logo
      const box = word?.getBoundingClientRect()
      const cx = box ? box.left + box.width / 2 : W / 2
      const cy = box ? box.top + box.height / 2 : H / 2
      const lw = box?.width ?? 200
      const lh = box?.height ?? 100

      const angles = cursors.map((_, i) => (i / cursors.length) * Math.PI * 2 - Math.PI / 2)
      // Elipses alrededor del logo: llegada (amplia) y "click" (pegada al borde, sin taparlo).
      // El robot cuelga a la derecha y abajo de la punta: del lado izquierdo y de arriba se dejan más lejos.
      const ring = (a: number, gapX: number, gapY: number) => {
        const cos = Math.cos(a)
        const sin = Math.sin(a)
        return {
          x: cx + cos * (lw / 2 + gapX + (cos < 0 ? 46 : 0)),
          y: cy + sin * (lh / 2 + gapY + (sin < 0 ? 30 : 0)),
        }
      }
      const far = (a: number) => ring(a, Math.min(W, H) * 0.2, Math.min(W, H) * 0.14)
      const near = (a: number) => ring(a, 26, 18)
      /** Rotación para que la punta de la flecha mire al centro. */
      const aimDeg = (a: number) => ((a + Math.PI) * 180) / Math.PI - ARROW_BASE_DEG

      gsap.set(logo, { opacity: 0, scale: 0.6 })
      const tl = gsap.timeline({ onComplete: finish })

      // 1) Entran volando desde fuera de pantalla por caminos curvos al anillo.
      cursors.forEach((c, i) => {
        const a = angles[i]
        const out = gsap.utils.random(0, Math.PI * 2)
        const dist = Math.max(W, H) * 0.75
        const end = far(a)
        const at = gsap.utils.random(0, 0.4)
        const dur = gsap.utils.random(1.4, 1.9)

        gsap.set(c, { x: cx + Math.cos(out) * dist, y: cy + Math.sin(out) * dist, autoAlpha: 1 })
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
        if (i % 3 === 0) tl.call(sound.whoosh, [], at + 0.2)
      })

      // 2) Se juntan alrededor del centro y hacen "click" a la vez: aparece el logo.
      tl.addLabel('gather', '+=0.1')
      tl.to(
        cursors,
        {
          x: (i: number) => near(angles[i]).x,
          y: (i: number) => near(angles[i]).y,
          duration: 0.45,
          ease: 'power3.in',
        },
        'gather',
      )
      tl.to(cursors, { scale: 0.8, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' })
      tl.to(logo, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(2.2)' }, '<')
      tl.call(sound.logo, [], '<')

      // 3) Se dispersan y el telón se abre: empieza la obra.
      tl.to(cursors, { x: randX, y: randY, duration: 0.9, ease: 'power3.out', stagger: 0.02 }, '+=0.35')
      tl.call(sound.whoosh, [], '<')
      tl.to(arrows, { rotation: () => gsap.utils.random(-14, 14), duration: 0.6, ease: 'power2.out' }, '<')
      tl.to(logo, { opacity: 0, scale: 0.85, duration: 0.4, ease: 'power2.in' }, '<0.2')
      tl.to(curtain, { autoAlpha: 0, duration: 0.5, ease: 'power1.inOut' }, '<0.2')

      tlRef.current = tl
      return unregister
    },
    { scope: rootRef, dependencies: [reduced, count, started] },
  )

  /** Pantalla de entrada: el click habilita (o no) el sonido y arranca la intro. */
  const enter = (withSound: boolean) => {
    sound.set(withSound)
    sound.stage(0) // arranca la música (si hay sonido): solo el colchón grave
    setStarted(true)
  }

  /** "Saltar intro": lleva la animación a su estado final; lo que sigue aparece ya armado. */
  const skip = () => {
    skippedRef.current = true
    sound.hush(400) // saltar dispara todo junto: que no suene
    tlRef.current?.progress(1)
  }

  return (
    <div ref={rootRef} className={introDone ? 'intro is-done' : started ? 'intro' : 'intro is-gated'}>
      <div className="intro__curtain" aria-hidden="true">
        <div className="intro__logo">
          <span className="intro__logo-word">alfx</span>
          <span className="intro__logo-dot">.</span>
        </div>
      </div>

      <div className="intro__swarm">
        {AGENTS.slice(0, count).map((agent) => (
          <AgentCursor key={agent.name.es} agent={agent} />
        ))}
      </div>

      {!started && (
        <div className="intro__gate" role="dialog" aria-labelledby="intro-gate-title">
          <p className="intro__gate-kicker">{t.gate.kicker}</p>
          <h2 id="intro-gate-title" className="intro__gate-title">
            {t.gate.title}
            <span className="intro__gate-dot">.</span>
          </h2>
          <div className="intro__gate-actions">
            {/* oxlint-disable-next-line jsx-a11y/no-autofocus -- es la única acción posible en este momento */}
            <button type="button" className="intro__gate-btn intro__gate-btn--primary" onClick={() => enter(true)} autoFocus>
              <Volume2 size={18} aria-hidden="true" /> {t.gate.withSound}
            </button>
            <button type="button" className="intro__gate-btn" onClick={() => enter(false)}>
              <VolumeX size={18} aria-hidden="true" /> {t.gate.noSound}
            </button>
          </div>
          <p className="intro__gate-hint">{t.gate.hint}</p>
        </div>
      )}

      {started && !introDone && (
        <button type="button" className="intro__skip" onClick={skip}>
          {t.gate.skip}
        </button>
      )}
    </div>
  )
}
