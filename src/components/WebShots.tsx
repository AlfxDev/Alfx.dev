import type { Shot } from '../config/projects'

/**
 * Capturas de una web: la de escritorio en una ventana de navegador
 * y, si hay, la de celular encima en la esquina.
 */
export function WebShots({ shots, url }: { shots: Shot[]; url: string }) {
  const base = import.meta.env.BASE_URL
  const [desk, mobile] = shots
  if (!desk) return <div className="web-shots web-shots--empty" />
  return (
    <div className="web-shots">
      <figure className="web-shots__desk">
        <div className="web-shots__window">
          <div className="web-shots__bar" aria-hidden="true">
            <i />
            <i />
            <i />
            <span>{url.replace(/^https?:\/\//, '')}</span>
          </div>
          <img src={base + desk.src} alt={desk.alt} width={desk.width} height={desk.height} loading="lazy" decoding="async" />
        </div>
        <figcaption>{desk.caption}</figcaption>
      </figure>
      {mobile && (
        <figure className="web-shots__mobile">
          <div className="shots__phone">
            <img src={base + mobile.src} alt={mobile.alt} width={mobile.width} height={mobile.height} loading="lazy" decoding="async" />
          </div>
        </figure>
      )}
    </div>
  )
}
