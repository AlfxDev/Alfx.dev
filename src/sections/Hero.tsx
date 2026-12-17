import { useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { Sketch } from '../components/Sketch'
import { Code2, MapPin } from 'lucide-react'
import { i18n, useLang } from '../i18n/lang'
import { useT } from '../i18n/strings'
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
  const lang = useLang()
  const t = useT()
  const L = t.sketch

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
        <Sketch label={L.logo} step={0}>
          <span className="hero__logo">
            alfx<span className="hero__logo-dot">.</span>
          </span>
        </Sketch>
        <Sketch label={L.menu} step={1}>
          <nav className="hero__links" aria-label={t.nav.label}>
            <a className="hero__nav-link" href="#sobre-mi">
              {t.nav.about}
            </a>
            <a className="hero__nav-link" href="#proyectos">
              {t.nav.projects}
            </a>
            <a className="hero__nav-link hero__nav-link--cta" href="#contacto">
              {t.nav.contact}
            </a>
            {/* Idioma: el activo resaltado; tocar cambia al otro. */}
            <button
              type="button"
              className="hero__lang"
              onClick={() => i18n.set(lang === 'es' ? 'en' : 'es')}
              aria-label={lang === 'es' ? 'Switch to English' : 'Cambiar a español'}
              lang={lang === 'es' ? 'en' : 'es'}
            >
              <span className={lang === 'es' ? 'is-active' : undefined}>ES</span>
              <span aria-hidden="true">/</span>
              <span className={lang === 'en' ? 'is-active' : undefined}>EN</span>
            </button>
          </nav>
        </Sketch>
      </header>

      <Sketch label={L.headline} step={2} className="hero__word">
        <span aria-hidden="true">PORTFOLIO</span>
      </Sketch>

      <Sketch label={L.name} step={3} className="hero__corner hero__corner--left">
        <h1 id="hero-title" className="hero__who">
          <span className="hero__who-name">
            Alejandro<span className="hero__logo-dot">.</span>
          </span>
          <span className="hero__who-role">
            <Code2 size={16} aria-hidden="true" /> {t.hero.role}
          </span>
        </h1>
      </Sketch>

      <Sketch label={L.location} step={4} className="hero__corner hero__corner--right">
        <div className="hero__where">
          <span>
            <MapPin size={16} aria-hidden="true" /> {t.hero.location}
          </span>
          <span className="hero__available">
            <span className="hero__available-dot" /> {t.hero.available}
          </span>
        </div>
      </Sketch>

      {/* Última: los agentes la arman a la izquierda y la llevan al centro. */}
      <Sketch label={L.photo} step={5} className="hero__photo" image carry="-0.3,0.03,-5">
        <picture>
          <img
            src={`${import.meta.env.BASE_URL}assets/foto/alejandro.webp`}
            alt={t.hero.photoAlt}
            width={1086}
            height={1448}
            fetchPriority="high"
          />
        </picture>
      </Sketch>
    </section>
  )
}
