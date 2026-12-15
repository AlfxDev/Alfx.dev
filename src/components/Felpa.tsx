import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { gsap } from 'gsap'
import { introStore, useIntroDone } from '../hooks/useIntroStore'
import { useReducedMotion } from '../hooks/useReducedMotion'
import '../styles/felpa.css'

export type FelpaPoseName = 'caminando' | 'saludando' | 'senalando'

type PoseAsset = { src: string; width: number; height: number; alt: string }

/** Imágenes disponibles por pose. Las poses sin entrada no se renderizan. */
const POSES: Partial<Record<FelpaPoseName, PoseAsset>> = {
  caminando: {
    src: '/assets/felpa/felpa_caminando.png',
    width: 417,
    height: 923,
    alt: 'Muñeco de felpa de pelo oscuro y traje negro caminando de perfil hacia la derecha',
  },
  saludando: {
    src: '/assets/felpa/felpa_saludando.png',
    width: 400,
    height: 929,
    alt: 'Muñeco de felpa de pelo oscuro y traje negro, de frente, saludando con la mano levantada',
  },
}

/** Espera de cortesía para que la luz del foco se asiente. */
const START_DELAY = 0.6
/** Duración del recorrido caminando (s). */
const WALK_DURATION = 3.2
/**
 * Frenado cuadrático: lo que falta recorrer es (1 - t/T)^2 de la distancia.
 * Ojo con los nombres de GSAP: power1 = cuadrática, power2 = cúbica, power3 = cuártica.
 */
const WALK_EASE = 'power1.out'
const WALK_EASE_DEGREE = 2
/** Un ciclo de balanceo = un paso (s). */
const STEP = 0.45
/** Se considera que llegó cuando le faltan como máximo estos px (el ease deja una cola lenta). */
const ARRIVE_PX = 1.5
/** Espera entre la llegada y el cambio a saludando (s). */
const POSE_WAIT = 0.15
/** Giro al cambiar de pose: scaleX 1 → 0.9 → 1 (s). */
const TURN = 0.12

type FelpaFigureProps = { pose: FelpaPoseName }

/**
 * Figura de la felpa: muestra una pose por vez (cambio instantáneo, solo opacity).
 * Reutilizable: la sección "Quién soy" la usará con pose="senalando".
 */
export function FelpaFigure({ pose }: FelpaFigureProps) {
  const entries = Object.entries(POSES) as [FelpaPoseName, PoseAsset][]
  return (
    <div className="felpa-figure">
      {entries.map(([name, img]) => {
        const active = name === pose
        return (
          <img
            key={name}
            className={active ? 'felpa-figure__img is-active' : 'felpa-figure__img'}
            src={img.src}
            width={img.width}
            height={img.height}
            alt={active ? img.alt : ''}
            aria-hidden={active ? undefined : true}
            decoding="async"
            draggable={false}
          />
        )
      })}
    </div>
  )
}

/** Entrada de la felpa: aparece cuando la intro del foco termina. */
export default function Felpa() {
  const introDone = useIntroDone()
  if (!introDone) return null
  return <FelpaEntrance />
}

