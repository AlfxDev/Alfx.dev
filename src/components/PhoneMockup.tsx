/**
 * Maqueta ilustrativa de la app Unidas Market (no es una captura real).
 * Usa solo elementos genéricos y barras de relleno: no muestra precios, reseñas ni datos inventados.
 * Cuando haya capturas reales, se reemplaza por una imagen.
 */
const CATEGORIES = ['Almacén', 'Verdulería', 'Panadería', 'Kiosco']

export function PhoneMockup() {
  return (
    <div className="phone" role="img" aria-label="Maqueta ilustrativa de la app Unidas Market">
      <div className="phone__screen">
        <div className="phone__status">
          <span>9:41</span>
          <span className="phone__notch" />
          <span className="phone__battery" />
        </div>

        <div className="phone__header">
          <div>
            <p className="phone__app">Unidas Market</p>
            <p className="phone__place">
              <PinIcon /> Colonias Unidas
            </p>
          </div>
          <span className="phone__avatar" />
        </div>

        <div className="phone__search">
          <SearchIcon />
          <span>Buscar en el barrio</span>
        </div>

        <div className="phone__chips">
          {CATEGORIES.map((c, i) => (
            <span key={c} className={i === 0 ? 'is-active' : undefined}>
              {c}
            </span>
          ))}
        </div>

        <div className="phone__map">
          <span className="phone__road phone__road--h" />
          <span className="phone__road phone__road--v" />
          <span className="phone__road phone__road--d" />
          {[
            [22, 30],
            [58, 22],
            [70, 62],
            [34, 70],
          ].map(([x, y]) => (
            <span key={`${x}-${y}`} className="phone__pin" style={{ left: `${x}%`, top: `${y}%` }}>
              <PinIcon />
            </span>
          ))}
        </div>

        <div className="phone__list">
          {[0, 1].map((i) => (
            <div key={i} className="phone__row">
              <span className="phone__thumb" />
              <span className="phone__lines">
                <span />
                <span />
              </span>
              <span className="phone__qr">
                <QrIcon />
              </span>
            </div>
          ))}
        </div>

        <div className="phone__tabs">
          <span className="is-active" />
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  )
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
      <path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function QrIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M3 3h8v8H3V3Zm2 2v4h4V5H5Zm8-2h8v8h-8V3Zm2 2v4h4V5h-4ZM3 13h8v8H3v-8Zm2 2v4h4v-4H5Zm8-2h2v2h-2v-2Zm2 2h2v2h-2v-2Zm2-2h4v2h-4v-2Zm-4 4h2v4h-2v-4Zm4 0h2v2h-2v-2Zm2 2h2v2h-2v-2Zm-2 2h2v2h-2v-2Z"
      />
    </svg>
  )
}
