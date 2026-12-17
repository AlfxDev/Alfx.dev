/** Datos de los proyectos que muestra el portfolio. */
export interface Shot {
  src: string
  alt: string
  caption: string
}

export const unidasMarket = {
  url: 'https://unidasmarketweb.vercel.app',
  /** La primera es la principal; las otras quedan detrás. Viven en public/assets/unidas/. */
  shots: [
    {
      src: 'assets/unidas/inicio.webp',
      alt: 'Pantalla de inicio de Unidas Market: buscador, categorías y productos destacados del día',
      caption: 'Comprador · Inicio',
    },
    {
      src: 'assets/unidas/vendedor-productos.webp',
      alt: 'Panel del vendedor en Unidas Market: lista de productos con precio, estado, edición y código QR',
      caption: 'Vendedor · Mis productos',
    },
    {
      src: 'assets/unidas/seguridad.webp',
      alt: 'Pantalla de seguridad y privacidad de Unidas Market con opciones de cuenta y visibilidad',
      caption: 'Seguridad y privacidad',
    },
  ] satisfies Shot[],
}
