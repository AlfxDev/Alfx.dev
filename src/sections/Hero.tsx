import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { hero } from '../config/about'
import { useReducedMotion } from '../hooks/useReducedMotion'
import '../styles/hero.css'

type View = 'centro' | 'izquierda' | 'derecha' | 'arriba' | 'abajo'

const VIEWS: View[] = ['centro', 'izquierda', 'derecha', 'arriba', 'abajo']
/** Tamaño común de los WebP (scripts/optimize-personaje.mjs). */
const IMG_W = 1400
const IMG_H = 788
const ALT =
  'Personaje 3D de felpa de Alejandro, de pelo oscuro y remera negra, que sigue con la mirada al cursor'

/** Fundido entre vistas (s). Solo opacity. */
const FADE = 0.11
/** Empujón al cambiar de vista: px y grados hacia donde gira la mirada; vuelve a 0 en KICK_BACK s. */
const KICK_X = 6
const KICK_ROT = 1
const KICK_IN = 0.06
const KICK_BACK = 0.25
/** La vista solo cambia si la candidata supera a la actual por este margen de peso. */
const HYSTERESIS = 0.12
/** Quieto este tiempo (ms) → respiración. */
const IDLE_MS = 2000
/** Celular sin dedo: secuencia de vistas y tiempo en cada una (s). */
const SWEEP: View[] = ['derecha', 'centro', 'izquierda', 'centro']
const SWEEP_HOLD = 1.8
/** Después de soltar el dedo, vuelve la secuencia automática (s). */
const SWEEP_RESUME = 1.5
/**
 * Desplazamiento del dedo (px) que equivale a mirar del todo hacia un lado / arriba-abajo.
 * El vertical es corto a propósito: con touch-action pan-y, el navegador toma el gesto
 * vertical para el scroll a los ~15 px (pointercancel). Con 14 px, arriba/abajo ganan
 * con ~8 px de recorrido, antes de que empiece el scroll; al cancelar, la vista queda.
 */
const DRAG_X = 120
const DRAG_Y = 14

/** Posición horizontal de cada vista: define el sentido del empujón. */
const VIEW_X: Record<View, number> = { izquierda: -1, centro: 0, arriba: 0, abajo: 0, derecha: 1 }

const clamp = (v: number) => Math.max(-1, Math.min(1, v))

/**
 * Peso de cada vista para el vector (x, y) en [-1, 1] (y < 0 = arriba).
 * La dirección del cursor se lleva la parte proporcional a cuánto se aleja del
 * centro; lo que falta hasta 1 queda en la vista central. Siempre suman 1.
 */
function viewWeights(x: number, y: number): Record<View, number> {
  const raw: Record<View, number> = {
    izquierda: Math.max(0, -x),
    derecha: Math.max(0, x),
    arriba: Math.max(0, -y),
    abajo: Math.max(0, y),
    centro: Math.max(0, 1 - (Math.abs(x) + Math.abs(y))),
  }
  const total = VIEWS.reduce((sum, v) => sum + raw[v], 0) || 1
  for (const v of VIEWS) raw[v] /= total
  return raw
}

