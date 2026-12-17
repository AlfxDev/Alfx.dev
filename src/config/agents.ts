import type { Text } from '../i18n/lang'

/** Mini agentes del enjambre: cada cursor tiene nombre (su rol), color y carita propios. */
export type Face = 'smile' | 'grin' | 'wink' | 'focus' | 'wow'

export interface Agent {
  name: Text
  color: string
  /** Color del texto y la carita sobre `color` (oscuro en los colores claros). */
  ink: string
  face: Face
}

export const AGENTS: Agent[] = [
  { name: { es: 'Diseño', en: 'Design' }, color: '#ff5c8a', ink: '#ffffff', face: 'smile' },
  { name: { es: 'Código', en: 'Code' }, color: '#7c6cff', ink: '#ffffff', face: 'grin' },
  { name: { es: 'Datos', en: 'Data' }, color: '#22c55e', ink: '#062b14', face: 'focus' },
  { name: { es: 'Deploy', en: 'Deploy' }, color: '#f59e0b', ink: '#2b1a00', face: 'wink' },
  { name: { es: 'QA', en: 'QA' }, color: '#06b6d4', ink: '#03262d', face: 'wow' },
  { name: { es: 'UX', en: 'UX' }, color: '#ec4899', ink: '#ffffff', face: 'grin' },
  { name: { es: 'API', en: 'API' }, color: '#a3e635', ink: '#1b2a03', face: 'smile' },
  { name: { es: 'Mobile', en: 'Mobile' }, color: '#3b82f6', ink: '#ffffff', face: 'wink' },
  { name: { es: 'Tests', en: 'Tests' }, color: '#f97316', ink: '#2b1100', face: 'focus' },
  { name: { es: 'Web', en: 'Web' }, color: '#14b8a6', ink: '#03251f', face: 'smile' },
  { name: { es: 'Infra', en: 'Infra' }, color: '#eab308', ink: '#2a2000', face: 'wow' },
  { name: { es: 'Docs', en: 'Docs' }, color: '#a78bfa', ink: '#1c0f3d', face: 'grin' },
  { name: { es: 'Seguridad', en: 'Security' }, color: '#ef4444', ink: '#ffffff', face: 'focus' },
  { name: { es: 'Perf', en: 'Perf' }, color: '#10b981', ink: '#032a1e', face: 'wink' },
]
