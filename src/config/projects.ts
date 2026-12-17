/** Datos de los proyectos que muestra el portfolio, en el orden en que aparecen. */
export interface Shot {
  src: string
  alt: string
  caption: string
  width: number
  height: number
}

export interface Project {
  id: string
  name: string
  eyebrow: string
  /** Texto del estado; `live` pinta el punto verde. */
  status: string
  live: boolean
  /** Párrafo principal. Lo que va entre **dobles asteriscos** se resalta. */
  lead: string
  /** Datos cortos debajo del párrafo (duración, financiación...). */
  facts?: string[]
  features: { title: string; text: string }[]
  stack: string[]
  url: string
  /** `phone`: capturas de app en marcos de celular. `web`: navegador + celular encima. */
  device: 'phone' | 'web'
  /** Viven en public/assets/<proyecto>/. La primera es la principal. Vacío = boceto sin imagen. */
  shots: Shot[]
  /** Solo para `web`: hasta dos capturas de celular encima de las ventanas (la primera adelante). */
  mobile?: Shot[]
}

const phone = (src: string, alt: string, caption: string): Shot => ({ src, alt, caption, width: 738, height: 1500 })
const desk = (src: string, alt: string, caption: string): Shot => ({ src, alt, caption, width: 1340, height: 611 })
const mobile = (src: string, alt: string): Shot => ({ src, alt, caption: 'Celular', width: 592, height: 1074 })

export const PROJECTS: Project[] = [
  {
    id: 'unidas-market',
    name: 'Unidas Market',
    eyebrow: 'Proyecto destacado',
    status: 'En producción · v1.2.0.0',
    live: true,
    lead: 'Un marketplace hiperlocal que conecta a los comercios del barrio con sus compradores en **Colonias Unidas, Chaco**.',
    features: [
      { title: 'Mapas', text: 'OpenStreetMap y Leaflet para encontrar comercios cerca.' },
      { title: 'Códigos QR', text: 'Generación y escaneo por producto y por tienda.' },
      { title: 'Tiempo real', text: 'Notificaciones dentro de la app con Supabase Realtime.' },
      { title: 'Reseñas', text: 'Sistema de reseñas con control de privacidad.' },
      { title: 'Panel del vendedor', text: 'Productos, visitas, contactos por WhatsApp y seguidores.' },
      { title: 'Seguridad', text: 'Row-Level Security en todas las tablas.' },
    ],
    stack: ['React Native', 'Expo SDK 51', 'TypeScript', 'Supabase', 'PostgreSQL'],
    url: 'https://unidasmarketweb.vercel.app',
    device: 'phone',
    shots: [
      phone(
        'assets/unidas/inicio.webp',
        'Pantalla de inicio de Unidas Market: buscador, categorías y productos destacados del día',
        'Comprador · Inicio',
      ),
      phone(
        'assets/unidas/vendedor-productos.webp',
        'Panel del vendedor en Unidas Market: lista de productos con precio, estado, edición y código QR',
        'Vendedor · Mis productos',
      ),
      phone(
        'assets/unidas/seguridad.webp',
        'Pantalla de seguridad y privacidad de Unidas Market con opciones de cuenta y visibilidad',
        'Seguridad y privacidad',
      ),
    ],
  },
  {
    id: 'biblioteca-virtual',
    name: 'Biblioteca Virtual',
    eyebrow: 'Educación · IES Intendente Hugo Herrera',
    status: 'En producción',
    live: true,
    lead: 'El repositorio digital del instituto: **apuntes, TPs y reglamentos** ordenados por carrera, año y materia, con acceso para estudiantes, docentes y administradores.',
    facts: ['8 meses de desarrollo', 'Financiado por la institución'],
    features: [
      { title: '3 roles', text: 'Estudiante, docente y administrador, cada uno con sus permisos.' },
      { title: '5 carreras', text: 'Contenido organizado por carrera y año.' },
      { title: '141 materias', text: 'Cada materia con su material propio.' },
      { title: 'Apuntes y TPs', text: 'Apuntes, trabajos prácticos y reglamentos en un solo lugar.' },
      { title: '34 tests', text: 'Pruebas automatizadas que cuidan cada cambio.' },
      { title: 'Supabase', text: 'Base de datos y autenticación de los usuarios.' },
    ],
    stack: ['Next.js', 'TypeScript', 'Supabase', 'Vercel'],
    url: 'https://bibliotecaiescoloniasunidas.com',
    device: 'web',
    shots: [
      desk(
        'assets/biblioteca/recurso.webp',
        'Ficha de un recurso en la Biblioteca Virtual: portada, materia, carrera, fecha de publicación y resumen',
        'Repositorio · ficha de un recurso',
      ),
      desk(
        'assets/biblioteca/repositorio.webp',
        'Listado del repositorio con trabajos prácticos por materia, formato PDF o DOCX y descarga',
        'Repositorio',
      ),
      desk(
        'assets/biblioteca/carreras.webp',
        'Página de carreras de la Biblioteca Virtual con los profesorados del instituto',
        'Carreras',
      ),
    ],
    mobile: [
      mobile(
        'assets/biblioteca/celular-carreras.webp',
        'Carreras en el celular: el Profesorado en Física desplegado con las materias de primer año',
      ),
      mobile('assets/biblioteca/celular-repositorio.webp', 'Repositorio en el celular con filtros y documentos por materia'),
    ],
  },
  {
    id: 'meccagym',
    name: 'MeccaGym App',
    eyebrow: 'Gestión · Gimnasio',
    status: 'En producción',
    live: true,
    lead: 'La plataforma para gestionar el gimnasio: un **portal para los profesores** y otro **para los socios**, con cuotas, rutinas, dietas y mails automáticos.',
    facts: ['4 meses de desarrollo', 'Infraestructura en planes gratuitos'],
    features: [
      { title: 'Portal de profesores', text: 'Clientes, rutinas, progreso y nutrición de cada socio.' },
      { title: 'Portal de socios', text: 'Cada socio ve su rutina y su dieta.' },
      { title: 'Rutinas por mesociclo', text: 'Semanas, días y ejercicios con peso y RIR, exportables a PDF.' },
      { title: 'Ejecución en 3D', text: 'Cada ejercicio muestra cómo hacerlo.' },
      { title: 'Nutrición y macros', text: 'Calorías y macros calculados con la fórmula Mifflin-St Jeor.' },
      { title: 'Cuotas y mails', text: 'Vencimientos de cada socio y avisos automáticos por mail.' },
    ],
    stack: ['React', 'Firebase', 'Vercel'],
    url: 'https://meccagymapp.vercel.app',
    device: 'web',
    shots: [
      desk(
        'assets/meccagym/rutinas.webp',
        'Portal de profesores de Mecca Gym: rutina por mesociclo con días, ejercicios, peso, RIR y ejecución en 3D',
        'Profesores · Rutinas',
      ),
      desk(
        'assets/meccagym/clientes.webp',
        'Directorio de clientes de Mecca Gym con el estado de la cuota de cada socio (nombres ocultos)',
        'Profesores · Clientes',
      ),
      desk(
        'assets/meccagym/recetario.webp',
        'Recetario de Mecca Gym con recetas por objetivo, calorías y macros',
        'Recetario',
      ),
    ],
    mobile: [
      mobile(
        'assets/meccagym/celular-ejercicio.webp',
        'Portal de socios en el celular: ejercicio Sentadilla libre con el músculo trabajado en 3D',
      ),
      mobile('assets/meccagym/celular-rutina.webp', 'Portal de socios en el celular: rutina del día con series, repeticiones y peso'),
    ],
  },
]
