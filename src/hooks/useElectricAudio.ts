import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

/**
 * Sonido de la intro generado 100% con Web Audio API (sin archivos):
 * - hum: zumbido eléctrico de red (50 Hz + armónico) que sigue la intensidad del parpadeo.
 * - crackle: chispazos cortos de ruido filtrado.
 * - click: "clac" seco al encender.
 * El AudioContext se crea recién en `start()`, que debe llamarse desde un gesto del usuario.
 */

interface Engine {
  ctx: AudioContext
  buzz(level: number): void
  crackle(intensity: number): void
  click(): void
  stopHum(fade?: number): void
  setMuted(muted: boolean): void
  dispose(): void
}

function createEngine(muted: boolean): Engine | null {
  const AC =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null

  const ctx = new AC()
  const master = ctx.createGain()
  master.gain.value = muted ? 0 : 1
  master.connect(ctx.destination)

  // Zumbido: sierra a 50 Hz + cuadrada a 100 Hz, filtrado para que no sea estridente.
  const humGain = ctx.createGain()
  humGain.gain.value = 0
  const lowpass = ctx.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 800
  const base = ctx.createOscillator()
  base.type = 'sawtooth'
  base.frequency.value = 50
  const harmonic = ctx.createOscillator()
  harmonic.type = 'square'
  harmonic.frequency.value = 100
  const harmonicGain = ctx.createGain()
  harmonicGain.gain.value = 0.3
  base.connect(lowpass)
  harmonic.connect(harmonicGain).connect(lowpass)
  lowpass.connect(humGain).connect(master)
  base.start()
  harmonic.start()

  // Buffer de ruido blanco reutilizable (1 s).
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

  const playNoise = (
    duration: number,
    filterType: BiquadFilterType,
    freq: number,
    peak: number,
  ) => {
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = filterType
    filter.frequency.value = freq
    const env = ctx.createGain()
    env.gain.setValueAtTime(peak, t)
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    src.connect(filter).connect(env).connect(master)
    src.start(t, Math.random() * 0.9, duration)
  }

  return {
    ctx,
    buzz(level) {
      const t = ctx.currentTime
      humGain.gain.cancelScheduledValues(t)
      humGain.gain.setTargetAtTime(Math.max(0, level) * 0.12, t, 0.012)
    },
    crackle(intensity) {
      playNoise(0.02 + Math.random() * 0.04, 'bandpass', 2000 + Math.random() * 3000, 0.08 + intensity * 0.2)
    },
    click() {
      const t = ctx.currentTime
      playNoise(0.03, 'highpass', 1800, 0.5)
      const thump = ctx.createOscillator()
      thump.type = 'sine'
      thump.frequency.setValueAtTime(160, t)
      thump.frequency.exponentialRampToValueAtTime(55, t + 0.06)
      const env = ctx.createGain()
      env.gain.setValueAtTime(0.4, t)
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.08)
      thump.connect(env).connect(master)
      thump.start(t)
      thump.stop(t + 0.1)
    },
    stopHum(fade = 0.2) {
      const t = ctx.currentTime
      humGain.gain.cancelScheduledValues(t)
      humGain.gain.setTargetAtTime(0, t, fade / 3)
    },
    setMuted(m) {
      master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.02)
    },
    dispose() {
      base.stop()
      harmonic.stop()
      void ctx.close()
    },
  }
}

export interface ElectricSound {
  /** Crea/reanuda el AudioContext. Llamar dentro de un handler de click. */
  start(): void
  buzz(level: number): void
  crackle(intensity: number): void
  click(): void
  stopHum(fade?: number): void
  /** Detiene el zumbido y suspende el contexto para no gastar CPU. */
  sleep(delayMs?: number): void
}

export function useElectricAudio() {
  const engineRef = useRef<Engine | null>(null)
  const [muted, setMuted] = useState(false)
  const mutedRef = useRef(muted)

  useEffect(() => {
    mutedRef.current = muted
    engineRef.current?.setMuted(muted)
  }, [muted])

  useEffect(
    () => () => {
      engineRef.current?.dispose()
      engineRef.current = null
    },
    [],
  )

  const sound = useMemo<ElectricSound>(
    () => ({
      start() {
        if (!engineRef.current) engineRef.current = createEngine(mutedRef.current)
        const ctx = engineRef.current?.ctx
        if (ctx && ctx.state !== 'running') void ctx.resume()
      },
      buzz: (level) => engineRef.current?.buzz(level),
      crackle: (intensity) => engineRef.current?.crackle(intensity),
      click: () => engineRef.current?.click(),
      stopHum: (fade) => engineRef.current?.stopHum(fade),
      sleep(delayMs = 600) {
        const engine = engineRef.current
        if (!engine) return
        engine.stopHum(0.1)
        window.setTimeout(() => {
          if (engine.ctx.state === 'running') void engine.ctx.suspend()
        }, delayMs)
      },
    }),
    [],
  )

  const toggleMute = useCallback(() => setMuted((m) => !m), [])

  return { sound, muted, toggleMute }
}
