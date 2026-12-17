import { useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { Sketch } from '../components/Sketch'
import { PhoneShots } from '../components/PhoneShots'
import { unidasMarket } from '../config/projects'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { collectSketches, revealSketches, sketchSection } from '../lib/build'
import '../styles/sketch.css'
import '../styles/projects.css'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const FEATURES = [
  { title: 'Mapas', text: 'OpenStreetMap y Leaflet para encontrar comercios cerca.' },
  { title: 'Códigos QR', text: 'Generación y escaneo por producto y por tienda.' },
  { title: 'Tiempo real', text: 'Notificaciones dentro de la app con Supabase Realtime.' },
  { title: 'Reseñas', text: 'Sistema de reseñas con control de privacidad.' },
  { title: 'Panel del vendedor', text: 'Productos, visitas, contactos por WhatsApp y seguidores.' },
  { title: 'Seguridad', text: 'Row-Level Security en todas las tablas.' },
]

const STACK = ['React Native', 'Expo SDK 51', 'TypeScript', 'Supabase', 'PostgreSQL']

/**
 * Proyectos: por ahora Unidas Market. Se construye en "modo boceto" la primera vez
 * que la sección entra en pantalla, con los mismos cursores del enjambre.
 */
export default function Projects() {
  const reduced = useReducedMotion()
  const rootRef = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = rootRef.current
      if (!root) return
      const q = (sel: string) => root.querySelector(sel)
      // Dos tandas: cada una se construye cuando aparece (en celular la sección es muy alta).
      const groups = [
        [q('.projects__head'), q('.projects__mock')],
        [q('.projects__features'), q('.projects__foot')],
      ]

      const sections: ReturnType<typeof sketchSection>[] = []
      groups.forEach((group) => {
        const blocks = collectSketches(group)
        const trigger = group[0]
        if (!blocks.length || !trigger) return

        // Movimiento reducido: aparece con un fade al llegar.
        if (reduced) {
          ScrollTrigger.create({ trigger, start: 'top 75%', once: true, onEnter: () => revealSketches(blocks, true) })
          return
        }

        // Primera entrada: se construye. Cada nueva entrada (bajando o subiendo): los agentes la marcan.
        const section = sketchSection(blocks)
        sections.push(section)
        ScrollTrigger.create({
          trigger,
          start: 'top 75%',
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
    <section ref={rootRef} id="proyectos" className="projects" aria-labelledby="projects-title">
      <div className="projects__inner">
        <div className="projects__head">
          <Sketch label="sección" step={0}>
            <p className="projects__eyebrow">Proyecto destacado</p>
          </Sketch>
          <Sketch label="título" step={1}>
            <h2 id="projects-title" className="projects__title">
              Unidas Market<span className="projects__dot">.</span>
            </h2>
          </Sketch>
          <Sketch label="estado" step={2}>
            <p className="projects__status">
              <span className="projects__status-dot" /> En producción · v1.2.0.0
            </p>
          </Sketch>
          <Sketch label="párrafo" step={3}>
            <p className="projects__lead">
              Un marketplace hiperlocal que conecta a los comercios del barrio con sus compradores en{' '}
              <strong>Colonias Unidas, Chaco</strong>.
            </p>
          </Sketch>
        </div>

        <Sketch label="capturas" step={4} className="projects__mock" image>
          <PhoneShots shots={unidasMarket.shots} />
        </Sketch>

        <Sketch label="características" step={5} className="projects__features">
          <ul>
            {FEATURES.map((f) => (
              <li key={f.title}>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </li>
            ))}
          </ul>
        </Sketch>

        <div className="projects__foot">
          <Sketch label="stack" step={6}>
            <ul className="projects__stack" aria-label="Tecnologías">
              {STACK.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </Sketch>
          <Sketch label="enlace" step={7}>
            <a className="projects__link" href={unidasMarket.url} target="_blank" rel="noopener noreferrer">
              Ver Unidas Market <span aria-hidden="true">→</span>
            </a>
          </Sketch>
        </div>
      </div>
    </section>
  )
}
