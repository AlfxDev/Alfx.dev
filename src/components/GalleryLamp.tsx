import type { CSSProperties } from 'react'
import { PendantLamp } from './PendantLamp'
import type { Project } from '../config/projects'

interface GalleryLampProps {
  project: Project
  /** 1, 2 o 3: define la posición (variables CSS por lámpara en lightscene.css). */
  index: number
  /** Tamaño respecto de la lámpara principal. */
  scale: number
  /** Encendida desde el inicio (versión estática). */
  lit?: boolean
  /** El cuadro entra en el orden de tabulación solo cuando está a la vista. */
  focusable?: boolean
}

/**
 * Lámpara colgante pequeña con su cuadro en la pared.
 * Cada una tiene su propia --lamp (0 a 1) y su propia --light-x: se enciende sola y su
 * cono ilumina su cuadro. Todo el brillo es opacity derivada de --lamp.
 */
export function GalleryLamp({ project, index, scale, lit = false, focusable = true }: GalleryLampProps) {
  const style = { '--lamp': lit ? 1 : 0, '--glamp-scale': scale } as CSSProperties
  return (
    <div className={`glamp glamp--${index}`} style={style} data-glamp>
      <div className="glamp__rig" aria-hidden="true">
        <div className="glamp__cable" />
        <div className="glamp__cone">
          {/* Blur en un contenedor estático; el que cambia es la opacity del padre. */}
          <div className="glamp__cone-blur">
            <div className="glamp__cone-shape" />
          </div>
        </div>
        <div className="glamp__glow" />
        <div className="glamp__svg">
          <PendantLamp scale={scale} />
        </div>
      </div>

      <a className="frame" href={project.url} tabIndex={focusable ? undefined : -1}>
        {project.image ? (
          <img className="frame__img" src={project.image} alt="" decoding="async" />
        ) : (
          <span className="frame__art" aria-hidden="true" />
        )}
        <span className="frame__name">{project.name}</span>
        {/* Sombra del cuadro: se aclara cuando la lámpara lo ilumina. */}
        <span className="frame__shade" aria-hidden="true" />
      </a>
    </div>
  )
}
