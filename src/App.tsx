import Hero from './sections/Hero'
import { useReducedMotion } from './hooks/useReducedMotion'
import { useSmoothScroll } from './hooks/useSmoothScroll'

/**
 * Rama cursor-tracking: el héroe con seguimiento de cursor reemplaza a la intro de la
 * lámpara y a la prueba de "Quién soy". Sus archivos (Intro, Felpa, About) siguen en el
 * repo, sin montar.
 */
export default function App() {
  const reducedMotion = useReducedMotion()
  useSmoothScroll(!reducedMotion)

  return (
    <main>
      <Hero />
    </main>
  )
}
