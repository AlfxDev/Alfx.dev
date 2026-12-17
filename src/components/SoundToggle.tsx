import { useEffect, useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'
import { Music } from 'lucide-react'
import { sound } from '../lib/sound'
import '../styles/sound.css'

/**
 * Botón fijo para prender o apagar el sonido (apagado por defecto).
 * Con el sonido prendido, unas barritas de ecualizador se mueven y aparece
 * al lado un control para nivelar el volumen de la música.
 * También despierta el audio en el primer gesto si la preferencia guardada era "prendido",
 * y suma un tic sutil al pasar por botones y enlaces.
 */
export function SoundToggle() {
  const on = useSyncExternalStore(sound.subscribe, () => sound.enabled)
  const music = useSyncExternalStore(sound.subscribe, () => sound.musicVolume)

  useEffect(() => {
    const wake = () => sound.wake()
    const hover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const target = e.target as Element | null
      const el = target?.closest('a, button')
      const from = (e.relatedTarget as Element | null)?.closest('a, button')
      if (el && el !== from) sound.hover()
    }
    window.addEventListener('pointerdown', wake, { once: true })
    window.addEventListener('keydown', wake, { once: true })
    document.addEventListener('pointerover', hover)
    return () => {
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
      document.removeEventListener('pointerover', hover)
    }
  }, [])

  return (
    <div className="sound-ctrl">
      {on && (
        <label className="sound-ctrl__music">
          <Music size={14} aria-hidden="true" />
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(music * 100)}
            onChange={(e) => sound.setMusicVolume(Number(e.target.value) / 100)}
            aria-label="Volumen de la música"
            style={{ '--fill': `${Math.round(music * 100)}%` } as CSSProperties}
          />
        </label>
      )}
      <button
      type="button"
      className={on ? 'sound-toggle is-on' : 'sound-toggle'}
      aria-pressed={on}
      aria-label={on ? 'Apagar sonido' : 'Prender sonido'}
      onClick={() => sound.set(!on)}
    >
      <span className="sound-toggle__bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className="sound-toggle__text">{on ? 'Sonido on' : 'Sonido off'}</span>
      </button>
    </div>
  )
}
