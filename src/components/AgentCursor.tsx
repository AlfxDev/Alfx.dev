import type { CSSProperties } from 'react'
import type { Agent, Face } from '../config/agents'

/**
 * Cursor de mini agente: flecha de su color y un globito con carita y nombre.
 * El wrapper se mueve con x/y; la flecha rota sola (pivote en la punta),
 * así el globito siempre queda derecho.
 */
export function AgentCursor({ agent }: { agent: Agent }) {
  const style = { '--agent': agent.color, '--agent-ink': agent.ink } as CSSProperties
  return (
    <div className="agent-cursor" style={style} aria-hidden="true">
      <svg className="agent-cursor__arrow" viewBox="0 0 16 22" width="16" height="22">
        <path
          d="M1 1 L1 17.5 L5.2 13.6 L8 20.5 L10.8 19.3 L8.1 12.6 L13.8 12.6 Z"
          fill="var(--agent)"
          stroke="#fff"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
      <span className="agent-cursor__bubble">
        <AgentFace face={agent.face} />
        <span className="agent-cursor__name">{agent.name}</span>
      </span>
    </div>
  )
}

/** Carita de 14 px dibujada con el color de texto del agente. */
export function AgentFace({ face }: { face: Face }) {
  const eyes =
    face === 'wink' ? (
      <>
        <circle cx="5" cy="6" r="1.1" />
        <path d="M8 6 h2.4" strokeWidth="1.2" strokeLinecap="round" />
      </>
    ) : face === 'focus' ? (
      <>
        <path d="M3.8 6 h2.4 M7.8 6 h2.4" strokeWidth="1.2" strokeLinecap="round" />
      </>
    ) : (
      <>
        <circle cx="5" cy="6" r="1.1" />
        <circle cx="9" cy="6" r="1.1" />
      </>
    )
  const mouth =
    face === 'wow' ? (
      <circle cx="7" cy="9.6" r="1.3" fill="none" strokeWidth="1.1" />
    ) : face === 'grin' ? (
      <path d="M4.2 8.6 Q7 11.8 9.8 8.6 Z" />
    ) : face === 'focus' ? (
      <path d="M5.2 9.6 h3.6" strokeWidth="1.2" strokeLinecap="round" />
    ) : (
      <path d="M4.6 8.8 Q7 11 9.4 8.8" fill="none" strokeWidth="1.2" strokeLinecap="round" />
    )
  return (
    <svg className="agent-face" viewBox="0 0 14 14" width="14" height="14" fill="currentColor" stroke="currentColor" strokeWidth="0">
      {eyes}
      {mouth}
    </svg>
  )
}
