/**
 * Lámpara colgante tipo domo industrial, dibujada en SVG inline.
 * viewBox 200x160: la boca del domo (borde inferior) está en y = 124,
 * así que el 22.5 % inferior del SVG queda por debajo del borde (la bombilla asoma ahí).
 *
 * Grupos apilados; su opacidad sale de la variable CSS --lamp (ver intro.css):
 * - body: casquillo, domo y bombilla apagada (siempre visibles, casi del color de la pared).
 * - metal: degradé vertical del domo para que se lea como metal (tenue apagada).
 * - edge: luz de borde y brillo especular; apenas se adivinan con la lámpara apagada.
 * - lit: interior de la boca iluminado, bombilla encendida y borde iluminado.
 */

const DOME = 'M88 20 L112 20 L116 36 C156 46 190 82 196 122 L4 122 C10 82 44 46 84 36 Z'
const RIM = 'M4 124.5 L196 124.5'
/** Interior visible de la boca (vista apenas desde abajo). */
const MOUTH = 'M6 123 Q100 111 194 123 Z'
/** Brillo especular fino sobre el lomo del domo. */
const SPECULAR = 'M80 40 C58 47 36 62 22 84'

export function PendantLamp() {
  return (
    <svg
      className="pendant"
      viewBox="0 0 200 160"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="pendant-dome" x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0%" stopColor="#18181c" />
          <stop offset="35%" stopColor="#111114" />
          <stop offset="100%" stopColor="#09090b" />
        </linearGradient>
        <radialGradient id="pendant-bulb" cx="50%" cy="40%" r="62%">
          <stop offset="0%" stopColor="#fffbf0" />
          <stop offset="45%" stopColor="#ffe3a8" />
          <stop offset="100%" stopColor="#ffb25e" stopOpacity="0.85" />
        </radialGradient>
        <linearGradient id="pendant-rim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffd696" stopOpacity="0" />
          <stop offset="50%" stopColor="#ffe2b0" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#ffd696" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="pendant-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2a2a2e" />
          <stop offset="100%" stopColor="#0d0d10" />
        </linearGradient>
        <linearGradient id="pendant-specular" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="40%" stopColor="#fff4e2" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="pendant-mouth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffcf8a" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#ffe0a8" stopOpacity="0.75" />
        </linearGradient>
        {/* La bombilla encendida se ve bajo el borde y, por dentro, en la boca. */}
        <clipPath id="pendant-bulb-visible">
          <rect x="0" y="123" width="200" height="40" />
          <path d={MOUTH} />
        </clipPath>
      </defs>

      {/* Cuerpo: la bombilla va primero para que el domo tape su parte superior. */}
      <g className="pendant__body">
        <circle cx="100" cy="128" r="17" fill="#131317" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
        <rect x="93" y="0" width="14" height="22" rx="2" fill="#141417" />
        <rect x="89" y="15" width="22" height="7" rx="2" fill="#1b1b20" />
        <path d={DOME} fill="url(#pendant-dome)" />
        <rect x="2" y="120" width="196" height="5" rx="2.5" fill="#161619" />
      </g>

      {/* Metal: degradé vertical sobre el domo. */}
      <g className="pendant__metal">
        <path d={DOME} fill="url(#pendant-metal)" />
        <rect x="2" y="120" width="196" height="5" rx="2.5" fill="#1e1e22" />
      </g>

      {/* Luz de borde sutil del domo. */}
      <g className="pendant__edge" fill="none" strokeLinecap="round">
        <path d={DOME} stroke="rgba(255,232,200,0.45)" strokeWidth="1" />
        <path d={RIM} stroke="rgba(255,232,200,0.7)" strokeWidth="1.2" />
        <path d={SPECULAR} stroke="url(#pendant-specular)" strokeWidth="1.6" />
      </g>

      {/* Encendida: solo se ve la parte de la bombilla que asoma bajo el domo. */}
      <g className="pendant__lit">
        <path d={MOUTH} fill="url(#pendant-mouth)" />
        <g clipPath="url(#pendant-bulb-visible)">
          <circle cx="100" cy="128" r="17" fill="url(#pendant-bulb)" />
        </g>
        <path d={RIM} fill="none" stroke="url(#pendant-rim)" strokeWidth="2.4" strokeLinecap="round" />
        <path d={DOME} fill="none" stroke="rgba(255,196,130,0.22)" strokeWidth="1.2" />
      </g>
    </svg>
  )
}
