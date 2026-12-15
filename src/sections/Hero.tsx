import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { hero } from '../config/about'
import { useReducedMotion } from '../hooks/useReducedMotion'
import '../styles/hero.css'

type View = 'centro' | 'izquierda' | 'derecha' | 'arriba' | 'abajo'

/** Orden de apilado: centro abajo (siempre opaca), el resto encima. */
const VIEWS: View[] = ['centro', 'izquierda', 'derecha', 'arriba', 'abajo']
/** Tamaño común de los WebP (scripts/optimize-personaje.mjs). */
const IMG_W = 1400
const IMG_H = 788
const ALT =
  'Personaje 3D de felpa de Alejandro, de pelo oscuro y remera negra, que sigue con la mirada al cursor'

/** Suavizado del seguimiento (s). */
const FOLLOW = 0.35
/** Quieto este tiempo (ms) → respiración. */
const IDLE_MS = 2000
/** Después de soltar el dedo, vuelve el barrido automático (ms). */
const SWEEP_RESUME_MS = 1500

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

/**
 * Opacidades de capas apiladas que reproducen exactamente la mezcla Σ peso·imagen.
 * Con opacidades "sueltas" que suman 1, las capas se componen una sobre otra y el
 * fondo se transparenta. Acá la de abajo va opaca y cada capa k usa
 * peso_k / (suma de pesos de las capas 1..k).
 */
function layerOpacities(weights: number[]): number[] {
  let acc = 0
  return weights.map((w, i) => {
    acc += w
    if (i === 0) return 1
    return acc > 0 ? w / acc : 0
  })
}

export default function Hero() {
  const reduced = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const figureRef = useRef<HTMLDivElement>(null)
  const imgRefs = useRef<(HTMLImageElement | null)[]>([])

  useEffect(() => {
    const section = sectionRef.current
    const figure = figureRef.current
    const imgs = imgRefs.current
    if (!section || !figure || imgs.some((img) => !img)) return

    if (reduced) {
      // Imagen central fija, sin seguimiento.
      imgs.forEach((img, i) => gsap.set(img, { opacity: i === 0 ? 1 : 0 }))
      return
    }

    const setOpacity = imgs.map((img) => gsap.quickSetter(img, 'opacity') as (v: number) => void)
    const look = { x: 0, y: 0 }
    const render = () => {
      const w = viewWeights(look.x, look.y)
      layerOpacities(VIEWS.map((v) => w[v])).forEach((o, i) => setOpacity[i](o))
    }
    const toX = gsap.quickTo(look, 'x', { duration: FOLLOW, ease: 'power3.out', onUpdate: render })
    const toY = gsap.quickTo(look, 'y', { duration: FOLLOW, ease: 'power3.out', onUpdate: render })
    render()

    /** Lleva la mirada al punto (en px de pantalla), normalizado respecto del centro. */
    const aimAt = (clientX: number, clientY: number) => {
      const r = section.getBoundingClientRect()
      toX(clamp((clientX - (r.left + r.width / 2)) / (r.width / 2)))
      toY(clamp((clientY - (r.top + r.height / 2)) / (r.height / 2)))
    }

    // ---- Respiración cuando no hay interacción (solo transform).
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
        breath = gsap.to(figure, {
          scale: 1.012,
          y: -4,
          duration: 1.8,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
        })
      }, IDLE_MS)
    }

    // ---- Barrido automático en pantallas táctiles (sin cursor).
    const touchOnly = window.matchMedia('(hover: none)').matches
    const sweep = { x: 0 }
    let sweepTween: gsap.core.Tween | null = null
    let resumeTimer = 0
    const startSweep = () => {
      if (!touchOnly || sweepTween) return
      sweepTween = gsap.fromTo(
        sweep,
        { x: -0.85 },
        {
          x: 0.85,
          duration: 2.6,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
          repeatDelay: 0.8,
          onUpdate: () => {
            toX(sweep.x)
            toY(0)
          },
        },
      )
    }
    const stopSweep = () => {
      sweepTween?.kill()
      sweepTween = null
      window.clearTimeout(resumeTimer)
    }

    // ---- Entrada: cursor (mouse/lápiz) en toda la ventana; dedo al tocar y arrastrar.
    let touching = false
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        if (!touching) return
      } else {
        // Hay mouse o lápiz (p. ej. tablet con mouse): manda el cursor, sin barrido.
        stopSweep()
      }
      aimAt(e.clientX, e.clientY)
      armIdle()
    }
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return
      touching = true
      stopSweep()
      aimAt(e.clientX, e.clientY)
      armIdle()
    }
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return
      touching = false
      armIdle()
      if (touchOnly) resumeTimer = window.setTimeout(startSweep, SWEEP_RESUME_MS)
    }
    // El mouse sale de la ventana: vuelve a mirar al frente.
    const onMouseOut = (e: MouseEvent) => {
      if (e.relatedTarget) return
      toX(0)
      toY(0)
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
      gsap.killTweensOf([look, sweep, figure])
      gsap.set(figure, { scale: 1, y: 0 })
    }
  }, [reduced])

  return (
    <section ref={sectionRef} className="hero" aria-label="Presentación">
      <div ref={figureRef} className="hero__figure">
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

      <div className="hero__intro">
        <h1 className="hero__name">{hero.name}</h1>
        <p className="hero__role">{hero.role}</p>
      </div>

      <p className="hero__line">{hero.line}</p>
    </section>
  )
}
