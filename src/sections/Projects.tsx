import { useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { Sketch } from '../components/Sketch'
import { PhoneShots } from '../components/PhoneShots'
import { WebShots } from '../components/WebShots'
import { Highlighted } from '../components/Highlighted'
import { useLang } from '../i18n/lang'
import { useT } from '../i18n/strings'
import { PROJECTS, type Project } from '../config/projects'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { buildStart, collectSketches, revealSketches, sketchSection } from '../lib/build'
import { sound } from '../lib/sound'
import '../styles/sketch.css'
import '../styles/projects.css'

gsap.registerPlugin(useGSAP, ScrollTrigger)

function ProjectCase({ project, index, first }: { project: Project; index: number; first: boolean }) {
  const p = project
  const lang = useLang()
  const t = useT()
  const L = t.sketch
  const titleId = `${p.id}-title`
  return (
    <article className={index % 2 ? 'project project--flip' : 'project'} aria-labelledby={titleId}>
      <div className="projects__head">
        {first && (
          <Sketch label={L.section} step={0}>
            <h2 className="projects__section">{t.projects.section}</h2>
          </Sketch>
        )}
        <Sketch label={L.label} step={1}>
          <p className="projects__eyebrow">{p.eyebrow[lang]}</p>
        </Sketch>
        <Sketch label={L.title} step={2}>
          <h3 id={titleId} className="projects__title">
            {p.name}
            <span className="projects__dot">.</span>
          </h3>
        </Sketch>
        <Sketch label={L.status} step={3}>
          <p className="projects__status">
            <span className={p.live ? 'projects__status-dot' : 'projects__status-dot projects__status-dot--off'} />{' '}
            {p.status[lang]}
          </p>
        </Sketch>
        <Sketch label={L.paragraph} step={4}>
          <p className="projects__lead">
            <Highlighted text={p.lead[lang]} />
          </p>
        </Sketch>
        {p.facts && (
          <Sketch label={L.facts} step={5}>
            <ul className="projects__facts">
              {p.facts.map((f) => (
                <li key={f.text.es}>
                  <f.icon size={16} aria-hidden="true" /> {f.text[lang]}
                </li>
              ))}
            </ul>
          </Sketch>
        )}
      </div>

      {/* Las capturas aparecen corridas hacia el texto y los agentes las arrastran a su columna. */}
      <Sketch label={L.shots} step={6} className="projects__mock" image carry={index % 2 ? '0.24,0.05,4' : '-0.24,0.05,-4'}>
        {p.device === 'phone' ? <PhoneShots shots={p.shots} /> : <WebShots shots={p.shots} mobile={p.mobile} url={p.url} />}
      </Sketch>

      <Sketch label={L.features} step={7} className="projects__features">
        <ul>
          {p.features.map((f) => (
            <li key={f.title.es}>
              <span className="projects__feature-icon">
                <f.icon size={18} aria-hidden="true" />
              </span>
              <h4>{f.title[lang]}</h4>
              <p>{f.text[lang]}</p>
            </li>
          ))}
        </ul>
      </Sketch>

      <div className="projects__foot">
        <Sketch label={L.stack} step={8}>
          <ul className="projects__stack" aria-label={t.projects.stackLabel}>
            {p.stack.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </Sketch>
        <Sketch label={L.link} step={9}>
          <a className="projects__link" href={p.url} target="_blank" rel="noopener noreferrer">
            {t.projects.visit} {p.name} <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </Sketch>
      </div>
    </article>
  )
}

/**
 * Proyectos: cada uno se construye en "modo boceto" la primera vez que entra en pantalla,
 * con los mismos cursores del enjambre, y los agentes lo vuelven a marcar en cada nueva entrada.
 */
export default function Projects() {
  const reduced = useReducedMotion()
  const t = useT()
  const rootRef = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = rootRef.current
      if (!root) return

      // Al llegar, la música suma el pulso grave.
      ScrollTrigger.create({ trigger: root, start: buildStart(), once: true, onEnter: () => sound.stage(3) })

      const sections: ReturnType<typeof sketchSection>[] = []
      root.querySelectorAll<HTMLElement>('.project').forEach((article) => {
        const q = (sel: string) => article.querySelector(sel)
        // Dos tandas por proyecto: cada una se construye cuando aparece (en celular es muy alto).
        const groups = [
          [q('.projects__head'), q('.projects__mock')],
          [q('.projects__features'), q('.projects__foot')],
        ]

        groups.forEach((group) => {
          const blocks = collectSketches(group)
          const trigger = group[0]
          if (!blocks.length || !trigger) return

          // Movimiento reducido: aparece con un fade al llegar.
          if (reduced) {
            ScrollTrigger.create({ trigger, start: buildStart(), once: true, onEnter: () => revealSketches(blocks, true) })
            return
          }

          // Primera entrada: se construye. Cada nueva entrada (bajando o subiendo): los agentes la marcan.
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
      })

      // Inclinación 3D de las capturas siguiendo el mouse, con un reflejo de luz encima.
      // Solo con mouse y sin movimiento reducido.
      const cleanups: (() => void)[] = []
      if (!reduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        root.querySelectorAll<HTMLElement>('.projects__mock').forEach((mock) => {
          const stage = mock.querySelector<HTMLElement>('.shots, .web-shots')
          if (!stage) return
          // La perspectiva y el modo 3D se activan solo mientras el mouse está encima: quietas, las
          // capturas quedan planas y el navegador no recompone sus sombras grandes en cada cuadro.
          const rotX = gsap.quickTo(stage, 'rotationX', { duration: 0.6, ease: 'power3.out' })
          const rotY = gsap.quickTo(stage, 'rotationY', { duration: 0.6, ease: 'power3.out' })
          let settle: gsap.core.Tween | null = null // limpieza pendiente al quedar quieta
          const MAX = 7
          const onMove = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse') return
            settle?.kill()
            settle = null
            if (!stage.classList.contains('is-tilting')) gsap.set(stage, { transformPerspective: 1100 })
            const r = mock.getBoundingClientRect()
            const px = (e.clientX - r.left) / r.width // 0 a 1
            const py = (e.clientY - r.top) / r.height
            rotY((px - 0.5) * 2 * MAX)
            rotX(-(py - 0.5) * 2 * MAX)
            stage.style.setProperty('--gx', `${px * 100}%`)
            stage.style.setProperty('--gy', `${py * 100}%`)
            stage.classList.add('is-tilting')
          }
          const onLeave = () => {
            stage.classList.remove('is-tilting')
            rotX(0)
            rotY(0)
            // Cuando terminó de volver a plano (y el mouse no regresó), se borra el transform:
            // sin capa 3D en reposo.
            settle = gsap.delayedCall(0.7, () => {
              settle = null
              if (!stage.classList.contains('is-tilting')) gsap.set(stage, { clearProps: 'transform' })
            })
          }
          mock.addEventListener('pointermove', onMove)
          mock.addEventListener('pointerleave', onLeave)
          cleanups.push(() => {
            mock.removeEventListener('pointermove', onMove)
            mock.removeEventListener('pointerleave', onLeave)
          })
        })
      }

      return () => {
        sections.forEach((s) => s.kill())
        cleanups.forEach((fn) => fn())
      }
    },
    { scope: rootRef, dependencies: [reduced] },
  )

  return (
    <section ref={rootRef} id="proyectos" className="projects" aria-label={t.projects.section}>
      {PROJECTS.map((p, i) => (
        <ProjectCase key={p.id} project={p} index={i} first={i === 0} />
      ))}
    </section>
  )
}
