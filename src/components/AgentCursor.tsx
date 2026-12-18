import type { CSSProperties } from 'react'
import type { Agent, Face } from '../config/agents'
import { useLang } from '../i18n/lang'

/**
 * Cursor de mini agente: flecha de su color y, pegado a la punta, un mini robot
 * (cabeza redonda con antena y la carita del agente). El nombre y lo que está haciendo
 * se despliegan solo mientras trabaja (clase `is-working`); ocioso queda chiquito y
 * semitransparente para no tapar el contenido.
 * El wrapper se mueve con x/y; la flecha rota sola (pivote en la punta).
 */
export function AgentCursor({ agent }: { agent: Agent }) {
  const lang = useLang()
  const style = { '--agent': agent.color, '--agent-ink': agent.ink } as CSSProperties
  return (
    <div className="agent-cursor" style={style} aria-hidden="true">
      <svg className="agent-cursor__arrow" viewBox="0 0 16 22" width="16" height="22">
        {/* Sombra dibujada (antes un filtro drop-shadow, que se recalculaba en cada cuadro). */}
        <path
          d="M1 1 L1 17.5 L5.2 13.6 L8 20.5 L10.8 19.3 L8.1 12.6 L13.8 12.6 Z"
          transform="translate(0 1)"
          fill="rgba(0,0,0,0.45)"
          stroke="rgba(0,0,0,0.3)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M1 1 L1 17.5 L5.2 13.6 L8 20.5 L10.8 19.3 L8.1 12.6 L13.8 12.6 Z"
          fill="var(--agent)"
          stroke="#fff"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
      <span className="agent-cursor__tag">
        <AgentBot face={agent.face} />
        <span className="agent-cursor__label">
          <span className="agent-cursor__name">{agent.name[lang]}</span>
          <span className="agent-cursor__action" />
        </span>
      </span>
    </div>
  )
}

/** Cabeza de robot de 24 px: antena, casco del color del agente y visor oscuro con la carita. */
export function AgentBot({ face, size = 24 }: { face: Face; size?: number }) {
  return (
    <svg className="agent-bot" viewBox="0 0 24 24" width={size} height={size}>
      <line x1="12" y1="1.8" x2="12" y2="5" stroke="var(--agent)" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="1.8" r="1.6" fill="var(--agent)" />
      <rect x="2.5" y="5" width="19" height="16.5" rx="7" fill="var(--agent)" />
      <rect x="5" y="8" width="14" height="10.5" rx="4.5" fill="#0d0d12" />
      <g transform="translate(5 7.2)" fill="var(--agent)" stroke="var(--agent)">
        <BotFace face={face} />
      </g>
    </svg>
  )
}

/** Ojos y boca dibujados en un área de 14 × 12, del color del agente (brillan sobre el visor). */
function BotFace({ face }: { face: Face }) {
  const eyes =
    face === 'wink' ? (
      <>
        <circle cx="4.6" cy="5" r="1.2" strokeWidth="0" />
        <path d="M8.2 5 h2.4" strokeWidth="1.2" strokeLinecap="round" fill="none" />
      </>
    ) : face === 'focus' ? (
      <path d="M3.4 5 h2.4 M8.2 5 h2.4" strokeWidth="1.2" strokeLinecap="round" fill="none" />
    ) : (
      <>
        <circle cx="4.6" cy="5" r="1.2" strokeWidth="0" />
        <circle cx="9.4" cy="5" r="1.2" strokeWidth="0" />
      </>
    )
  const mouth =
    face === 'wow' ? (
      <circle cx="7" cy="8.4" r="1.1" fill="none" strokeWidth="1" />
    ) : face === 'grin' ? (
      <path d="M4.6 7.6 Q7 10.2 9.4 7.6 Z" strokeWidth="0" />
    ) : face === 'focus' ? (
      <path d="M5.4 8.6 h3.2" strokeWidth="1.1" strokeLinecap="round" fill="none" />
    ) : (
      <path d="M4.8 7.8 Q7 9.8 9.2 7.8" fill="none" strokeWidth="1.1" strokeLinecap="round" />
    )
  return (
    <>
      {eyes}
      {mouth}
    </>
  )
}
