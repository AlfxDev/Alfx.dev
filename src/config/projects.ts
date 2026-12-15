/**
 * Proyectos que cuelgan como cuadros en la sala. Editable sin tocar componentes.
 * `url`: enlace del cuadro (placeholder "#" hasta tener las URLs reales).
 * `image`: captura real de la app (opcional). Sin imagen, el cuadro muestra un
 * degradé oscuro con el nombre del proyecto.
 */
export interface Project {
  id: string
  name: string
  url: string
  image?: string
}

export const projects: Project[] = [
  { id: 'meccagym', name: 'MeccaGym App', url: '#' },
  { id: 'biblioteca', name: 'Biblioteca Virtual', url: '#' },
  { id: 'unidas', name: 'Unidas Market', url: '#' },
]
