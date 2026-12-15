import { useLayoutEffect, useRef, type RefObject } from 'react'
import { about } from '../config/about'
import { projects } from '../config/projects'
import { GalleryLamp } from '../components/GalleryLamp'
import '../styles/lightscene.css'

/** Tamaño de las lámparas de la galería respecto de la principal. */
const SMALL_SCALE = 0.75

/** Las tres lámparas con sus cuadros, ubicadas fuera del encuadre inicial. */
export function Gallery({ focusable }: { focusable: boolean }) {
  return (
    <div className="gallery" aria-label="Proyectos" role="region">
      {projects.map((project, i) => (
        <GalleryLamp key={project.id} project={project} index={i + 1} scale={SMALL_SCALE} focusable={focusable} />
      ))}
    </div>
  )
}

/**
 * Máscara con la forma del cono (trapecio difuminado), en px del contenedor.
 * Es una imagen estática: el difuminado no se anima nunca.
 */
function coneMask(w: number, h: number, lampW: number): string {
  const half = lampW * 0.48
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>` +
    `<filter id='b' x='-20%' y='-20%' width='140%' height='140%'><feGaussianBlur stdDeviation='14'/></filter>` +
    `<polygon points='${w / 2 - half},0 ${w / 2 + half},0 ${w},${h} 0,${h}' fill='#000' filter='url(#b)'/>` +
    `</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

/**
 * Textos dentro del cono de la lámpara principal. La capa tiene la misma geometría que
 * el cono y una máscara con su forma: al subir, cada texto aparece donde llega la luz
 * y se pierde por arriba, donde el cono se angosta.
 */
export function RevealText({ itemsRef }: { itemsRef: RefObject<HTMLElement[]> }) {
  const boxRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const box = boxRef.current
    if (!box) return
    const apply = () => {
      const lamp = document.querySelector<HTMLElement>('.intro .lamp')
      const mask = coneMask(box.offsetWidth, box.offsetHeight, lamp?.offsetWidth ?? 160)
      box.style.maskImage = mask
      box.style.setProperty('-webkit-mask-image', mask)
    }
    apply()
    window.addEventListener('resize', apply)
    return () => window.removeEventListener('resize', apply)
  }, [])

  const setItem = (i: number) => (el: HTMLElement | null) => {
    if (el && itemsRef.current) itemsRef.current[i] = el
  }

  return (
    <div ref={boxRef} className="reveal">
      <div className="reveal__item" ref={setItem(0)}>
        <h1 className="reveal__name">{about.name}</h1>
        <p className="reveal__handle">{about.handle}</p>
      </div>
      {about.lines.map((line, i) => (
        <p key={line} className="reveal__item reveal__line" ref={setItem(i + 1)}>
          {line}
        </p>
      ))}
    </div>
  )
}

/** Versión sin movimiento (prefers-reduced-motion): todo visible y encendido. */
export function LightSceneStatic() {
  return (
    <section className="ls-static" aria-label="Quién soy y proyectos">
      <div className="ls-static__about">
        <h1 className="reveal__name">{about.name}</h1>
        <p className="reveal__handle">{about.handle}</p>
        {about.lines.map((line) => (
          <p key={line} className="reveal__line">
            {line}
          </p>
        ))}
      </div>
      <div className="ls-static__gallery">
        {projects.map((project, i) => (
          <div key={project.id} className="ls-static__cell">
            <GalleryLamp project={project} index={i + 1} scale={SMALL_SCALE} lit />
          </div>
        ))}
      </div>
    </section>
  )
}
