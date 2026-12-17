import type { Shot } from '../config/projects'

/**
 * Capturas reales dentro de marcos de celular: la principal adelante
 * y las otras dos detrás, inclinadas a los costados.
 */
export function PhoneShots({ shots }: { shots: Shot[] }) {
  const base = import.meta.env.BASE_URL
  return (
    <div className="shots">
      {shots.slice(0, 3).map((s, i) => (
        <figure key={s.src} className={`shots__item shots__item--${i}`}>
          <div className="shots__phone">
            <img src={base + s.src} alt={s.alt} width={s.width} height={s.height} loading="lazy" decoding="async" />
          </div>
          <figcaption>{s.caption}</figcaption>
        </figure>
      ))}
    </div>
  )
}
