import { useCallback, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { BulbSvg } from '../components/BulbSvg'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useElectricAudio } from '../hooks/useElectricAudio'
import { introStore, useIntroDone } from '../hooks/useIntroStore'
import '../styles/intro.css'

/** Clicks necesarios para encender el foco (con reduced motion alcanza con uno). */
const CLICKS_TO_LIGHT = 4
/** Opacidad del foco apagado: casi invisible. */
const OFF_OPACITY = 0.18

export default function Intro() {
  const reduced = useReducedMotion()
  const introDone = useIntroDone()
  const { sound, muted, toggleMute } = useElectricAudio()
  const [clicks, setClicks] = useState(0)

  const bulbRef = useRef<HTMLButtonElement>(null)
  const baseRef = useRef<HTMLDivElement>(null)
  const litRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)
  const roomRef = useRef<HTMLDivElement>(null)

  const clicksRef = useRef(0)
  const onRef = useRef(introStore.get())
  const activeRef = useRef<gsap.core.Timeline | null>(null)
  const idleRef = useRef<gsap.core.Tween | null>(null)

  /** Ráfaga de cortocircuito: tramos cortos con intensidad aleatoria (solo opacity). */
  const burst = useCallback(
    (strength: number, steps: number, rest: number) => {
      const targets = [litRef.current, glowRef.current]
      const tl = gsap.timeline()
      for (let i = 0; i < steps; i++) {
        const v = Math.random() < 0.3 ? 0 : gsap.utils.random(strength * 0.3, strength)
        tl.call(() => {
          sound.buzz(v)
          if (v > strength * 0.7) sound.crackle(v)
        })
        tl.to(targets, { opacity: v, duration: gsap.utils.random(0.02, 0.08), ease: 'none' })
        tl.to({}, { duration: gsap.utils.random(0, 0.06) })
      }
      tl.to(targets, { opacity: rest, duration: 0.12, ease: 'power1.out' })
      tl.call(() => sound.buzz(rest > 0 ? 0.12 : 0.04))
      return tl
    },
    [sound],
  )

  /** Sacudón corto del foco (solo transform). */
  const shake = useCallback((n: number) => {
    const a = 2 + n * 1.5
    return gsap.to(bulbRef.current, {
      keyframes: {
        x: [0, -a, a * 0.8, -a * 0.5, a * 0.3, 0],
        rotation: [0, -a * 0.4, a * 0.35, -a * 0.2, a * 0.1, 0],
      },
      duration: 0.35,
      ease: 'none',
    })
  }, [])

  const finish = useCallback(() => {
    sound.sleep()
    introStore.setDone(true)
  }, [sound])

  const turnOn = useCallback(
    (instant = false) => {
      if (onRef.current) return
      onRef.current = true
      idleRef.current?.kill()
      activeRef.current?.kill()

      const lit = litRef.current
      const glow = glowRef.current
      const base = baseRef.current
      const room = roomRef.current
      gsap.killTweensOf([bulbRef.current, lit, glow, base, room])

      if (instant) {
        sound.stopHum(0.05)
        gsap.set(bulbRef.current, { x: 0, rotation: 0 })
        gsap.set([lit, glow, base, room], { opacity: 1, scale: 1 })
        finish()
        return
      }

      if (reduced) {
        sound.click()
        sound.stopHum(0.1)
        gsap.to([lit, glow, base, room], { opacity: 1, duration: 0.9, ease: 'power1.inOut', onComplete: finish })
        return
      }

      const tl = gsap.timeline({ onComplete: finish })
      tl.add(burst(1, 7, 0.1), 0)
      tl.add(shake(CLICKS_TO_LIGHT), 0)
      tl.call(() => {
        sound.click()
        sound.stopHum(0.15)
      })
      tl.set([lit, glow], { opacity: 0 })
      tl.to({}, { duration: 0.18 })
      tl.to(lit, { opacity: 1, duration: 1.1, ease: 'power2.out' })
      tl.fromTo(glow, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 1.6, ease: 'power2.out' }, '<')
      tl.to(base, { opacity: 1, duration: 0.8, ease: 'power1.out' }, '<')
      tl.to(room, { opacity: 1, duration: 2, ease: 'sine.out' }, '<0.1')
      activeRef.current = tl
    },
    [burst, shake, finish, reduced, sound],
  )

  // Estado inicial + parpadeo de cortocircuito en reposo.
  useEffect(() => {
    const lit = litRef.current
    const glow = glowRef.current
    const base = baseRef.current
    const room = roomRef.current

    if (onRef.current) {
      gsap.set([lit, glow, base, room], { opacity: 1, scale: 1 })
      return
    }

    gsap.set([lit, glow, room], { opacity: 0 })
    gsap.set(base, { opacity: OFF_OPACITY })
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

  const handleBulbClick = () => {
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
    const tl = gsap.timeline()
    tl.add(burst(0.45 + n * 0.15, 8 + n * 3, n * 0.05), 0)
    tl.add(shake(n), 0)
    activeRef.current = tl
  }

  const remaining = Math.max(0, CLICKS_TO_LIGHT - clicks)
  const label = introDone
    ? 'Foco encendido'
    : reduced
      ? 'Encender el foco'
      : `Encender el foco: faltan ${remaining} ${remaining === 1 ? 'click' : 'clicks'}`

  return (
    <section className={introDone ? 'intro is-on' : 'intro'} aria-label="Intro">
      <div ref={roomRef} className="intro__room" aria-hidden="true" />

      <div className="intro__stage">
        <div ref={glowRef} className="intro__glow" aria-hidden="true" />
        <button
          ref={bulbRef}
          type="button"
          className="intro__bulb"
          onClick={handleBulbClick}
          aria-label={label}
          disabled={introDone}
        >
          <div ref={baseRef} className="intro__layer">
            <BulbSvg variant="off" />
          </div>
          <div ref={litRef} className="intro__layer intro__layer--lit">
            <BulbSvg variant="lit" />
          </div>
        </button>
      </div>

      {!introDone && (
        <>
          <p className="intro__hint" aria-live="polite">
            {reduced ? 'Tocá el foco para encenderlo' : 'Tocá el foco'}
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
