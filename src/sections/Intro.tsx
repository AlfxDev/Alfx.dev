import { useCallback, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { PendantLamp } from '../components/PendantLamp'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useElectricAudio } from '../hooks/useElectricAudio'
import { introStore, useIntroDone } from '../hooks/useIntroStore'
import '../styles/intro.css'

/** Clicks necesarios para encender la lámpara (con reduced motion alcanza con uno). */
const CLICKS_TO_LIGHT = 4
/** Medio período del péndulo (s). */
const HALF_SWING = 0.62

export default function Intro() {
  const reduced = useReducedMotion()
  const introDone = useIntroDone()
  const { sound, muted, toggleMute } = useElectricAudio()
  const [clicks, setClicks] = useState(0)

  /** La sección guarda --lamp (0 a 1): todo el brillo de la escena sale de ahí. */
  const sceneRef = useRef<HTMLElement>(null)
  /** Péndulo (empujones) y tirones: dos rotaciones anidadas con el mismo pivote. */
  const swingRef = useRef<HTMLDivElement>(null)
  const joltRef = useRef<HTMLDivElement>(null)
  const poolRef = useRef<HTMLDivElement>(null)

  const clicksRef = useRef(0)
  const onRef = useRef(introStore.get())
  const activeRef = useRef<gsap.core.Timeline | null>(null)
  const idleRef = useRef<gsap.core.Tween | null>(null)
  const swingTlRef = useRef<gsap.core.Timeline | null>(null)
  const poolDropRef = useRef(0)
  const poolSetXRef = useRef<((value: number) => void) | null>(null)

  /** El charco de luz sigue al péndulo (solo transform). */
  const syncPool = useCallback(() => {
    const deg =
      (gsap.getProperty(swingRef.current, 'rotation') as number) +
      (gsap.getProperty(joltRef.current, 'rotation') as number)
    poolSetXRef.current?.(-Math.tan((deg * Math.PI) / 180) * poolDropRef.current)
  }, [])

  /** Tirón corto que acompaña un chispazo. */
  const jolt = useCallback(
    (intensity: number) => {
      const el = joltRef.current
      const a = gsap.utils.random(0.3, 0.7) * intensity * (Math.random() < 0.5 ? -1 : 1)
      gsap.killTweensOf(el)
      gsap
        .timeline({ onUpdate: syncPool })
        .to(el, { rotation: a, duration: 0.06, ease: 'power2.out' })
        .to(el, { rotation: 0, duration: 0.45, ease: 'elastic.out(1, 0.4)' })
    },
    [syncPool],
  )

  /** Ráfaga de cortocircuito: tramos cortos con intensidad aleatoria (solo --lamp → opacity). */
  const burst = useCallback(
    (strength: number, steps: number, rest: number) => {
      const scene = sceneRef.current
      const tl = gsap.timeline()
      for (let i = 0; i < steps; i++) {
        const v = Math.random() < 0.3 ? 0 : gsap.utils.random(strength * 0.3, strength)
        tl.call(() => {
          sound.buzz(v)
          if (v > strength * 0.7) sound.crackle(v)
          if (v > strength * 0.6) jolt(v)
        })
        tl.to(scene, { '--lamp': v, duration: gsap.utils.random(0.02, 0.08), ease: 'none' })
        tl.to({}, { duration: gsap.utils.random(0, 0.06) })
      }
      tl.to(scene, { '--lamp': rest, duration: 0.12, ease: 'power1.out' })
      tl.call(() => sound.buzz(rest > 0 ? 0.12 : 0.04))
      return tl
    },
    [sound, jolt],
  )

  /** Balanceo de péndulo por una secuencia de amplitudes (grados) que se va amortiguando. */
  const swing = useCallback(
    (amps: number[], half = HALF_SWING) => {
      swingTlRef.current?.kill()
      const el = swingRef.current
      const tl = gsap.timeline({ onUpdate: syncPool })
      amps.forEach((r, i) => {
        tl.to(el, { rotation: r, duration: i === 0 ? half * 0.6 : half, ease: i === 0 ? 'sine.out' : 'sine.inOut' })
      })
      swingTlRef.current = tl
      return tl
    },
    [syncPool],
  )

  /** Empujón de un click: más fuerte con cada click, alternando el lado. */
  const push = useCallback(
    (n: number) => {
      const a = (1 + n * 1.1) * (n % 2 ? 1 : -1)
      return swing([a, -a * 0.72, a * 0.5, -a * 0.33, a * 0.2, -a * 0.1, 0])
    },
    [swing],
  )

  const finish = useCallback(
    (skipped = false) => {
      sound.sleep()
      introStore.setDone(true, skipped)
    },
    [sound],
  )

  const turnOn = useCallback(
    (instant = false) => {
      if (onRef.current) return
      onRef.current = true
      idleRef.current?.kill()
      activeRef.current?.kill()
      swingTlRef.current?.kill()

      const scene = sceneRef.current
      gsap.killTweensOf([scene, joltRef.current])

      if (instant) {
        sound.stopHum(0.05)
        gsap.set([swingRef.current, joltRef.current], { rotation: 0 })
        syncPool()
        gsap.set(scene, { '--lamp': 1 })
        finish(true)
        return
      }

      if (reduced) {
        sound.click()
        sound.stopHum(0.1)
        gsap.to(scene, { '--lamp': 1, duration: 0.9, ease: 'power1.inOut', onComplete: finish })
        return
      }

      // Último empujón fuerte que se amortigua hasta un vaivén residual de 1° que se apaga.
      const a = 1 + CLICKS_TO_LIGHT * 1.1
      swing([a, -a * 0.6, a * 0.36, -a * 0.2, 1, -0.6, 0.3, -0.1, 0], 0.7)

      const tl = gsap.timeline({ onComplete: finish })
      tl.add(burst(1, 7, 0.1), 0)
      tl.call(() => {
        sound.click()
        sound.stopHum(0.15)
      })
      tl.set(scene, { '--lamp': 0 })
      tl.to({}, { duration: 0.18 })
      tl.to(scene, { '--lamp': 1, duration: 1.6, ease: 'power2.out' })
      activeRef.current = tl
    },
    [burst, swing, syncPool, finish, reduced, sound],
  )

  // Mide la caída del charco respecto del pivote (borde superior) y prepara el setter.
  useEffect(() => {
    const pool = poolRef.current
    if (!pool) return
    poolSetXRef.current = gsap.quickSetter(pool, 'x', 'px') as (value: number) => void
    const measure = () => {
      poolDropRef.current = pool.offsetTop + pool.offsetHeight / 2
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  // Estado inicial + parpadeo de cortocircuito en reposo.
  useEffect(() => {
    const scene = sceneRef.current

    if (onRef.current) {
      gsap.set(scene, { '--lamp': 1 })
      return
    }

    gsap.set(scene, { '--lamp': 0 })
    if (reduced) return

    const scheduleIdle = () => {
      idleRef.current = gsap.delayedCall(gsap.utils.random(0.9, 2.6), () => {
        if (onRef.current) return
        if (!activeRef.current?.isActive()) {
          activeRef.current = burst(0.22 + clicksRef.current * 0.08, gsap.utils.random(3, 7, 1), clicksRef.current * 0.05)
        }
        scheduleIdle()
      })
    }
    scheduleIdle()

    return () => {
      idleRef.current?.kill()
      activeRef.current?.kill()
    }
  }, [burst, reduced])

  // Limpieza del péndulo y los tirones al desmontar.
  useEffect(() => {
    const jolter = joltRef.current
    return () => {
      swingTlRef.current?.kill()
      gsap.killTweensOf(jolter)
    }
  }, [])

  const handleLampClick = () => {
    if (onRef.current) return
    sound.start()
    const n = clicksRef.current + 1
    clicksRef.current = n
    setClicks(n)

    if (reduced || n >= CLICKS_TO_LIGHT) {
      turnOn()
      return
    }

    activeRef.current?.kill()
    activeRef.current = burst(0.45 + n * 0.15, 8 + n * 3, n * 0.05)
    push(n)
  }

  const remaining = Math.max(0, CLICKS_TO_LIGHT - clicks)
  const label = introDone
    ? 'Lámpara encendida'
    : reduced
      ? 'Encender la lámpara'
      : `Encender la lámpara: faltan ${remaining} ${remaining === 1 ? 'click' : 'clicks'}`

  return (
    <section ref={sceneRef} className={introDone ? 'intro is-on' : 'intro'} aria-label="Intro">
      <div className="scene__wall" aria-hidden="true" />
      <div className="scene__floor" aria-hidden="true" />
      <div ref={poolRef} className="scene__pool" aria-hidden="true" />
      <div className="scene__vignette" aria-hidden="true" />

      <div ref={swingRef} className="lamp">
        <div ref={joltRef} className="lamp__jolt">
          <div className="lamp__cable" aria-hidden="true" />
          <div className="lamp__cone" aria-hidden="true">
            <div className="lamp__cone-outer">
              <div className="lamp__cone-shape" />
            </div>
            <div className="lamp__cone-inner" />
          </div>
          <div className="lamp__glow" aria-hidden="true" />
          <div className="lamp__svg">
            <PendantLamp />
          </div>
          <button
            type="button"
            className="lamp__hit"
            onClick={handleLampClick}
            aria-label={label}
            disabled={introDone}
          />
        </div>
      </div>

      {!introDone && (
        <>
          <p className="intro__hint" aria-live="polite">
            {reduced ? 'Tocá la lámpara para encenderla' : 'Tocá la lámpara'}
            {!reduced && (
              <span className="intro__dots" aria-hidden="true">
                {Array.from({ length: CLICKS_TO_LIGHT }, (_, i) => (
                  <span key={i} className={i < clicks ? 'is-filled' : undefined} />
                ))}
              </span>
            )}
          </p>

          <div className="intro__controls">
            <button type="button" className="intro__btn" onClick={toggleMute} aria-pressed={muted}>
              {muted ? 'Activar sonido' : 'Silenciar'}
            </button>
            <button type="button" className="intro__btn" onClick={() => turnOn(true)}>
              Saltar intro
            </button>
          </div>
        </>
      )}
    </section>
  )
}
