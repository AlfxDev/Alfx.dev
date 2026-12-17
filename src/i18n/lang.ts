import { useSyncExternalStore } from 'react'

/**
 * Idioma de la página (español o inglés).
 * Se recuerda la elección; la primera vez se elige según el idioma del navegador.
 * Al cambiar, se actualizan el `lang` del documento, el título de la pestaña y la descripción.
 */
export type Lang = 'es' | 'en'

/** Un texto en los dos idiomas. */
export interface Text {
  es: string
  en: string
}

const KEY = 'alfx:lang'
const listeners = new Set<() => void>()

function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'es' || saved === 'en') return saved
  } catch {
    /* modo privado */
  }
  const nav = (navigator.languages?.[0] ?? navigator.language ?? 'es').toLowerCase()
  return nav.startsWith('es') ? 'es' : 'en'
}

let lang: Lang = initial()

const META: Record<Lang, { title: string; description: string }> = {
  es: {
    title: 'Alejandro · Desarrollador Full-Stack & Mobile | alfx.dev',
    description:
      'Portfolio de Alejandro, desarrollador full-stack y mobile de Chaco, Argentina. Apps con React Native y sistemas web con Next.js y Supabase: Unidas Market, Biblioteca Virtual y MeccaGym App.',
  },
  en: {
    title: 'Alejandro · Full-Stack & Mobile Developer | alfx.dev',
    description:
      'Portfolio of Alejandro, a full-stack and mobile developer from Chaco, Argentina. React Native apps and web systems with Next.js and Supabase: Unidas Market, Biblioteca Virtual and MeccaGym App.',
  },
}

function applyDocument() {
  document.documentElement.lang = lang
  document.title = META[lang].title
  document.querySelector('meta[name="description"]')?.setAttribute('content', META[lang].description)
}
applyDocument()

export const i18n = {
  get: () => lang,
  set(next: Lang) {
    if (next === lang) return
    lang = next
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* modo privado */
    }
    applyDocument()
    listeners.forEach((fn) => fn())
  },
  subscribe(fn: () => void) {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  },
}

/** Idioma actual (React). */
export function useLang() {
  return useSyncExternalStore(i18n.subscribe, i18n.get)
}

/** Elige el texto del idioma actual. */
export const tr = (text: Text, l: Lang = lang) => text[l]
