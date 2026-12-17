import { useRef } from 'react'
import type { CSSProperties } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { Sketch } from '../components/Sketch'
import { AgentBot } from '../components/AgentCursor'
import { GithubIcon } from '../components/BrandIcons'
import { Mail, MessageCircle } from 'lucide-react'
import { AGENTS } from '../config/agents'
import { contacts } from '../config/contacts'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { swarm } from '../lib/swarm'
import { sound } from '../lib/sound'
import { addFlight, buildStart, collectSketches, onScreen, revealSketches, sketchSection } from '../lib/build'
import '../styles/sketch.css'
import '../styles/closing.css'

gsap.registerPlugin(useGSAP, ScrollTrigger)

/** Pasos del deploy que se escriben en la terminal. */
const STEPS = ['build', 'lint', 'deploy']
const YEAR = new Date().getFullYear()

/** Un "click" de todos los cursores a la vez. */
function addClick(tl: gsap.core.Timeline, cursors: HTMLElement[], at: number) {
  if (cursors.length) tl.to(cursors, { scale: 0.8, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at)
  tl.call(sound.click, [], at)
}

/** Escribe el texto de `el` letra por letra. */
function addTyping(tl: gsap.core.Timeline, el: Element, at: number, perChar = 0.05) {
  const full = el.textContent ?? ''
  const proxy = { n: 0 }
  el.textContent = ''
  tl.to(
    proxy,
    {
      n: full.length,
      duration: full.length * perChar,
      ease: 'none',
      onUpdate: () => {
        const text = full.slice(0, Math.round(proxy.n))
        if (text !== el.textContent) {
          el.textContent = text
          sound.key()
        }
      },
    },
    at,
  )
}

/**
 * Deploy: los agentes rodean la terminal, se escriben los pasos con su ✓
 * y, cuando el sitio queda "en producción", hacen click todos juntos.
 */
function deployTimeline(terminal: HTMLElement) {
  const cursors = swarm.cursors
  const lines = gsap.utils.toArray<HTMLElement>('.closing__line', terminal)
  const done = terminal.querySelector('.closing__done')
  const tl = gsap.timeline()
  sound.stage(4) // el deploy: la música llega a su punto más alto

  // Rodean la terminal: cada uno a un punto de una elipse alrededor.
  cursors.forEach((c, i) => {
    const angle = (i / cursors.length) * Math.PI * 2
    addFlight(
      tl,
      c,
      () => {
        const r = terminal.getBoundingClientRect()
        return onScreen({
          x: r.left + r.width / 2 + Math.cos(angle) * (r.width / 2 + 18),
          y: r.top + r.height / 2 + Math.sin(angle) * (r.height / 2 + 18),
        })
      },
      i * 0.03,
      'deploy',
    )
  })

  lines.forEach((line, i) => {
    const at = 0.7 + i * 0.75
    const cmd = line.querySelector('.closing__cmd')
    const dots = line.querySelector('.closing__dots')
    const ok = line.querySelector('.closing__ok')
    tl.fromTo(line, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, at)
    if (cmd) addTyping(tl, cmd, at)
    tl.fromTo(dots, { scaleX: 0 }, { scaleX: 1, transformOrigin: 'left center', duration: 0.35, ease: 'none' }, at + 0.3)
    tl.fromTo(ok, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.25, ease: 'back.out(2)' }, at + 0.65)
    tl.call(sound.ok, [], at + 0.65)
  })

  const end = 0.7 + lines.length * 0.75 + 0.1
  tl.fromTo(done, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, end)
  tl.call(sound.success, [], end)
  addClick(tl, cursors, end)
  return tl
}

