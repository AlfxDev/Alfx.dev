import Intro from './sections/Intro'
import { SoundToggle } from './components/SoundToggle'
import { UserAgent } from './components/UserAgent'
import Hero from './sections/Hero'
import About from './sections/About'
import Projects from './sections/Projects'
import Closing from './sections/Closing'
import { useReducedMotion } from './hooks/useReducedMotion'
import { useSmoothScroll } from './hooks/useSmoothScroll'
import { useT } from './i18n/strings'

export default function App() {
  const reducedMotion = useReducedMotion()
  const t = useT()
  useSmoothScroll(!reducedMotion)

  return (
    <>
      <Intro />
      <SoundToggle />
      <UserAgent label={t.you.label} hello={t.you.hello} />
      <main>
        <Hero />
        <About />
        <Projects />
        <Closing />
      </main>
    </>
  )
}
