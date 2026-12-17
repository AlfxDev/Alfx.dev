import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'lenis/dist/lenis.css'
// Tipografía fija (Inter variable, alojada en el sitio): misma letra en Windows, Mac, iPhone y Android.
import '@fontsource-variable/inter/wght.css'
import './styles/global.css'
import App from './App'
import { scroll } from './lib/scroll'

// La intro siempre arranca arriba y con el scroll bloqueado hasta que el hero esté armado.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
window.scrollTo(0, 0)
scroll.lock()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
