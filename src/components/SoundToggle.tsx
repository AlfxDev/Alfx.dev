import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'
import { Music, Volume2, VolumeX } from 'lucide-react'
import { sound } from '../lib/sound'
import { useT } from '../i18n/strings'
import '../styles/sound.css'

/** Cuánto queda desplegado sin que nadie lo toque. */
const AUTO_CLOSE_MS = 3500
/** Al empezar la intro se muestra un rato más largo, para que el visitante sepa que existe. */
const ANNOUNCE_MS = 5000

/**
 * Control de sonido: en reposo es solo el ícono del ecualizador (las barritas se mueven
 * con el sonido prendido). Al tocarlo se despliega hacia la izquierda con el botón para
 * prender o apagar y el volumen de la música; se pliega solo al rato sin uso (no mientras
 * el mouse está encima), al tocar afuera o al volver a tocar el ícono.
 * Al empezar la intro se despliega solo un rato, como aviso de que existe.
 * También despierta el audio en el primer gesto si la preferencia guardada era "prendido",
 * y suma un tic sutil al pasar por botones y enlaces.
 */
export function SoundToggle() {
  const on = useSyncExternalStore(sound.subscribe, () => sound.enabled)
  const music = useSyncExternalStore(sound.subscribe, () => sound.musicVolume)
  const [open, setOpen] = useState(false)
  const t = useT()
  const rootRef = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const announced = useRef(false)
  const panelId = useId()

  /** (Re)programa el cierre automático. */
  const scheduleClose = useCallback((ms = AUTO_CLOSE_MS) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOpen(false), ms)
  }, [])

  const openFor = useCallback(
    (ms = AUTO_CLOSE_MS) => {
      setOpen(true)
      scheduleClose(ms)
    },
    [scheduleClose],
  )

  // Aviso: la primera vez que se elige con o sin sonido (pantalla de entrada), se despliega un rato.
  useEffect(() => {
    const unsubscribe = sound.subscribe(() => {
      if (announced.current) return
      announced.current = true
      openFor(ANNOUNCE_MS)
    })
    return () => {
      unsubscribe()
    }
  }, [openFor])

  // Tocar afuera lo pliega.
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    const wake = () => sound.wake()
    const hover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const target = e.target as Element | null
      const el = target?.closest('a, button')
      const from = (e.relatedTarget as Element | null)?.closest('a, button')
      if (el && el !== from) sound.hover()
    }
    // En cada gesto (no solo el primero): en iPhone el audio queda congelado al volver
    // de otra app y solo un toque lo reanuda.
    window.addEventListener('pointerdown', wake)
    window.addEventListener('keydown', wake)
    window.addEventListener('touchend', wake)
    document.addEventListener('pointerover', hover)
    return () => {
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
      window.removeEventListener('touchend', wake)
      document.removeEventListener('pointerover', hover)
    }
  }, [])

  const fill = `${Math.round(music * 100)}%`

  return (
    <div
      ref={rootRef}
      className={`sound-ctrl${open ? ' is-open' : ''}${on ? ' is-on' : ''}`}
      // Abierto: no se cierra mientras el mouse está encima o hay foco adentro (teclado).
      onPointerEnter={(e) => e.pointerType === 'mouse' && open && window.clearTimeout(timer.current)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && open && scheduleClose(1200)}
      onFocus={() => open && window.clearTimeout(timer.current)}
      onBlur={(e) => {
        if (open && !rootRef.current?.contains(e.relatedTarget as Node)) scheduleClose(1200)
      }}
    >
      <div className="sound-ctrl__panel" id={panelId} inert={!open}>
        <button
          type="button"
          className="sound-ctrl__power"
          aria-pressed={on}
          onClick={() => {
            sound.set(!on)
            scheduleClose()
          }}
        >
          {on ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
          {on ? t.sound.on : t.sound.off}
        </button>
        {on && (
          <label className="sound-ctrl__music">
            <Music size={14} aria-hidden="true" />
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(music * 100)}
              onChange={(e) => {
                sound.setMusicVolume(Number(e.target.value) / 100)
                scheduleClose()
              }}
              aria-label={t.sound.music}
              style={{ '--fill': fill } as CSSProperties}
            />
          </label>
        )}
      </div>

      <button
        type="button"
        className="sound-ctrl__icon"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={on ? t.sound.openOn : t.sound.openOff}
        onClick={() => (open ? setOpen(false) : openFor())}
      >
        <span className="sound-ctrl__bars" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      </button>
    </div>
  )
}
