import Intro from './sections/Intro'
import Hero from './sections/Hero'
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
      </main>
    </>
  )
}
