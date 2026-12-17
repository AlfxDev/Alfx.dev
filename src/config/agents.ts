/** Mini agentes del enjambre: cada cursor tiene nombre (su rol), color y carita propios. */
export type Face = 'smile' | 'grin' | 'wink' | 'focus' | 'wow'

export interface Agent {
  name: string
  color: string
  /** Color del texto y la carita sobre `color` (oscuro en los colores claros). */
  ink: string
  face: Face
}

export const AGENTS: Agent[] = [
  { name: 'Diseño', color: '#ff5c8a', ink: '#ffffff', face: 'smile' },
  { name: 'Código', color: '#7c6cff', ink: '#ffffff', face: 'grin' },
  { name: 'Datos', color: '#22c55e', ink: '#062b14', face: 'focus' },
  { name: 'Deploy', color: '#f59e0b', ink: '#2b1a00', face: 'wink' },
  { name: 'QA', color: '#06b6d4', ink: '#03262d', face: 'wow' },
  { name: 'UX', color: '#ec4899', ink: '#ffffff', face: 'grin' },
  { name: 'API', color: '#a3e635', ink: '#1b2a03', face: 'smile' },
  { name: 'Mobile', color: '#3b82f6', ink: '#ffffff', face: 'wink' },
  { name: 'Tests', color: '#f97316', ink: '#2b1100', face: 'focus' },
  { name: 'Web', color: '#14b8a6', ink: '#03251f', face: 'smile' },
  { name: 'Infra', color: '#eab308', ink: '#2a2000', face: 'wow' },
  { name: 'Docs', color: '#a78bfa', ink: '#1c0f3d', face: 'grin' },
  { name: 'Seguridad', color: '#ef4444', ink: '#ffffff', face: 'focus' },
  { name: 'Perf', color: '#10b981', ink: '#032a1e', face: 'wink' },
]
