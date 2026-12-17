import { useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { Database, Globe, MapPin, MessageCircle, Rocket, Smartphone } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Sketch } from '../components/Sketch'
import { GithubIcon } from '../components/BrandIcons'
import { contacts } from '../config/contacts'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { buildStart, collectSketches, revealSketches, sketchSection } from '../lib/build'
import { sound } from '../lib/sound'
import '../styles/sketch.css'
import '../styles/about.css'

gsap.registerPlugin(useGSAP, ScrollTrigger)

/** Lo que hago, con su ícono. `carry`: desde dónde la traen los agentes. */
const SKILLS: { icon: LucideIcon; title: string; text: string; carry: string }[] = [
  { icon: Smartphone, title: 'Apps móviles', text: 'React Native y Expo, con mapas, QR y tiempo real.', carry: '0.18,-0.12,6' },
  { icon: Globe, title: 'Sistemas web', text: 'Next.js y React, desplegados en Vercel.', carry: '0.26,0.08,-5' },
  { icon: Database, title: 'Datos y backend', text: 'Supabase, PostgreSQL y Firebase, con seguridad por filas.', carry: '-0.2,0.14,4' },
  { icon: Rocket, title: 'En producción', text: 'Tres proyectos funcionando este año con usuarios reales.', carry: '0.12,0.2,-6' },
]

/**
 * Sobre mí: saludo, presentación y contacto a la izquierda; a la derecha, tarjetas
 * de lo que hago que los agentes traen desde distintos lados y acomodan en la grilla.
 */
export default function About() {
  const reduced = useReducedMotion()
  const rootRef = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = rootRef.current
      if (!root) return
      const groups = [[root.querySelector('.about__intro')], [root.querySelector('.about__skills')]]
      const sections: ReturnType<typeof sketchSection>[] = []

      // Al llegar, la música suma el arpegio.
      ScrollTrigger.create({ trigger: root, start: buildStart(), once: true, onEnter: () => sound.stage(2) })

      groups.forEach((group) => {
        const blocks = collectSketches(group)
        const trigger = group[0]
        if (!blocks.length || !trigger) return
        if (reduced) {
          ScrollTrigger.create({ trigger, start: buildStart(), once: true, onEnter: () => revealSketches(blocks, true) })
          return
        }
        const section = sketchSection(blocks)
        sections.push(section)
        ScrollTrigger.create({
          trigger,
          start: buildStart(),
          end: 'bottom 25%',
          onEnter: () => section.run(),
          onEnterBack: () => section.run(),
        })
      })

      return () => sections.forEach((s) => s.kill())
    },
    { scope: rootRef, dependencies: [reduced] },
  )

  return (
    <section ref={rootRef} id="sobre-mi" className="about" aria-labelledby="about-title">
      <div className="about__inner">
        <div className="about__intro">
          <Sketch label="etiqueta" step={0}>
            <p className="about__eyebrow">Sobre mí</p>
          </Sketch>
          <Sketch label="título" step={1}>
            <h2 id="about-title" className="about__title">
              Hola, soy Alejandro<span className="about__dot">.</span>
            </h2>
          </Sketch>
          <Sketch label="párrafo" step={2}>
            <p className="about__lead">
              Construyo apps y sistemas web para comercios, instituciones y comunidades locales. Hoy desarrollo{' '}
              <strong>Unidas Market</strong>, un marketplace hiperlocal para Colonias Unidas, Chaco.
            </p>
          </Sketch>
          <Sketch label="botones" step={3}>
            <div className="about__ctas">
              <a className="about__btn about__btn--primary" href={contacts.whatsapp} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={18} aria-hidden="true" /> Escribime por WhatsApp
              </a>
              <a className="about__btn" href={contacts.github} target="_blank" rel="noopener noreferrer">
                <GithubIcon /> GitHub
              </a>
            </div>
          </Sketch>
          <Sketch label="meta" step={4}>
            <p className="about__meta">
              <MapPin size={16} aria-hidden="true" /> Chaco, Argentina
            </p>
          </Sketch>
        </div>

        <ul className="about__skills" aria-label="Lo que hago">
          {SKILLS.map((s, i) => (
            <li key={s.title}>
              <Sketch label={`tarjeta ${i + 1}`} step={5 + i} className="about__card" carry={s.carry}>
                <span className="about__icon">
                  <s.icon size={22} aria-hidden="true" />
                </span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </Sketch>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
