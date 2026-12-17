import type { Shot } from '../config/projects'
import { useLang } from '../i18n/lang'

/**
 * Capturas de una web: hasta tres ventanas de navegador apiladas (la principal adelante,
 * las otras asomando detrás) y, si hay, hasta dos celulares encima en la esquina.
 */
export function WebShots({ shots, mobile, url }: { shots: Shot[]; mobile?: Shot[]; url: string }) {
  const base = import.meta.env.BASE_URL
  const lang = useLang()
  if (!shots.length) return <div className="web-shots web-shots--empty" />
  const host = url.replace(/^https?:\/\//, '')
  return (
    <div className="web-shots">
      <div className="web-shots__stack">
        {shots.slice(0, 3).map((s, i) => (
          <figure key={s.src} className={`web-shots__desk web-shots__desk--${i}`}>
            <div className="web-shots__window">
              <div className="web-shots__bar" aria-hidden="true">
                <i />
                <i />
                <i />
                <span>{host}</span>
              </div>
              <img src={base + s.src} alt={s.alt[lang]} width={s.width} height={s.height} loading="lazy" decoding="async" />
            </div>
            <figcaption>{s.caption[lang]}</figcaption>
          </figure>
        ))}
      </div>
      {mobile?.slice(0, 2).map((m, i) => (
        <figure key={m.src} className={`web-shots__mobile web-shots__mobile--${i}`}>
          <div className="shots__phone">
            <img src={base + m.src} alt={m.alt[lang]} width={m.width} height={m.height} loading="lazy" decoding="async" />
          </div>
        </figure>
      ))}
    </div>
  )
}
