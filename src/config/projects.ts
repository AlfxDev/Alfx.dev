import {
  Apple,
  BellRing,
  BookOpen,
  CalendarClock,
  Clock,
  Dumbbell,
  FileText,
  FlaskConical,
  GraduationCap,
  Landmark,
  LayoutDashboard,
  Map as MapIcon,
  QrCode,
  ShieldCheck,
  Star,
  Users,
  Wallet,
  Box,
  Library,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Text } from '../i18n/lang'

/** Datos de los proyectos que muestra el portfolio, en el orden en que aparecen. */
export interface Shot {
  src: string
  alt: Text
  caption: Text
  width: number
  height: number
}

export interface Project {
  id: string
  name: string
  eyebrow: Text
  /** Texto del estado; `live` pinta el punto verde. */
  status: Text
  live: boolean
  /** Párrafo principal. Lo que va entre **dobles asteriscos** se resalta. */
  lead: Text
  /** Datos cortos debajo del párrafo (duración, financiación...). */
  facts?: { icon: LucideIcon; text: Text }[]
  features: { icon: LucideIcon; title: Text; text: Text }[]
  stack: string[]
  url: string
  /** `phone`: capturas de app en marcos de celular. `web`: navegador + celular encima. */
  device: 'phone' | 'web'
  /** Viven en public/assets/<proyecto>/. La primera es la principal. Vacío = boceto sin imagen. */
  shots: Shot[]
  /** Solo para `web`: hasta dos capturas de celular encima de las ventanas (la primera adelante). */
  mobile?: Shot[]
}

/** Texto en español e inglés. */
const t = (es: string, en: string): Text => ({ es, en })

const phone = (src: string, alt: Text, caption: Text): Shot => ({ src, alt, caption, width: 738, height: 1500 })
const desk = (src: string, alt: Text, caption: Text): Shot => ({ src, alt, caption, width: 1340, height: 611 })
const mobile = (src: string, alt: Text): Shot => ({ src, alt, caption: t('Celular', 'Phone'), width: 592, height: 1074 })

