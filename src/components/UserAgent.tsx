import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { gsap } from 'gsap'
import { AgentBot } from './AgentCursor'
import { swarm } from '../lib/swarm'
import { sound } from '../lib/sound'
import { useIntroDone } from '../hooks/useIntroStore'
import { useReducedMotion } from '../hooks/useReducedMotion'

/** A qué distancia (px) un agente ocioso saluda al visitante. */
const GREET_RADIUS = 140
/** Cada agente saluda como mucho una vez cada tanto. */
const GREET_COOLDOWN_MS = 6000
/** Como mucho dos saludos a la vez, y separados: si no, al costado saludan todos juntos. */
const MAX_GREETING = 2
const GREET_GAP_MS = 450

/**
 * El visitante es el agente número 15: su flecha de siempre lleva colgando un mini robot
 * blanco con la etiqueta "Vos". Cuando pasa cerca de un agente ocioso, este lo saluda.
 * Solo con mouse (en pantallas táctiles no hay puntero que seguir) y después de la intro.
 */
export function UserAgent({ label = 'Vos', hello = '¡hola!' }: { label?: string; hello?: string }) {
  const introDone = useIntroDone()
  const reduced = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const [canHover] = useState(() => window.matchMedia('(hover: hover) and (pointer: fine)').matches)
  const helloRef = useRef(hello)
  useEffect(() => {
    helloRef.current = hello
  }, [hello])

  useEffect(() => {
    const el = ref.current
    if (!el || !introDone || !canHover) return

    const moveX = gsap.quickTo(el, 'x', { duration: reduced ? 0 : 0.18, ease: 'power3.out' })
    const moveY = gsap.quickTo(el, 'y', { duration: reduced ? 0 : 0.18, ease: 'power3.out' })
    const mouse = { x: -999, y: -999 }
    const lastGreet = new WeakMap<HTMLElement, number>()

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      mouse.x = e.clientX
      mouse.y = e.clientY
      moveX(e.clientX)
      moveY(e.clientY)
      el.classList.add('is-visible')
    }
    const onLeave = () => el.classList.remove('is-visible')

    /** Un agente ocioso cerca: saluda (saltito, "¡hola!" y una nota). */
    const greet = (c: HTMLElement, i: number) => {
      lastGreet.set(c, performance.now())
      const action = c.querySelector('.agent-cursor__action')
      if (action) action.textContent = helloRef.current
      c.classList.add('is-greeting')
      sound.blip(i)
      if (!reduced) {
        gsap.fromTo(c.querySelector('.agent-cursor__tag'), { y: 0 }, { y: -7, duration: 0.14, yoyo: true, repeat: 3, ease: 'power1.out' })
      }
      window.setTimeout(() => {
        c.classList.remove('is-greeting')
        if (!c.classList.contains('is-working') && action) action.textContent = ''
      }, 1800)
    }

    let lastAny = -Infinity
    const check = window.setInterval(() => {
      const now = performance.now()
      if (now - lastAny < GREET_GAP_MS) return
      if (swarm.cursors.filter((c) => c.classList.contains('is-greeting')).length >= MAX_GREETING) return
      // El más cercano de los que pueden saludar.
      let best = -1
      let bestD = GREET_RADIUS * GREET_RADIUS
      for (let i = 0; i < swarm.cursors.length; i++) {
        const c = swarm.cursors[i]
        if (c.classList.contains('is-working') || c.classList.contains('is-greeting')) continue
        if (now - (lastGreet.get(c) ?? -Infinity) < GREET_COOLDOWN_MS) continue
        const dx = Number(gsap.getProperty(c, 'x')) - mouse.x
        const dy = Number(gsap.getProperty(c, 'y')) - mouse.y
        const d = dx * dx + dy * dy
        if (d < bestD) {
          best = i
          bestD = d
        }
      }
      if (best >= 0) {
        lastAny = now
        greet(swarm.cursors[best], best)
      }
    }, 150)

    window.addEventListener('pointermove', onMove)
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      window.clearInterval(check)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [introDone, canHover, reduced])

  if (!canHover) return null

  const style = { '--agent': '#f2efe9', '--agent-ink': '#0d0d12' } as CSSProperties
  return (
    <div ref={ref} className="user-agent" style={style} aria-hidden="true">
      <span className="user-agent__tag">
        <AgentBot face="smile" size={22} />
        <span className="user-agent__label">{label}</span>
      </span>
    </div>
  )
}
