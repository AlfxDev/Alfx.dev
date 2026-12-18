import { useLang } from './lang'
import type { Lang } from './lang'

/**
 * Textos de la interfaz en español e inglés. Los de los proyectos viven en config/projects.ts.
 * Lo que va entre **dobles asteriscos** se resalta.
 */
const es = {
  gate: {
    kicker: 'Portfolio de Alejandro',
    title: 'Este sitio lo arma un equipo de agentes',
    withSound: 'Entrar con sonido',
    noSound: 'Sin sonido',
    hint: 'Mejor con auriculares',
    skip: 'Saltar intro',
  },
  nav: { label: 'Secciones', about: 'Sobre mí', projects: 'Proyectos', contact: 'Contacto', language: 'Idioma' },
  hero: {
    role: 'Desarrollador Full-Stack & Mobile',
    location: 'Chaco, Argentina',
    available: 'Disponible para proyectos',
    photoAlt: 'Alejandro, desarrollador full-stack y mobile',
  },
  /** Etiquetas de los bocetos (y de lo que dicen los agentes). */
  sketch: {
    logo: 'logo',
    menu: 'menú',
    headline: 'titular xl',
    name: 'nombre',
    location: 'ubicación',
    photo: 'foto',
    label: 'etiqueta',
    title: 'título',
    paragraph: 'párrafo',
    buttons: 'botones',
    meta: 'meta',
    card: 'tarjeta',
    section: 'sección',
    status: 'estado',
    facts: 'datos',
    shots: 'capturas',
    features: 'características',
    stack: 'stack',
    link: 'enlace',
    terminal: 'terminal',
  },
  /** Lo que hacen los agentes, delante de la etiqueta del bloque. */
  agentDoes: { build: 'armando', review: 'revisando', move: 'moviendo', deploy: 'deploy' },
  about: {
    eyebrow: 'Sobre mí',
    title: 'Hola, soy Alejandro',
    lead: 'Construyo apps y sistemas web para comercios, instituciones y comunidades locales. Hoy desarrollo **Unidas Market**, un marketplace hiperlocal para Colonias Unidas, Chaco.',
    whatsapp: 'Escribime por WhatsApp',
    location: 'Chaco, Argentina',
    skillsLabel: 'Lo que hago',
    skills: [
      { title: 'Apps móviles', text: 'React Native y Expo, con mapas, QR y tiempo real.' },
      { title: 'Sistemas web', text: 'Next.js y React, en Vercel o en servidor propio.' },
      { title: 'Datos y backend', text: 'Supabase, PostgreSQL y Firebase, con seguridad por filas.' },
      { title: 'En producción', text: 'Tres proyectos funcionando este año con usuarios reales.' },
    ],
  },
  projects: {
    section: 'Proyectos',
    visit: 'Ver',
    stackLabel: 'Tecnologías',
  },
  closing: {
    eyebrow: '¿Construimos lo próximo?',
    title: 'Hablemos',
    lead: 'Si tenés un comercio, una institución o una idea que necesita una app o un sistema web, escribime y lo armamos juntos.',
    whatsapp: 'Escribime por WhatsApp',
    terminalLabel: 'Terminal: build, lint y deploy completos. alfx.dev está en producción.',
    live: 'alfx.dev está en producción',
    builtBy: (n: number) => `Construido por ${n} agentes`,
    directedBy: 'dirigidos por',
  },
  sound: {
    on: 'Sonido on',
    off: 'Sonido off',
    openOn: 'Sonido prendido: abrir controles',
    openOff: 'Sonido apagado: abrir controles',
    music: 'Volumen de la música',
  },
  you: { label: 'Vos', hello: '¡hola!' },
}

type Strings = typeof es

const en: Strings = {
  gate: {
    kicker: "Alejandro's portfolio",
    title: 'This site is built by a team of agents',
    withSound: 'Enter with sound',
    noSound: 'No sound',
    hint: 'Best with headphones',
    skip: 'Skip intro',
  },
  nav: { label: 'Sections', about: 'About', projects: 'Projects', contact: 'Contact', language: 'Language' },
  hero: {
    role: 'Full-Stack & Mobile Developer',
    location: 'Chaco, Argentina',
    available: 'Available for projects',
    photoAlt: 'Alejandro, full-stack and mobile developer',
  },
  sketch: {
    logo: 'logo',
    menu: 'menu',
    headline: 'xl headline',
    name: 'name',
    location: 'location',
    photo: 'photo',
    label: 'label',
    title: 'title',
    paragraph: 'paragraph',
    buttons: 'buttons',
    meta: 'meta',
    card: 'card',
    section: 'section',
    status: 'status',
    facts: 'facts',
    shots: 'screenshots',
    features: 'features',
    stack: 'stack',
    link: 'link',
    terminal: 'terminal',
  },
  agentDoes: { build: 'building', review: 'reviewing', move: 'moving', deploy: 'deploy' },
  about: {
    eyebrow: 'About me',
    title: "Hi, I'm Alejandro",
    lead: "I build apps and web systems for local businesses, institutions and communities. Right now I'm developing **Unidas Market**, a hyperlocal marketplace for Colonias Unidas, Chaco.",
    whatsapp: 'Message me on WhatsApp',
    location: 'Chaco, Argentina',
    skillsLabel: 'What I do',
    skills: [
      { title: 'Mobile apps', text: 'React Native and Expo, with maps, QR codes and real-time updates.' },
      { title: 'Web systems', text: 'Next.js and React, on Vercel or dedicated hosting.' },
      { title: 'Data & backend', text: 'Supabase, PostgreSQL and Firebase, with row-level security.' },
      { title: 'In production', text: 'Three projects live this year, used by real people.' },
    ],
  },
  projects: {
    section: 'Projects',
    visit: 'Visit',
    stackLabel: 'Technologies',
  },
  closing: {
    eyebrow: 'Shall we build what’s next?',
    title: "Let's talk",
    lead: 'If you run a business or an institution, or have an idea that needs an app or a web system, drop me a line and we’ll build it together.',
    whatsapp: 'Message me on WhatsApp',
    terminalLabel: 'Terminal: build, lint and deploy complete. alfx.dev is live.',
    live: 'alfx.dev is live',
    builtBy: (n: number) => `Built by ${n} agents`,
    directedBy: 'directed by',
  },
  sound: {
    on: 'Sound on',
    off: 'Sound off',
    openOn: 'Sound on: open controls',
    openOff: 'Sound off: open controls',
    music: 'Music volume',
  },
  you: { label: 'You', hello: 'hi!' },
}

export const STRINGS: Record<Lang, Strings> = { es, en }

/** Textos de la interfaz en el idioma actual (React). */
export function useT() {
  return STRINGS[useLang()]
}
