import Intro from './sections/Intro'
import Hero from './sections/Hero'
import Projects from './sections/Projects'
import Closing from './sections/Closing'
import { useReducedMotion } from './hooks/useReducedMotion'
import { useSmoothScroll } from './hooks/useSmoothScroll'

export default function App() {
  const reducedMotion = useReducedMotion()
  useSmoothScroll(!reducedMotion)

  return (
    <>
      <Intro />
      <main>
        <Hero />
        <Projects />
        <Closing />
      </main>
    </>
  )
}
