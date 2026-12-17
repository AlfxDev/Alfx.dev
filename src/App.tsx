import Intro from './sections/Intro'
import Felpa from './components/Felpa'
import { useReducedMotion } from './hooks/useReducedMotion'
import { useSmoothScroll } from './hooks/useSmoothScroll'

export default function App() {
  const reducedMotion = useReducedMotion()
  useSmoothScroll(!reducedMotion)

  return (
    <main>
      <Intro />
      <Felpa />
    </main>
  )
}
