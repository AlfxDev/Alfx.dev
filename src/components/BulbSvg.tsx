/**
 * Foco dibujado en SVG inline: bulbo, filamento con soportes y casquillo con roscas.
 * Se renderiza en dos capas apiladas ("off" y "lit") para animar solo la opacidad
 * de la capa encendida, que el navegador compone en GPU.
 */

const GLASS =
  'M60 8 C28 8 10 34 10 62 C10 86 26 98 37 111 C42 117 44 123 44 130 L76 130 C76 123 78 117 83 111 C94 98 110 86 110 62 C110 34 92 8 60 8 Z'
const FILAMENT = 'M50 76 L52 70 L55 78 L58 70 L61 78 L64 70 L67 78 L70 76'
const SUPPORTS = 'M50 76 L53 128 M70 76 L67 128'
const STEM = 'M53 128 C53 118 56 112 60 108 C64 112 67 118 67 128'

interface BulbSvgProps {
  variant: 'off' | 'lit'
}

export function BulbSvg({ variant }: BulbSvgProps) {
  const lit = variant === 'lit'
  return (
    <svg
      viewBox="0 0 120 180"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
    >
      {lit && (
        <defs>
          <radialGradient id="bulb-warm" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#fff6d8" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#ffd27a" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ff9a3c" stopOpacity="0.15" />
          </radialGradient>
        </defs>
      )}

      {/* Bulbo de vidrio */}
      <path
        d={GLASS}
        fill={lit ? 'url(#bulb-warm)' : 'rgba(255,255,255,0.03)'}
        stroke={lit ? 'rgba(255,226,160,0.9)' : 'rgba(255,255,255,0.35)'}
        strokeWidth="1.5"
      />

      {/* Soportes, tallo y filamento */}
      <path d={STEM} fill="none" stroke={lit ? 'rgba(255,230,180,0.6)' : 'rgba(255,255,255,0.25)'} strokeWidth="1" />
      <path d={SUPPORTS} fill="none" stroke={lit ? '#ffe6b0' : '#6b6255'} strokeWidth="1.2" />
      <path
        d={FILAMENT}
        fill="none"
        stroke={lit ? '#fffbe8' : '#5a4f40'}
        strokeWidth={lit ? 2.2 : 1.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Casquillo con roscas */}
      {!lit && (
        <g>
          <rect x="42" y="130" width="36" height="30" rx="3" fill="#2a2a30" stroke="#55555f" strokeWidth="1" />
          <path d="M42 137 L78 141 M42 145 L78 149 M42 153 L78 157" stroke="#6a6a75" strokeWidth="1.4" />
          <path d="M47 160 L73 160 L68 170 L52 170 Z" fill="#1c1c22" stroke="#55555f" strokeWidth="1" />
          <rect x="56" y="170" width="8" height="4" rx="1.5" fill="#8a7a60" />
        </g>
      )}
    </svg>
  )
}
