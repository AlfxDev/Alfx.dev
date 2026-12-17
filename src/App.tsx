import Intro from './sections/Intro'
import { SoundToggle } from './components/SoundToggle'
import { UserAgent } from './components/UserAgent'
import Hero from './sections/Hero'
import About from './sections/About'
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
      <SoundToggle />
      <UserAgent />
      <main>
        <Hero />
        <About />
        <Projects />
        <Closing />
      </main>
    </>
  )
}