/** Créditos: aparece cada agente y su cursor va a pararse sobre su nombre. */
function creditsTimeline(credits: HTMLElement) {
  const cursors = swarm.cursors
  const chips = gsap.utils.toArray<HTMLElement>('.closing__agent', credits)
  const by = credits.querySelector('.closing__by')
  const tl = gsap.timeline()
  tl.fromTo(chips, { autoAlpha: 0, y: 8, scale: 0.9 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.35, ease: 'back.out(1.8)', stagger: 0.06 })
  chips.forEach((chip, i) => {
    const c = cursors[i]
    if (c) {
      const at = 0.1 + i * 0.06
      // Se acopla exacto sobre el robot de su ficha: el robot del cursor queda 19 px a la derecha
      // y 15 px abajo de la punta de la flecha, así que se apunta a esa distancia del de la ficha.
      addFlight(
        tl,
        c,
        () => {
          const bot = (chip.querySelector('.agent-bot') ?? chip).getBoundingClientRect()
          return onScreen({ x: bot.left - 20, y: bot.top - 16 })
        },
        at,
      )
      tl.call(
        () => {
          swarm.dock(c)
          chip.classList.add('is-agent-here')
          sound.blip(i)
        },
        [],
        at + 0.5,
      )
    }
  })
  addClick(tl, cursors, 0.1 + chips.length * 0.06 + 0.55)
  tl.fromTo(by, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, '>-0.1')
  tl.to({}, { duration: 2.4 }) // un rato acoplados sobre sus fichas antes de volver a deambular
  return tl
}

/** Corre una timeline con los cursores prestados, una sola vez. */
function once(make: () => gsap.core.Timeline) {
  let state: 'idle' | 'running' | 'done' = 'idle'
  let tl: gsap.core.Timeline | null = null
  return {
    run(onDone?: () => void) {
      if (state !== 'idle') return
      state = 'running'
      swarm.begin()
      tl = make()
      tl.eventCallback('onComplete', () => {
        state = 'done'
        tl = null
        swarm.end()
        onDone?.()
      })
    },
    kill() {
      if (state !== 'running') return
      tl?.kill()
      tl = null
      swarm.end()
    },
  }
}

/**
 * Cierre: contacto armado en modo boceto, una terminal donde los agentes
 * "ponen en producción" el sitio y los créditos de los 14 agentes.
 */