export default function Hero() {
  const reduced = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const figureRef = useRef<HTMLDivElement>(null)
  const turnRef = useRef<HTMLDivElement>(null)
  const imgRefs = useRef<(HTMLImageElement | null)[]>([])

  useEffect(() => {
    const section = sectionRef.current
    const figure = figureRef.current
    const turn = turnRef.current
    const imgs = imgRefs.current
    if (!section || !figure || !turn || imgs.some((img) => !img)) return
    const views = imgs as HTMLImageElement[]

    // Una sola vista visible: arranca la central.
    let current = 0
    views.forEach((img, i) => gsap.set(img, { opacity: i === current ? 1 : 0, zIndex: i === current ? 1 : 0 }))
    if (reduced) return

    // ---- Cambio de vista: fundido corto + empujón hacia donde gira la mirada.
    let fade: gsap.core.Tween | null = null
    let kick: gsap.core.Timeline | null = null
    let z = 1
    const show = (next: number) => {
      if (next === current) return
      // Si había un fundido en curso, se completa: nunca más de dos vistas visibles.
      fade?.progress(1)
      const prev = current
      current = next
      const incoming = views[next]
      const outgoing = views[prev]
      z += 1
      gsap.set(incoming, { zIndex: z })
      fade = gsap.fromTo(
        incoming,
        { opacity: 0 },
        {
          opacity: 1,
          duration: FADE,
          ease: 'none',
          onComplete: () => {
            gsap.set(outgoing, { opacity: 0 })
            fade = null
          },
        },
      )
      const dir = Math.sign(VIEW_X[VIEWS[next]] - VIEW_X[VIEWS[prev]])
      if (dir !== 0) {
        kick?.kill()
        kick = gsap
          .timeline()
          .to(turn, { x: KICK_X * dir, rotation: KICK_ROT * dir, duration: KICK_IN, ease: 'power2.out' })
          .to(turn, { x: 0, rotation: 0, duration: KICK_BACK, ease: 'power2.out' })
      }
    }

    /** Elige la vista dominante para el vector, con histéresis. */
    const aim = (x: number, y: number) => {
      const w = viewWeights(x, y)
      let best = current
      VIEWS.forEach((v, i) => {
        if (w[v] > w[VIEWS[best]]) best = i
      })
      if (best !== current && w[VIEWS[best]] - w[VIEWS[current]] > HYSTERESIS) show(best)
    }

    // ---- Respiración cuando no hay interacción (solo transform, en la figura).
    let breath: gsap.core.Tween | null = null
    let idleTimer = 0
    const stopBreath = () => {
      if (!breath) return
      breath.kill()
      breath = null
      gsap.to(figure, { scale: 1, y: 0, duration: 0.3, ease: 'power2.out', overwrite: 'auto' })
    }
    const armIdle = () => {
      stopBreath()
      window.clearTimeout(idleTimer)
      idleTimer = window.setTimeout(() => {
        breath = gsap.to(figure, { scale: 1.012, y: -4, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1 })
      }, IDLE_MS)
    }

    // ---- Celular sin dedo: secuencia fija de vistas.
    const touchOnly = window.matchMedia('(hover: none)').matches
    let sweepCall: gsap.core.Tween | null = null
    let sweepStep = 0
    const sweepNext = () => {
      show(VIEWS.indexOf(SWEEP[sweepStep % SWEEP.length]))
      sweepStep += 1
      sweepCall = gsap.delayedCall(SWEEP_HOLD, sweepNext)
    }
    const startSweep = (delay = SWEEP_HOLD) => {
      if (!touchOnly || sweepCall) return
      sweepCall = gsap.delayedCall(delay, sweepNext)
    }
    const stopSweep = () => {
      sweepCall?.kill()
      sweepCall = null
    }

    // ---- Entrada.
    let touching = false
    let startX = 0
    let startY = 0
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        if (!touching) return
        // Dedo: cuenta el desplazamiento desde donde tocó (horizontal y vertical corto).
        aim(clamp((e.clientX - startX) / DRAG_X), clamp((e.clientY - startY) / DRAG_Y))
      } else {
        // Mouse o lápiz: posición respecto del centro. Si es un táctil con mouse, manda el mouse.
        stopSweep()
        const r = section.getBoundingClientRect()
        aim(
          clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2)),
          clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2)),
        )
      }
      armIdle()
    }
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return
      touching = true
      startX = e.clientX
      startY = e.clientY
      stopSweep()
      armIdle()
    }
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' || !touching) return
      touching = false
      armIdle()
      startSweep(SWEEP_RESUME)
    }
    // El mouse sale de la ventana: vuelve a mirar al frente.
    const onMouseOut = (e: MouseEvent) => {
      if (!e.relatedTarget) aim(0, 0)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    section.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    document.addEventListener('mouseout', onMouseOut)
    section.classList.add('is-tracking')
    startSweep()
    armIdle()

    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      section.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      document.removeEventListener('mouseout', onMouseOut)
      section.classList.remove('is-tracking')
      window.clearTimeout(idleTimer)
      stopSweep()
      breath?.kill()
      fade?.kill()
      kick?.kill()
      gsap.killTweensOf([figure, turn, ...views])
      gsap.set([figure, turn], { clearProps: 'transform' })
    }
  }, [reduced])

  return (
    <section ref={sectionRef} className="hero" aria-label="Presentación">
      <div ref={figureRef} className="hero__figure">
        <div ref={turnRef} className="hero__turn">
          {VIEWS.map((view, i) => (
            <img
              key={view}
              ref={(el) => {
                imgRefs.current[i] = el
              }}
              className={`hero__view hero__view--${view}`}
              src={`/assets/personaje/web/${view}.webp`}
              width={IMG_W}
              height={IMG_H}
              alt={i === 0 ? ALT : ''}
              aria-hidden={i === 0 ? undefined : true}
              decoding="async"
              loading="eager"
              fetchPriority={i === 0 ? 'high' : 'auto'}
              draggable={false}
            />
          ))}
        </div>
      </div>

      <div className="hero__copy">
        <div className="hero__intro">
          <h1 className="hero__name">{hero.name}</h1>
          <p className="hero__role">{hero.role}</p>
        </div>
        <p className="hero__line">{hero.line}</p>
      </div>
    </section>
  )
}
