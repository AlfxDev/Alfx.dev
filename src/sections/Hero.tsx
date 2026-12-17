import { useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { Sketch } from '../components/Sketch'
import { Code2, MapPin } from 'lucide-react'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { introStore, useIntroDone } from '../hooks/useIntroStore'
import { swarm } from '../lib/swarm'
import { scroll } from '../lib/scroll'
import { sound } from '../lib/sound'
import { getSketches, revealSketches, sketchSection } from '../lib/build'
import '../styles/sketch.css'
import '../styles/hero.css'

gsap.registerPlugin(useGSAP, ScrollTrigger)

/**
 * Portada en "modo boceto": al terminar la intro se dibujan los wireframes y los agentes
 * los visitan uno por uno; con cada "click" el boceto se cambia por el contenido real.
 * Al final arman la foto a la izquierda y la arrastran entre todos hasta el centro.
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
        sound.stage(1)
        return
      }

      const skipped = introStore.wasSkipped()
      const section = sketchSection(blocks, skipped)
      if (skipped) {
        // Intro saltada: todo armado al instante y los cursores a deambular.
        revealSketches(blocks)
        scroll.unlock()
        swarm.wander()
        sound.stage(1)
      } else {
        // Primera vez: construcción; el scroll se libera al terminar.
        section.run(() => {
          scroll.unlock()
          sound.stage(1) // portada armada: entran los acordes
        })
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
    <section ref={rootRef} className="hero" aria-labelledby="hero-title">
      <header className="hero__nav">
        <Sketch label="logo" step={0}>
          <span className="hero__logo">
            alfx<span className="hero__logo-dot">.</span>
          </span>
        </Sketch>
        <Sketch label="menú" step={1}>
          <nav className="hero__links" aria-label="Secciones">
            <a className="hero__nav-link" href="#sobre-mi">
              Sobre mí
            </a>
            <a className="hero__nav-link" href="#proyectos">
              Proyectos
            </a>
            <a className="hero__nav-link hero__nav-link--cta" href="#contacto">
              Contacto
            </a>
          </nav>
        </Sketch>
      </header>

      <Sketch label="titular xl" step={2} className="hero__word">
        <span aria-hidden="true">PORTFOLIO</span>
      </Sketch>

      <Sketch label="nombre" step={3} className="hero__corner hero__corner--left">
        <h1 id="hero-title" className="hero__who">
          <span className="hero__who-name">
            Alejandro<span className="hero__logo-dot">.</span>
          </span>
          <span className="hero__who-role">
            <Code2 size={16} aria-hidden="true" /> Desarrollador Full-Stack &amp; Mobile
          </span>
        </h1>
      </Sketch>

      <Sketch label="ubicación" step={4} className="hero__corner hero__corner--right">
        <div className="hero__where">
          <span>
            <MapPin size={16} aria-hidden="true" /> Chaco, Argentina
          </span>
          <span className="hero__available">
            <span className="hero__available-dot" /> Disponible para proyectos
          </span>
        </div>
      </Sketch>

      {/* Última: los agentes la arman a la izquierda y la llevan al centro. */}
      <Sketch label="foto" step={5} className="hero__photo" image carry="-0.3,0.03,-5">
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
    </section>
  )
}
