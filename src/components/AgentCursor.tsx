/**
 * Cursor de "agente": flecha de mouse en SVG con etiqueta opcional.
 * El wrapper se mueve con x/y; la flecha rota sola (pivote en la punta),
 * así la etiqueta siempre queda derecha.
 */
interface AgentCursorProps {
  label?: string
}

export function AgentCursor({ label }: AgentCursorProps) {
  return (
    <div className="agent-cursor" aria-hidden="true">
      <svg className="agent-cursor__arrow" viewBox="0 0 16 22" width="16" height="22">
        <path
          d="M1 1 L1 17.5 L5.2 13.6 L8 20.5 L10.8 19.3 L8.1 12.6 L13.8 12.6 Z"
          fill="#fff"
          stroke="#07070a"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
      {label && <span className="agent-cursor__label">{label}</span>}
    </div>
  )
}
