import { useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { Sketch } from '../components/Sketch'
import { contacts } from '../config/contacts'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { introStore, useIntroDone } from '../hooks/useIntroStore'
import { swarm } from '../lib/swarm'
import { scroll } from '../lib/scroll'
import { getSketches, revealSketches, sketchSection } from '../lib/build'
import '../styles/sketch.css'
import '../styles/hero.css'

gsap.registerPlugin(useGSAP, ScrollTrigger)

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
      const blocks = getSketches(root)

      // Movimiento reducido: el contenido aparece con un fade, sin bocetos ni cursores.
      if (reduced) {
        revealSketches(blocks, true)
        scroll.unlock()
        return
      }

      const skipped = introStore.wasSkipped()
      const section = sketchSection(blocks, skipped)
      if (skipped) {
        // Intro saltada: todo armado al instante y los cursores a deambular.
        revealSketches(blocks)
        scroll.unlock()
        swarm.wander()
      } else {
        // Primera vez: construcción; el scroll se libera al terminar.
        section.run(() => scroll.unlock())
      }

      // Al volver a subir al hero, los agentes lo marcan de nuevo.
      ScrollTrigger.create({
        trigger: root,
        start: 'top top',
        end: 'bottom 35%',
        onEnterBack: () => section.run(),
      })

      return () => {
        section.kill()
        swarm.stop()
      }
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
