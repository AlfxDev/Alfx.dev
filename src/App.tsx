import { useEffect, useRef } from 'react'
import Intro from './sections/Intro'
import Felpa from './components/Felpa'
import { AboutScene, AboutStatic } from './sections/About'
import { useFelpaReady } from './hooks/useIntroStore'
import { useReducedMotion } from './hooks/useReducedMotion'
import { useSmoothScroll } from './hooks/useSmoothScroll'

export default function App() {
  const reducedMotion = useReducedMotion()
  const felpaReady = useFelpaReady()
  // Scroll bloqueado hasta que la felpa llegó y saluda (también con "Saltar intro").
  useSmoothScroll(!reducedMotion, !felpaReady)
  const stageRef = useRef<HTMLDivElement>(null)

  // La intro siempre arranca arriba: sin restaurar el scroll de la visita anterior.
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
  }, [])

  return (
    <main>
      {/* Escenario: la escena de scroll lo fija y anima los mismos nodos de la intro. */}
      <div ref={stageRef} className="stage">
        <Intro />
        <Felpa />
        {!reducedMotion && <AboutScene stageRef={stageRef} />}
      </div>
      {reducedMotion && <AboutStatic />}
    </main>
  )
}
