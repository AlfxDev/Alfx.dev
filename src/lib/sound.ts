/**
 * Sonidos de la página, sintetizados con Web Audio (sin archivos).
 * Apagados por defecto: el navegador no deja sonar nada hasta que el visitante
 * interactúa, así que se activan con el botón "Sonido" y la elección se recuerda.
 * Todas las funciones son seguras de llamar siempre: si el sonido está apagado, no hacen nada.
 */
const STORAGE_KEY = 'alfx:sound'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let noiseBuffer: AudioBuffer | null = null
let enabled = readPreference()
/** Silencio momentáneo (por ejemplo al saltar la intro, que dispara todo de golpe). */
let hushUntil = 0
const listeners = new Set<() => void>()
const lastPlayed: Record<string, number> = {}

function readPreference() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'on'
  } catch {
    return false
  }
}

/** Crea o despierta el contexto de audio. Tiene que llamarse desde un gesto del usuario. */
function ensureContext() {
  if (!ctx) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    ctx = new Ctx()
    const compressor = ctx.createDynamicsCompressor()
    master = ctx.createGain()
    master.gain.value = 0.55
    master.connect(compressor).connect(ctx.destination)

    // Un segundo de ruido blanco, reutilizable para soplidos y teclas.
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  if (ctx.state === 'suspended') void ctx.resume()
}

function canPlay() {
  return enabled && ctx !== null && ctx.state === 'running' && performance.now() >= hushUntil
}

/** Evita que muchos agentes a la vez saturen: como mucho un sonido de cada tipo cada `ms`. */
function throttle(key: string, ms: number) {
  const now = performance.now()
  if ((lastPlayed[key] ?? 0) + ms > now) return false
  lastPlayed[key] = now
  return true
}

interface ToneOptions {
  freq: number
  to?: number
  type?: OscillatorType
  dur?: number
  vol?: number
  attack?: number
  delay?: number
}

function tone({ freq, to, type = 'sine', dur = 0.08, vol = 0.15, attack = 0.004, delay = 0 }: ToneOptions) {
  if (!ctx || !master) return
  const t = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(vol, t + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(gain).connect(master)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

interface NoiseOptions {
  dur?: number
  vol?: number
  filter?: BiquadFilterType
  freq?: number
  to?: number
  q?: number
  attack?: number
  delay?: number
}

function noise({ dur = 0.1, vol = 0.05, filter = 'bandpass', freq = 1200, to, q = 1, attack = 0.01, delay = 0 }: NoiseOptions) {
  if (!ctx || !master || !noiseBuffer) return
  const t = ctx.currentTime + delay
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer
  const bq = ctx.createBiquadFilter()
  bq.type = filter
  bq.Q.value = q
  bq.frequency.setValueAtTime(freq, t)
  if (to) bq.frequency.exponentialRampToValueAtTime(to, t + dur)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(vol, t + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(bq).connect(gain).connect(master)
  src.start(t, Math.random() * 0.5)
  src.stop(t + dur + 0.02)
}

/** Escala pentatónica para que las notas seguidas siempre suenen bien juntas. */
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31]
const note = (base: number, step: number) => base * 2 ** (PENTATONIC[step % PENTATONIC.length] / 12)

export const sound = {
  get enabled() {
    return enabled
  },

  subscribe(fn: () => void) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },

  /** Prende o apaga. Llamar desde el click del botón (gesto del usuario). */
  set(on: boolean) {
    enabled = on
    try {
      localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off')
    } catch {
      /* modo privado: no se recuerda, pero funciona igual */
    }
    if (on) {
      ensureContext()
      // Dos notas hacia arriba para confirmar.
      setTimeout(() => {
        if (!canPlay()) return
        tone({ freq: 660, dur: 0.09, vol: 0.12 })
        tone({ freq: 990, dur: 0.14, vol: 0.12, delay: 0.08 })
      }, 30)
    }
    listeners.forEach((fn) => fn())
  },

  /** Con la preferencia guardada en "on": despierta el audio en el primer gesto. */
  wake() {
    if (enabled) ensureContext()
  },

  /** Corta los sonidos por un momento. */
  hush(ms: number) {
    hushUntil = performance.now() + ms
  },

  /** Despegue de un agente: soplido corto y suave. */
  whoosh() {
    if (!canPlay() || !throttle('whoosh', 90)) return
    noise({ dur: 0.28, vol: 0.035, filter: 'bandpass', freq: 500, to: 2400, q: 1.4, attack: 0.08 })
  },

  /** Click de un agente (o de varios a la vez). */
  click() {
    if (!canPlay() || !throttle('click', 45)) return
    tone({ freq: 1900, to: 1200, type: 'triangle', dur: 0.05, vol: 0.1 })
    noise({ dur: 0.025, vol: 0.04, filter: 'highpass', freq: 4000, attack: 0.002 })
  },

  /** Algo se armó: "pop" que sube. */
  pop() {
    if (!canPlay() || !throttle('pop', 70)) return
    tone({ freq: 380, to: 760, dur: 0.1, vol: 0.12 })
  },

  /** Marcado de un bloque ya armado: tic agudo y suave. */
  mark() {
    if (!canPlay() || !throttle('mark', 70)) return
    tone({ freq: 2400, dur: 0.045, vol: 0.045 })
  },

  /** Los agentes agarran algo para arrastrarlo. */
  grab() {
    if (!canPlay() || !throttle('grab', 120)) return
    tone({ freq: 240, to: 170, type: 'triangle', dur: 0.09, vol: 0.14 })
    noise({ dur: 0.05, vol: 0.04, filter: 'lowpass', freq: 900, attack: 0.003 })
  },

  /** Lo sueltan en su lugar: golpe grave. */
  drop() {
    if (!canPlay() || !throttle('drop', 120)) return
    tone({ freq: 150, to: 62, dur: 0.22, vol: 0.28 })
    tone({ freq: 1400, to: 900, type: 'triangle', dur: 0.04, vol: 0.06 })
  },

  /** Una tecla en la terminal. */
  key() {
    if (!canPlay() || !throttle('key', 28)) return
    noise({ dur: 0.022, vol: 0.06, filter: 'highpass', freq: 2200 + Math.random() * 1600, attack: 0.002 })
  },

  /** Paso de la terminal completo (✓). */
  ok() {
    if (!canPlay()) return
    tone({ freq: 1320, to: 1760, dur: 0.08, vol: 0.09 })
  },

  /** "En producción": arpegio que sube y un brillo arriba. */
  success() {
    if (!canPlay()) return
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone({ freq: f, type: 'triangle', dur: 0.45, vol: 0.1, delay: i * 0.075 }),
    )
    noise({ dur: 0.6, vol: 0.02, filter: 'highpass', freq: 6000, attack: 0.2, delay: 0.25 })
  },

  /** Aparece el logo de la intro: acorde que se abre. */
  logo() {
    if (!canPlay()) return
    ;[261.63, 392, 523.25, 783.99].forEach((f, i) =>
      tone({ freq: f, dur: 1.1, vol: 0.06, attack: 0.04 + i * 0.02 }),
    )
    tone({ freq: 1900, to: 1200, type: 'triangle', dur: 0.05, vol: 0.1 })
  },

  /** Cada agente en los créditos: nota que va subiendo. */
  blip(i: number) {
    if (!canPlay()) return
    tone({ freq: note(523.25, i), dur: 0.12, vol: 0.07 })
  },

  /** Pasar por un botón o enlace: tic casi imperceptible. */
  hover() {
    if (!canPlay() || !throttle('hover', 60)) return
    tone({ freq: 3200, dur: 0.025, vol: 0.025 })
  },
}