export const PROJECTS: Project[] = [
  {
    id: 'unidas-market',
    name: 'Unidas Market',
    eyebrow: t('Proyecto destacado', 'Featured project'),
    status: t('En producción · v1.2.0.0', 'In production · v1.2.0.0'),
    live: true,
    lead: t(
      'Un marketplace hiperlocal que conecta a los comercios del barrio con sus compradores en **Colonias Unidas, Chaco**.',
      'A hyperlocal marketplace that connects neighborhood shops with their customers in **Colonias Unidas, Chaco**.',
    ),
    features: [
      { icon: MapIcon, title: t('Mapas', 'Maps'), text: t('OpenStreetMap y Leaflet para encontrar comercios cerca.', 'OpenStreetMap and Leaflet to find shops nearby.') },
      { icon: QrCode, title: t('Códigos QR', 'QR codes'), text: t('Generación y escaneo por producto y por tienda.', 'Generated and scanned per product and per shop.') },
      { icon: BellRing, title: t('Tiempo real', 'Real time'), text: t('Notificaciones dentro de la app con Supabase Realtime.', 'In-app notifications with Supabase Realtime.') },
      { icon: Star, title: t('Reseñas', 'Reviews'), text: t('Sistema de reseñas con control de privacidad.', 'A review system with privacy controls.') },
      { icon: LayoutDashboard, title: t('Panel del vendedor', 'Seller dashboard'), text: t('Productos, visitas, contactos por WhatsApp y seguidores.', 'Products, visits, WhatsApp contacts and followers.') },
      { icon: ShieldCheck, title: t('Seguridad', 'Security'), text: t('Row-Level Security en todas las tablas.', 'Row-Level Security on every table.') },
    ],
    stack: ['React Native', 'Expo SDK 51', 'TypeScript', 'Supabase', 'PostgreSQL'],
    url: 'https://unidasmarketweb.vercel.app',
    device: 'phone',
    shots: [
      phone(
        'assets/unidas/inicio.webp',
        t(
          'Pantalla de inicio de Unidas Market: buscador, categorías y productos destacados del día',
          "Unidas Market home screen: search, categories and today's featured products",
        ),
        t('Comprador · Inicio', 'Buyer · Home'),
      ),
      phone(
        'assets/unidas/vendedor-productos.webp',
        t(
          'Panel del vendedor en Unidas Market: lista de productos con precio, estado, edición y código QR',
          'Unidas Market seller dashboard: product list with price, status, editing and QR code',
        ),
        t('Vendedor · Mis productos', 'Seller · My products'),
      ),
      phone(
        'assets/unidas/seguridad.webp',
        t(
          'Pantalla de seguridad y privacidad de Unidas Market con opciones de cuenta y visibilidad',
          'Unidas Market security and privacy screen with account and visibility options',
        ),
        t('Seguridad y privacidad', 'Security and privacy'),
      ),
    ],
  },
  {
    id: 'biblioteca-virtual',
    name: 'Biblioteca Virtual',
    eyebrow: t('Educación · IES Intendente Hugo Herrera', 'Education · IES Intendente Hugo Herrera'),
    status: t('En producción · v1.0.0', 'In production · v1.0.0'),
    live: true,
    lead: t(
      'El repositorio digital del instituto: **apuntes, TPs y reglamentos** ordenados por carrera, año y materia, con acceso para estudiantes, docentes y administradores.',
      "The college's digital library: **notes, assignments and regulations** organized by program, year and subject, with access for students, teachers and administrators.",
    ),
    facts: [
      { icon: Clock, text: t('8 meses de desarrollo', '8 months of development') },
      { icon: Landmark, text: t('Financiado por la institución', 'Funded by the institution') },
    ],
    features: [
      { icon: Users, title: t('3 roles', '3 roles'), text: t('Estudiante, docente y administrador, cada uno con sus permisos.', 'Student, teacher and administrator, each with its own permissions.') },
      { icon: GraduationCap, title: t('5 carreras', '5 programs'), text: t('Contenido organizado por carrera y año.', 'Content organized by program and year.') },
      { icon: BookOpen, title: t('141 materias', '141 subjects'), text: t('Cada materia con su material propio.', 'Each subject with its own materials.') },
      { icon: FileText, title: t('Apuntes y TPs', 'Notes and assignments'), text: t('Apuntes, trabajos prácticos y reglamentos en un solo lugar.', 'Notes, assignments and regulations in one place.') },
      { icon: FlaskConical, title: t('34 tests', '34 tests'), text: t('Pruebas automatizadas que cuidan cada cambio.', 'Automated tests that guard every change.') },
      { icon: Library, title: t('Supabase', 'Supabase'), text: t('Base de datos y autenticación de los usuarios.', 'Database and user authentication.') },
    ],
    stack: ['Next.js', 'TypeScript', 'Supabase', 'DonWeb'],
    url: 'https://bibliotecaiescoloniasunidas.com',
    device: 'web',
    shots: [
      desk(
        'assets/biblioteca/recurso.webp',
        t(
          'Ficha de un recurso en la Biblioteca Virtual: portada, materia, carrera, fecha de publicación y resumen',
          'A resource page in the Biblioteca Virtual: cover, subject, program, publication date and summary',
        ),
        t('Repositorio · ficha de un recurso', 'Library · resource page'),
      ),
      desk(
        'assets/biblioteca/repositorio.webp',
        t(
          'Listado del repositorio con trabajos prácticos por materia, formato PDF o DOCX y descarga',
          'Library listing with assignments by subject, PDF or DOCX format and download',
        ),
        t('Repositorio', 'Library'),
      ),
      desk(
        'assets/biblioteca/carreras.webp',
        t('Página de carreras de la Biblioteca Virtual con los profesorados del instituto', "Biblioteca Virtual programs page with the college's teaching degrees"),
        t('Carreras', 'Programs'),
      ),
    ],
    mobile: [
      mobile(
        'assets/biblioteca/celular-carreras.webp',
        t(
          'Carreras en el celular: el Profesorado en Física desplegado con las materias de primer año',
          'Programs on a phone: the Physics teaching degree expanded with its first-year subjects',
        ),
      ),
      mobile(
        'assets/biblioteca/celular-repositorio.webp',
        t('Repositorio en el celular con filtros y documentos por materia', 'The library on a phone, with filters and documents by subject'),
      ),
    ],
  },
  {
    id: 'meccagym',
    name: 'MeccaGym App',
    eyebrow: t('Gestión · Gimnasio', 'Management · Gym'),
    status: t('En producción · v1.0.0', 'In production · v1.0.0'),
    live: true,
    lead: t(
      'La plataforma para gestionar el gimnasio: un **portal para los profesores** y otro **para los socios**, con cuotas, rutinas, dietas y mails automáticos.',
      'The platform that runs the gym: a **portal for trainers** and another **for members**, with fees, workout plans, diets and automatic emails.',
    ),
    facts: [
      { icon: Clock, text: t('4 meses de desarrollo', '4 months of development') },
      { icon: Wallet, text: t('Infraestructura en planes gratuitos', 'Infrastructure on free tiers') },
    ],
    features: [
      { icon: LayoutDashboard, title: t('Portal de profesores', 'Trainer portal'), text: t('Clientes, rutinas, progreso y nutrición de cada socio.', "Each member's clients, workouts, progress and nutrition.") },
      { icon: Users, title: t('Portal de socios', 'Member portal'), text: t('Cada socio ve su rutina y su dieta.', 'Every member sees their own workout and diet.') },
      { icon: Dumbbell, title: t('Rutinas por mesociclo', 'Mesocycle workouts'), text: t('Semanas, días y ejercicios con peso y RIR, exportables a PDF.', 'Weeks, days and exercises with weight and RIR, exportable to PDF.') },
      { icon: Box, title: t('Ejecución en 3D', '3D exercise guide'), text: t('Cada ejercicio muestra cómo hacerlo.', 'Every exercise shows how to do it.') },
      { icon: Apple, title: t('Nutrición y macros', 'Nutrition and macros'), text: t('Calorías y macros calculados con la fórmula Mifflin-St Jeor.', 'Calories and macros calculated with the Mifflin-St Jeor formula.') },
      { icon: CalendarClock, title: t('Cuotas y mails', 'Fees and emails'), text: t('Vencimientos de cada socio y avisos automáticos por mail.', "Each member's due dates and automatic email reminders.") },
    ],
    stack: ['React', 'Firebase', 'Vercel'],
    url: 'https://meccagymapp.vercel.app',
    device: 'web',
    shots: [
      desk(
        'assets/meccagym/rutinas.webp',
        t(
          'Portal de profesores de Mecca Gym: rutina por mesociclo con días, ejercicios, peso, RIR y ejecución en 3D',
          'Mecca Gym trainer portal: mesocycle workout with days, exercises, weight, RIR and 3D guide',
        ),
        t('Profesores · Rutinas', 'Trainers · Workouts'),
      ),
      desk(
        'assets/meccagym/clientes.webp',
        t(
          'Directorio de clientes de Mecca Gym con el estado de la cuota de cada socio (nombres ocultos)',
          "Mecca Gym client directory with each member's fee status (names hidden)",
        ),
        t('Profesores · Clientes', 'Trainers · Clients'),
      ),
      desk(
        'assets/meccagym/recetario.webp',
        t('Recetario de Mecca Gym con recetas por objetivo, calorías y macros', 'Mecca Gym recipe book with recipes by goal, calories and macros'),
        t('Recetario', 'Recipes'),
      ),
    ],
    mobile: [
      mobile(
        'assets/meccagym/celular-ejercicio.webp',
        t(
          'Portal de socios en el celular: ejercicio Sentadilla libre con el músculo trabajado en 3D',
          'Member portal on a phone: the free squat exercise with the target muscle in 3D',
        ),
      ),
      mobile(
        'assets/meccagym/celular-rutina.webp',
        t('Portal de socios en el celular: rutina del día con series, repeticiones y peso', "Member portal on a phone: today's workout with sets, reps and weight"),
      ),
    ],
  },
]
