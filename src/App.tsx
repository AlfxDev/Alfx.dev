import { useEffect, useRef } from 'react'
import Intro from './sections/Intro'
import { Gallery, LightSceneStatic, RevealText } from './sections/LightScene'
import { useIntroDone } from './hooks/useIntroStore'
import { useLightScene } from './hooks/useLightScene'
import { useReducedMotion } from './hooks/useReducedMotion'
import { useSmoothScroll } from './hooks/useSmoothScroll'

/**
 * Rama lamparas: después de la intro, la lámpara queda encendida y el scroll revela los
 * datos dentro de su luz; después la cámara se aleja y aparecen las lámparas con los
 * proyectos. La felpa no se monta (sus archivos siguen en el repo).
 */
export default function App() {
  const reducedMotion = useReducedMotion()
  const introDone = useIntroDone()
  // Scroll bloqueado hasta que la lámpara termina de encenderse (o se salta la intro).
  useSmoothScroll(!reducedMotion, !introDone)

  const stageRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const itemsRef = useRef<HTMLElement[]>([])
  const galleryInView = useLightScene({
    stageRef,
    worldRef,
    itemsRef,
    enabled: introDone && !reducedMotion,
  })

  // La intro siempre arranca arriba: sin restaurar el scroll de la visita anterior.
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
  }, [])

  return (
    <main>
      <div ref={stageRef} className="stage">
        {/* Mundo: la cámara (scale + translate) se aplica acá. */}
        <div ref={worldRef} className="world">
          {!reducedMotion && <Gallery focusable={galleryInView} />}
          <Intro />
          {!reducedMotion && <RevealText itemsRef={itemsRef} />}
          {!reducedMotion && <div className="room-light" aria-hidden="true" />}
        </div>
      </div>
      {reducedMotion && <LightSceneStatic />}
    </main>
  )
}