function FelpaEntrance() {
  const reduced = useReducedMotion()
  // El modo se fija al montar. Sin caminata (aparece saludando con un fade) si el
  // usuario pidió reducir movimiento o si saltó la intro.
  const [{ skipped, fadeOnly }] = useState(() => {
    const wasSkipped = introStore.wasSkipped()
    return { skipped: wasSkipped, fadeOnly: reduced || wasSkipped }
  })
  const [pose, setPose] = useState<FelpaPoseName>(fadeOnly ? 'saludando' : 'caminando')
  const walkerRef = useRef<HTMLDivElement>(null)
  const bobRef = useRef<HTMLDivElement>(null)

  // Estado inicial antes del primer paint: evita ver la felpa un frame en su lugar final.
  useLayoutEffect(() => {
    const walker = walkerRef.current
    if (!walker) return
    if (fadeOnly) {
      gsap.set(walker, { autoAlpha: 0 })
    } else {
      // Medir sin desplazamiento previo (StrictMode ejecuta este efecto dos veces).
      gsap.set(walker, { x: 0 })
      const rect = walker.getBoundingClientRect()
      gsap.set(walker, { x: -(rect.right + 24) })
    }
  }, [fadeOnly])

  useEffect(() => {
    const walker = walkerRef.current
    const bob = bobRef.current
    if (!walker || !bob) return

    if (fadeOnly) {
      // Saltar intro: aparece ya en su lugar con un fade corto. Reduced motion: fade suave.
      const fade = skipped
        ? gsap.to(walker, { autoAlpha: 1, duration: 0.3, ease: 'power1.out' })
        : gsap.to(walker, { autoAlpha: 1, duration: 0.8, delay: START_DELAY, ease: 'power1.out' })
      return () => {
        fade.kill()
      }
    }

    // Instante exacto en que le quedan ARRIVE_PX: (1 - t/T)^grado · distancia = ARRIVE_PX.
    const distance = Math.max(1, Math.abs(gsap.getProperty(walker, 'x') as number))
    const arriveAt =
      WALK_DURATION * (1 - Math.pow(Math.min(1, ARRIVE_PX / distance), 1 / WALK_EASE_DEGREE))
    const swapAt = arriveAt + POSE_WAIT
    // El balanceo (más su asentamiento de 0.3 s) termina antes de llegar.
    const steps = Math.max(1, Math.floor((arriveAt - 0.3) / STEP))
    const tl = gsap.timeline({
      paused: true,
      delay: START_DELAY,
      onStart: () => {
        walker.style.willChange = 'transform'
        bob.style.willChange = 'transform'
      },
      onComplete: () => {
        walker.style.willChange = ''
        bob.style.willChange = ''
      },
    })

    // Recorrido: solo translateX, frenando suave al final.
    const walk = gsap.to(walker, { x: 0, duration: WALK_DURATION, ease: WALK_EASE })
    tl.add(walk, 0)

    // Balanceo: sube y baja una vez por paso, inclinándose alternado hacia cada lado.
    tl.fromTo(
      bob,
      { y: 0 },
      { y: -7, duration: STEP / 2, ease: 'sine.inOut', yoyo: true, repeat: steps * 2 - 1 },
      0,
    )
    tl.fromTo(
      bob,
      { rotation: -1.5 },
      { rotation: 1.5, duration: STEP, ease: 'sine.inOut', yoyo: true, repeat: steps - 1 },
      0,
    )
    // Al llegar se detiene el balanceo y se aplana la postura.
    tl.to(bob, { y: 0, rotation: 0, duration: 0.3, ease: 'power2.out' }, steps * STEP)
    // Giro corto centrado en el cambio de pose (solo transform).
    tl.to(bob, { scaleX: 0.9, duration: TURN / 2, ease: 'sine.inOut', yoyo: true, repeat: 1 }, swapAt - TURN / 2)
    // Cambio a saludando sin transición (evita el fantasma). Corta la cola del recorrido:
    // el salto restante es de ARRIVE_PX como máximo y queda oculto por el giro.
    tl.call(
      () => {
        walk.kill()
        gsap.set(walker, { x: 0 })
        // flushSync: la pose cambia en este mismo frame, junto con el centro del giro.
        flushSync(() => setPose('saludando'))
      },
      [],
      swapAt,
    )

    // Arranca cuando las imágenes están decodificadas, así el primer paso no se traba.
    let cancelled = false
    const imgs = Array.from(walker.querySelectorAll('img'))
    Promise.all(imgs.map((img) => img.decode().catch(() => undefined))).then(() => {
      if (!cancelled) tl.play()
    })

    return () => {
      cancelled = true
      tl.kill()
      walker.style.willChange = ''
      bob.style.willChange = ''
    }
  }, [fadeOnly, skipped])

  return (
    <div className="felpa">
      <div ref={walkerRef} className="felpa__walker">
        {/* Sombra de contacto: acompaña la caminata pero no el balanceo. */}
        <div className="felpa__shadow" aria-hidden="true" />
        <div ref={bobRef} className="felpa__bob">
          <FelpaFigure pose={pose} />
        </div>
      </div>
    </div>
  )
}