export default function Closing() {
  const reduced = useReducedMotion()
  const rootRef = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = rootRef.current
      if (!root) return
      const head = root.querySelector<HTMLElement>('.closing__head')
      const terminal = root.querySelector<HTMLElement>('.closing__terminal')
      const credits = root.querySelector<HTMLElement>('.closing__credits')
      if (!head || !terminal || !credits) return
      const headBlocks = collectSketches([head])
      const termBlocks = collectSketches([terminal.closest('.sketch')])

      // Movimiento reducido: todo visible con un fade al llegar, sin agentes.
      if (reduced) {
        ScrollTrigger.create({
          trigger: root,
          start: buildStart(),
          once: true,
          onEnter: () => revealSketches([...headBlocks, ...termBlocks], true),
        })
        return
      }

      // La terminal y los créditos arrancan vacíos hasta que los agentes los "publican".
      gsap.set(gsap.utils.toArray('.closing__line, .closing__done', terminal), { autoAlpha: 0 })
      gsap.set(gsap.utils.toArray('.closing__agent, .closing__by', credits), { autoAlpha: 0 })

      const headSection = sketchSection(headBlocks)
      const termSection = sketchSection(termBlocks)
      const deploy = once(() => deployTimeline(terminal))
      const roll = once(() => creditsTimeline(credits))

      // Todo en fila: contacto → terminal → deploy → créditos. Cada paso espera al anterior
      // y a que su parte haya entrado en pantalla (en escritorio entran juntas y se pisarían).
      const steps: { seen: boolean; run: (next: () => void) => void }[] = [
        { seen: false, run: (next) => headSection.run(next) },
        { seen: false, run: (next) => termSection.run(next) },
        { seen: false, run: (next) => deploy.run(next) },
        { seen: false, run: (next) => roll.run(next) },
      ]
      let stage = 0
      let busy = false
      const advance = () => {
        if (busy || stage >= steps.length || !steps[stage].seen) return
        busy = true
        steps[stage].run(() => {
          busy = false
          stage++
          advance()
        })
      }
      const see = (...idx: number[]) => {
        idx.forEach((i) => (steps[i].seen = true))
        advance()
      }

      ScrollTrigger.create({
        trigger: head,
        start: buildStart(),
        end: 'bottom 25%',
        onEnter: () => see(0),
        // Al volver, los agentes marcan el contacto (solo con todo el cierre ya armado).
        onEnterBack: () => stage >= steps.length && headSection.run(),
      })
      ScrollTrigger.create({ trigger: terminal, start: 'top 80%', once: true, onEnter: () => see(1, 2) })
      ScrollTrigger.create({ trigger: credits, start: 'top 88%', once: true, onEnter: () => see(3) })

      return () => {
        headSection.kill()
        termSection.kill()
        deploy.kill()
        roll.kill()
      }
    },
    { scope: rootRef, dependencies: [reduced] },
  )

  return (
    <section ref={rootRef} id="contacto" className="closing" aria-labelledby="closing-title">
      <div className="closing__inner">
        <div className="closing__head">
          <Sketch label="etiqueta" step={0}>
            <p className="closing__eyebrow">¿Construimos lo próximo?</p>
          </Sketch>
          <Sketch label="título" step={1}>
            <h2 id="closing-title" className="closing__title">
              Hablemos<span className="closing__dot">.</span>
            </h2>
          </Sketch>
          <Sketch label="párrafo" step={2}>
            <p className="closing__lead">
              Si tenés un comercio, una institución o una idea que necesita una app o un sistema web, escribime y lo
              armamos juntos.
            </p>
          </Sketch>
          <Sketch label="botones" step={3}>
            <div className="closing__ctas">
              <a className="closing__btn closing__btn--primary" href={contacts.whatsapp} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={18} aria-hidden="true" /> Escribime por WhatsApp
              </a>
              <a className="closing__btn" href={`mailto:${contacts.email}`}>
                <Mail size={18} aria-hidden="true" /> Mail
              </a>
              <a className="closing__btn" href={contacts.github} target="_blank" rel="noopener noreferrer">
                <GithubIcon /> GitHub
              </a>
              {contacts.linkedin && (
                <a className="closing__btn" href={contacts.linkedin} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
              )}
            </div>
          </Sketch>
        </div>

        <Sketch label="terminal" step={4} className="closing__term-block">
          <div className="closing__terminal" role="img" aria-label="Terminal: build, lint y deploy completos. alfx.dev está en producción.">
            <div className="closing__term-bar" aria-hidden="true">
              <i />
              <i />
              <i />
              <span>alfx.dev — deploy</span>
            </div>
            <div className="closing__term-body" aria-hidden="true">
              {STEPS.map((step) => (
                <p key={step} className="closing__line">
                  <span className="closing__prompt">$</span> <span className="closing__cmd">{step}</span>
                  <span className="closing__dots" />
                  <span className="closing__ok">✓</span>
                </p>
              ))}
              <p className="closing__done">
                <span className="closing__live" /> alfx.dev está en producción
              </p>
            </div>
          </div>
        </Sketch>
      </div>

      <footer className="closing__credits">
        <p className="closing__credits-title">Construido por {AGENTS.length} agentes</p>
        <ul className="closing__agents">
          {AGENTS.map((a) => (
            <li
              key={a.name}
              className="closing__agent"
              style={{ '--agent': a.color, '--agent-ink': a.ink } as CSSProperties}
            >
              <AgentBot face={a.face} size={22} />
              {a.name}
            </li>
          ))}
        </ul>
        <p className="closing__by">
          dirigidos por <strong>Alejandro</strong>
        </p>
        <p className="closing__legal">© {YEAR} alfx.dev · Chaco, Argentina</p>
      </footer>
    </section>
  )
}
