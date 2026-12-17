import type { ReactNode } from 'react'

/**
 * Bloque "en boceto": contenido real + caja de wireframe encima (gris con etiqueta celeste,
 * como una selección de Figma). La sección decide cuándo cambiar uno por otro.
 * `step` fija el orden de construcción; `image` dibuja la cruz de imagen vacía;
 * `carry` lo hace aparecer corrido para que los agentes lo arrastren a su lugar.
 */
interface SketchProps {
  label: string
  step: number
  className?: string
  image?: boolean
  /** Bloque que los agentes llevan a su lugar: "x,y,rot" (fracción de pantalla y grados). */
  carry?: string
  children: ReactNode
}

export function Sketch({ label, step, className, image, carry, children }: SketchProps) {
  return (
    <div className={className ? `sketch ${className}` : 'sketch'} data-step={step} data-carry={carry}>
      <div className="sketch__content">{children}</div>
      <span className={image ? 'sketch__box sketch__box--image' : 'sketch__box'} aria-hidden="true">
        {image && (
          <svg className="sketch__cross" preserveAspectRatio="none" viewBox="0 0 100 100">
            <line x1="0" y1="0" x2="100" y2="100" />
            <line x1="100" y1="0" x2="0" y2="100" />
          </svg>
        )}
        <span className="sketch__tag">{label}</span>
      </span>
    </div>
  )
}
