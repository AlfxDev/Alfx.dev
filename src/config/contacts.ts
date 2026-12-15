/**
 * Única fuente de datos de contacto del portfolio.
 * Cualquier componente que muestre contacto debe leer de acá.
 */
export interface Contacts {
  github: string
  /** Temporal: reemplazar por el email definitivo. */
  email: string
  whatsapp: string
  linkedin: string | null
}

export const contacts: Contacts = {
  github: 'https://github.com/AlfxDev',
  email: 'cascoale43@gmail.com',
  whatsapp: 'https://wa.me/5493725446392?text=Hola%20Alejandro%2C%20vi%20tu%20portfolio',
  linkedin: null,
}
