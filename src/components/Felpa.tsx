import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { gsap } from 'gsap'
import { introStore, useIntroDone, useScrollPose } from '../hooks/useIntroStore'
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
  senalando: {
    src: '/assets/felpa/felpa_senalando.png',
    width: 386,
    height: 931,
    alt: 'Muñeco de felpa de pelo oscuro y traje negro, de frente, señalando hacia arriba con el índice',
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
/** Duración aproximada de un paso (s); se ajusta para que entren pasos enteros hasta la llegada. */
const STEP = 0.45
/** Balanceo: rebote vertical (px) e inclinación (grados) por paso. */
const BOB_Y = 7
const BOB_ROT = 1.5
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
  // La escena de scroll ("Quién soy") puede imponer otra pose; null = la de la intro.
  const scrollPose = useScrollPose()
  const shownPose = scrollPose ?? pose
  const walkerRef = useRef<HTMLDivElement>(null)
  const bobRef = useRef<HTMLDivElement>(null)
  const lastScrollPose = useRef(scrollPose)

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
      const ready = () => introStore.setFelpaReady()
      const fade = skipped
        ? gsap.to(walker, { autoAlpha: 1, duration: 0.3, ease: 'power1.out', onComplete: ready })
        : gsap.to(walker, { autoAlpha: 1, duration: 0.8, delay: START_DELAY, ease: 'power1.out', onComplete: ready })
      return () => {
        fade.kill()
      }
    }

    // Instante exacto en que le quedan ARRIVE_PX: (1 - t/T)^grado · distancia = ARRIVE_PX.
    const distance = Math.max(1, Math.abs(gsap.getProperty(walker, 'x') as number))
    const arriveAt =
      WALK_DURATION * (1 - Math.pow(Math.min(1, ARRIVE_PX / distance), 1 / WALK_EASE_DEGREE))
    const swapAt = arriveAt + POSE_WAIT
    // Pasos enteros hasta la llegada: el balanceo dura exactamente lo mismo que la caminata.
    const steps = Math.max(1, Math.round(arriveAt / STEP))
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

    // Balanceo: un reloj de pasos p va de 0 a `steps` en forma lineal hasta la llegada.
    // y = -BOB_Y·|sin(πp)| (un rebote por paso) y rotación = BOB_ROT·sin(πp) (se inclina
    // alternando de lado). Ambos valen 0 en cada p entero, así que en la llegada la felpa
    // queda en fase neutra por construcción. En el último paso la amplitud baja a 0 para
    // que no frene en seco.
    const setY = gsap.quickSetter(bob, 'y', 'px') as (value: number) => void
    const setRot = gsap.quickSetter(bob, 'rotation', 'deg') as (value: number) => void
    const gait = { p: 0 }
    tl.to(
      gait,
      {
        p: steps,
        duration: arriveAt,
        ease: 'none',
        onUpdate: () => {
          const amp = Math.min(1, steps - gait.p)
          const wave = Math.sin(Math.PI * gait.p)
          setY(-BOB_Y * amp * Math.abs(wave))
          setRot(BOB_ROT * amp * wave)
        },
        onComplete: () => {
          setY(0)
          setRot(0)
        },
      },
      0,
    )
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
        // Ya saluda: se libera el scroll.
        introStore.setFelpaReady()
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

  // Cambio de pose impuesto por el scroll: mismo cambio limpio (sin superponer imágenes)
  // más el giro corto en scaleX. Sin giro con reduced motion.
  useEffect(() => {
    if (lastScrollPose.current === scrollPose) return
    lastScrollPose.current = scrollPose
    const bob = bobRef.current
    if (!bob || reduced) return
    const turn = gsap.fromTo(
      bob,
      { scaleX: 0.9 },
      { scaleX: 1, duration: TURN, ease: 'sine.out', overwrite: 'auto' },
    )
    return () => {
      turn.kill()
      gsap.set(bob, { scaleX: 1 })
    }
  }, [scrollPose, reduced])

  return (
    <div className="felpa">
      <div ref={walkerRef} className="felpa__walker">
        {/* Sombra de contacto: acompaña la caminata pero no el balanceo. */}
        <div className="felpa__shadow" aria-hidden="true" />
        <div ref={bobRef} className="felpa__bob">
          <FelpaFigure pose={shownPose} />
        </div>
      </div>
    </div>
  )
}
