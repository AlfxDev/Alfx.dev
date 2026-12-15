/**
 * Copy de "Quién soy". Editable sin tocar componentes.
 * Las líneas aparecen con el scroll, dentro del cono de luz, en este orden.
 */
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
