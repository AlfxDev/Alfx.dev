import { useEffect, useState, type RefObject } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/** Recorrido fijado: los datos ocupan los primeros 200 % (4 de 10 unidades). */
const PIN_LENGTH = '+=500%'
/** Unidades de la timeline (progreso × TOTAL). */
const TOTAL = 10
/** Cada dato ocupa una unidad: entra, se queda y sale hacia arriba. */
const ITEM_SLOT = 1
/** Cámara hacia atrás. */
const CAMERA_AT = 4.2
const CAMERA_DUR = 1.2
/** Encendido de cada lámpara de la galería y de toda la sala. */
const LAMP_ON_AT = [5.8, 7.0, 8.2]
const FLICKERS = [2, 1, 3]
const ALL_ON_AT = 9.3

/** Encendido con 1 a 3 parpadeos cortos (solo --lamp → opacity). */
function lampOn(el: HTMLElement, flickers: number) {
  gsap.killTweensOf(el)
  const tl = gsap.timeline()
  for (let i = 0; i < flickers; i++) {
    tl.to(el, { '--lamp': gsap.utils.random(0.55, 0.95), duration: 0.04, ease: 'none' })
    tl.to(el, { '--lamp': gsap.utils.random(0, 0.12), duration: gsap.utils.random(0.05, 0.1), ease: 'none' })
    tl.to({}, { duration: gsap.utils.random(0.03, 0.09) })
  }
  tl.to(el, { '--lamp': 1, duration: 0.45, ease: 'power2.out' })
}

function lampOff(el: HTMLElement) {
  gsap.killTweensOf(el)
  gsap.to(el, { '--lamp': 0, duration: 0.25, ease: 'power1.out' })
}

/** Parpadeo conjunto al encender toda la sala. */
function groupFlicker(el: HTMLElement) {
  gsap.killTweensOf(el)
  gsap
    .timeline()
    .to(el, { '--lamp': 0.35, duration: 0.05, ease: 'none' })
    .to(el, { '--lamp': 1, duration: 0.35, ease: 'power2.out' })
}

interface Options {
  stageRef: RefObject<HTMLDivElement | null>
  worldRef: RefObject<HTMLDivElement | null>
  itemsRef: RefObject<HTMLElement[]>
  enabled: boolean
}

/**
 * Escena con scroll: fija el escenario y con scrub revela los datos dentro del cono,
 * mueve la cámara hacia atrás y enciende las lámparas de la galería una por una.
 * Devuelve true cuando la galería ya está a la vista (para habilitar el foco de los cuadros).
 */
export function useLightScene({ stageRef, worldRef, itemsRef, enabled }: Options): boolean {
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    const stage = stageRef.current
    const world = worldRef.current
    if (!enabled || !stage || !world) return

    const items = itemsRef.current ?? []
    const floor = stage.querySelector<HTMLElement>('.scene__floor')
    const vignette = stage.querySelector<HTMLElement>('.scene__vignette')
    const room = stage.querySelector<HTMLElement>('.room-light')
    const lamps = Array.from(stage.querySelectorAll<HTMLElement>('[data-glamp]'))
    const cssNumber = (name: string) =>
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name))

    const state = { on: lamps.map(() => false), all: false, revealed: false }
    const sync = (t: number) => {
      lamps.forEach((el, i) => {
        const on = t >= LAMP_ON_AT[i]
        if (on === state.on[i]) return
        state.on[i] = on
        if (on) lampOn(el, FLICKERS[i])
        else lampOff(el)
      })
      const all = t >= ALL_ON_AT
      if (all !== state.all) {
        state.all = all
        if (all) {
          lamps.forEach(groupFlicker)
          if (room) gsap.to(room, { opacity: 1, duration: 0.9, ease: 'power2.out', overwrite: 'auto' })
        } else if (room) {
          gsap.to(room, { opacity: 0, duration: 0.4, ease: 'power1.out', overwrite: 'auto' })
        }
      }
      const rev = t >= CAMERA_AT + CAMERA_DUR * 0.6
      if (rev !== state.revealed) {
        state.revealed = rev
        setRevealed(rev)
      }
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: stage,
          start: 'top top',
          end: PIN_LENGTH,
          pin: true,
          scrub: 0.5,
          invalidateOnRefresh: true,
          onUpdate: (self) => sync(self.progress * TOTAL),
        },
      })

      // 1. Datos: entran desde abajo hacia la luz y salen por arriba al cambiar.
      items.forEach((el, i) => {
        const start = i * ITEM_SLOT
        tl.fromTo(el, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }, start + 0.1)
        tl.to(el, { opacity: 0, y: -90, duration: 0.35, ease: 'power2.in' }, start + 0.85)
      })

      // 2. Cámara hacia atrás: scale y desplazamiento según variables CSS por pantalla.
      tl.fromTo(
        world,
        { x: 0, y: 0, scale: 1 },
        {
          x: () => (cssNumber('--cam-x') / 100) * window.innerWidth,
          y: () => (cssNumber('--cam-y') / 100) * window.innerHeight,
          scale: () => cssNumber('--cam-scale'),
          duration: CAMERA_DUR,
          ease: 'power2.inOut',
        },
        CAMERA_AT,
      )
      // El viñeteado de la intro se centra en la primera lámpara: se va al abrir el plano.
      if (vignette) tl.fromTo(vignette, { opacity: 1 }, { opacity: 0, duration: 0.6 }, CAMERA_AT)
      // En celular las lámparas cuelgan por debajo: el piso de la intro se desvanece.
      if (floor) tl.fromTo(floor, { opacity: 1 }, { opacity: () => cssNumber('--cam-floor'), duration: 0.8 }, CAMERA_AT + 0.2)

      tl.to({}, { duration: 0.001 }, TOTAL)
    }, stage)

    return () => {
      ctx.revert()
      lamps.forEach((el) => {
        gsap.killTweensOf(el)
        el.style.setProperty('--lamp', '0')
      })
      if (room) {
        gsap.killTweensOf(room)
        room.style.opacity = ''
      }
      setRevealed(false)
    }
  }, [enabled, stageRef, worldRef, itemsRef])

  return revealed
}
