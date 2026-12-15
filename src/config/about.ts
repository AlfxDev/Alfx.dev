/**
 * Copy del portfolio: héroe y sección "Quién soy". Editable sin tocar componentes.
 */
export interface Hero {
  /** Nombre grande, a la izquierda. */
  name: string
  /** Debajo del nombre. */
  role: string
  /** Línea corta en primera persona, a la derecha. */
  line: string
}

export const hero: Hero = {
  name: 'Alejandro Casco',
  role: 'Desarrollador full-stack Junior',
  line: 'Construyo productos web de punta a punta: diseño, código y base de datos.',
}

/** "Quién soy": las líneas entran con el scroll en este orden. */
export interface About {
  /** Encabezado principal (grande). */
  name: string
  /** Debajo del nombre. */
  handle: string
  /** Resto de las líneas, en orden de aparición. */
  lines: string[]
}

export const about: About = {
  name: 'Alejandro Fabián Casco',
  handle: 'Alfx.dev',
  lines: [
    'Desarrollador full-stack Junior',
    'Tecnicatura Superior en Desarrollo de Software, egreso 2026',
    'Colonias Unidas, Chaco, Argentina',
  ],
}
