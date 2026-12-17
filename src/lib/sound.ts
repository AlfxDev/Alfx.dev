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

/**
 * iPhone: con el interruptor de silencio activado, Safari calla todo lo que suena por Web Audio.
 * Un audio mudo en bucle (y, donde existe, `navigator.audioSession`) le indica que la página
 * reproduce sonido como un video, y entonces Web Audio suena igual. Se arranca desde un gesto.
 */
let silentKeeper: HTMLAudioElement | null = null

function silentWavUrl() {
  // WAV PCM de 16 bits, mono, 8 kHz, medio segundo de silencio.
  const samples = 4000
  const buffer = new ArrayBuffer(44 + samples * 2)
  const v = new DataView(buffer)
  const str = (o: number, t: string) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)))
  str(0, 'RIFF')
  v.setUint32(4, 36 + samples * 2, true)
  str(8, 'WAVEfmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, 8000, true)
  v.setUint32(28, 16000, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  str(36, 'data')
  v.setUint32(40, samples * 2, true)
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }))
}

function unlockPlayback() {
  try {
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'playback'
  } catch {
    /* no soportado */
  }
  try {
    if (!silentKeeper) {
      silentKeeper = new Audio(silentWavUrl())
      silentKeeper.loop = true
      silentKeeper.setAttribute('playsinline', '')
    }
    if (silentKeeper.paused) void silentKeeper.play().catch(() => {})
  } catch {
    /* sin <audio>: Web Audio igual funciona fuera de iOS */
  }
}

/** Crea o despierta el contexto de audio. Tiene que llamarse desde un gesto del usuario. */
function ensureContext() {
  unlockPlayback()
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
  // 'suspended' o, en iPhone, 'interrupted' (al volver de otra app): se reanuda con este gesto.
  if (ctx.state !== 'running') void ctx.resume().then(startMusic, () => {})
  else startMusic()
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


/* ------------------------------------------------------------------ */
/* Música de fondo generativa: crece en capas a medida que se arma la página */
/* ------------------------------------------------------------------ */

/**
 * Etapas: 0 entrada (solo un colchón grave), 1 portada (acordes), 2 sobre mí (arpegio),
 * 3 proyectos (pulso grave), 4 deploy (brillo arriba y filtro abierto). Nunca baja.
 */
let stage = -1
let musicBus: GainNode | null = null
let duckBus: GainNode | null = null
let padFilter: BiquadFilterNode | null = null
let echoIn: GainNode | null = null
let schedulerId: number | null = null
let nextStepTime = 0
let step = 0

const BPM = 84
const STEP = 60 / BPM / 4 // semicorchea
const STEPS_PER_CHORD = 32 // dos compases por acorde
/** Volumen máximo de la música (con el control al 100 %). */
const MUSIC_MAX = 0.32
const MUSIC_KEY = 'alfx:music'
/** Nivel elegido por el visitante, de 0 a 1. Por defecto 80 %: de fondo, unos 4 dB debajo del máximo. */
let musicVolume = readMusicVolume()

function readMusicVolume() {
  try {
    const v = Number(localStorage.getItem(MUSIC_KEY))
    return localStorage.getItem(MUSIC_KEY) !== null && v >= 0 && v <= 1 ? v : 0.8
  } catch {
    return 0.8
  }
}

/** Ganancia real de la música según el control (curva cuadrática: el oído no es lineal). */
const musicGain = () => Math.max(0.0001, MUSIC_MAX * musicVolume * musicVolume)

/** La menor, colores suaves: Am9 → Fmaj7 → Cmaj7 → Em7. Frecuencias del acorde y raíz grave. */
const CHORDS = [
  { root: 55, tones: [220, 261.63, 329.63, 392, 493.88] },
  { root: 43.65, tones: [174.61, 220, 261.63, 329.63] },
  { root: 65.41, tones: [196, 261.63, 329.63, 493.88] },
  { root: 41.2, tones: [164.81, 196, 246.94, 293.66] },
]

function buildMusicGraph() {
  if (!ctx || !master || musicBus) return
  musicBus = ctx.createGain()
  musicBus.gain.value = 0.0001
  duckBus = ctx.createGain()
  // Compresor propio de la música: la nivela para que nada sobresalga del fondo.
  const leveler = ctx.createDynamicsCompressor()
  leveler.threshold.value = -26
  leveler.knee.value = 12
  leveler.ratio.value = 3.5
  leveler.attack.value = 0.02
  leveler.release.value = 0.3
  musicBus.connect(leveler).connect(duckBus).connect(master)

  padFilter = ctx.createBiquadFilter()
  padFilter.type = 'lowpass'
  padFilter.frequency.value = 500
  padFilter.Q.value = 0.7
  padFilter.connect(musicBus)

  // Eco para el arpegio: le da aire sin sumar notas.
  echoIn = ctx.createGain()
  const delay = ctx.createDelay(1)
  delay.delayTime.value = STEP * 3
  const feedback = ctx.createGain()
  feedback.gain.value = 0.38
  const wet = ctx.createGain()
  wet.gain.value = 0.45
  echoIn.connect(musicBus)
  echoIn.connect(delay)
  delay.connect(feedback).connect(delay)
  delay.connect(wet).connect(musicBus)
}

/** Una voz con envolvente lenta, para el colchón y los acordes. */
function voice(dest: AudioNode, freq: number, t: number, dur: number, vol: number, type: OscillatorType, attack: number, detune = 0) {
  if (!ctx) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  osc.detune.value = detune
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(vol, t + attack)
  gain.gain.setValueAtTime(vol, t + Math.max(attack, dur - attack))
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur + attack)
  osc.connect(gain).connect(dest)
  osc.start(t)
  osc.stop(t + dur + attack + 0.05)
}

/** Programa lo que suena en un paso (semicorchea) del compás. */
function scheduleStep(i: number, t: number) {
  if (!ctx || !padFilter || !echoIn || !musicBus) return
  const chord = CHORDS[Math.floor(i / STEPS_PER_CHORD) % CHORDS.length]
  const chordDur = STEP * STEPS_PER_CHORD
  const inChord = i % STEPS_PER_CHORD

  // Etapa 0+: colchón grave en la raíz, dos osciladores apenas desafinados.
  if (inChord === 0) {
    voice(padFilter, chord.root * 2, t, chordDur, 0.09, 'sine', 1.6)
    voice(padFilter, chord.root * 2, t, chordDur, 0.04, 'triangle', 1.6, 7)
    // La misma raíz una octava arriba: los parlantes de celular casi no reproducen los graves.
    voice(padFilter, chord.root * 4, t, chordDur, 0.05, 'triangle', 1.8, -5)
  }

  // Etapa 1+: el acorde entero, entrando lento.
  if (stage >= 1 && inChord === 0) {
    chord.tones.forEach((f, k) => voice(padFilter!, f, t + k * 0.05, chordDur, 0.04, 'triangle', 2.2, k % 2 ? 6 : -6))
  }

  // Etapa 2+: arpegio suelto en corcheas, con eco.
  if (stage >= 2 && i % 2 === 0 && Math.random() < 0.55) {
    const f = chord.tones[Math.floor(Math.random() * chord.tones.length)] * 2
    voice(echoIn, f, t, 0.14, 0.06, 'triangle', 0.005)
  }

  // Etapa 3+: pulso grave y redondo en el 1 y el 3 de cada compás.
  if (stage >= 3 && i % 8 === 0) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.setValueAtTime(chord.root * 2, t)
    osc.frequency.exponentialRampToValueAtTime(chord.root, t + 0.25)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.22, t + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45)
    osc.connect(gain).connect(musicBus)
    osc.start(t)
    osc.stop(t + 0.5)
  }

  // Etapa 4: brillo arriba, notas largas y agudas.
  if (stage >= 4 && i % 8 === 4 && Math.random() < 0.7) {
    const f = chord.tones[Math.floor(Math.random() * chord.tones.length)] * 4
    voice(echoIn, f, t, 0.8, 0.02, 'sine', 0.3)
  }
}

/** Planificador con anticipación: programa en el reloj de audio lo que viene en los próximos 150 ms. */
function tick() {
  if (!ctx) return
  while (nextStepTime < ctx.currentTime + 0.15) {
    scheduleStep(step, nextStepTime)
    nextStepTime += STEP
    step++
  }
}

/** El filtro se abre con cada etapa: la música se vuelve más brillante a medida que avanzás. */
function applyStage() {
  if (!ctx || !padFilter) return
  const cutoff = [900, 1400, 1900, 2500, 3600][Math.max(0, stage)] ?? 3600
  padFilter.frequency.setTargetAtTime(cutoff, ctx.currentTime, 1.5)
}

function startMusic() {
  if (!ctx || ctx.state !== 'running' || !enabled || stage < 0 || schedulerId !== null) return
  buildMusicGraph()
  if (!musicBus) return
  applyStage()
  musicBus.gain.cancelScheduledValues(ctx.currentTime)
  musicBus.gain.setTargetAtTime(musicGain(), ctx.currentTime, 1.2)
  nextStepTime = ctx.currentTime + 0.1
  schedulerId = window.setInterval(tick, 50)
  tick()
}

function stopMusic() {
  if (schedulerId !== null) {
    clearInterval(schedulerId)
    schedulerId = null
  }
  if (ctx && musicBus) {
    musicBus.gain.cancelScheduledValues(ctx.currentTime)
    musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3)
  }
}

/** Baja la música un momento para que los efectos se escuchen claros. */
function duck() {
  if (!ctx || !duckBus || schedulerId === null || !throttle('duck', 150)) return
  const t = ctx.currentTime
  duckBus.gain.cancelScheduledValues(t)
  duckBus.gain.setTargetAtTime(0.55, t, 0.03)
  duckBus.gain.setTargetAtTime(1, t + 0.25, 0.25)
}

// Pestaña oculta: silencio total (y no gasta batería); al volver, sigue.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    if (document.hidden) {
      void ctx.suspend()
      silentKeeper?.pause()
    }
    // Al volver se intenta reanudar; en iPhone puede necesitar un toque (lo hace `wake`).
    else if (enabled) void ctx.resume().then(startMusic, () => {})
  })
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
    if (!on) {
      stopMusic()
      silentKeeper?.pause()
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

  /** Con el sonido prendido: despierta o reanuda el audio con cualquier gesto (si hace falta). */
  wake() {
    if (enabled && (!ctx || ctx.state !== 'running' || silentKeeper?.paused)) ensureContext()
  },

  /** Volumen de la música elegido (0 a 1). */
  get musicVolume() {
    return musicVolume
  },

  /** Cambia el volumen de la música al instante y lo recuerda. */
  setMusicVolume(v: number) {
    musicVolume = Math.min(1, Math.max(0, v))
    try {
      localStorage.setItem(MUSIC_KEY, String(musicVolume))
    } catch {
      /* modo privado */
    }
    if (ctx && musicBus && schedulerId !== null) {
      musicBus.gain.cancelScheduledValues(ctx.currentTime)
      musicBus.gain.setTargetAtTime(musicGain(), ctx.currentTime, 0.08)
    }
    listeners.forEach((fn) => fn())
  },

  /** La página llegó a una nueva etapa: la música suma capas (nunca baja). */
  stage(n: number) {
    if (n <= stage) return
    stage = n
    applyStage()
    startMusic()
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
    duck()
    tone({ freq: 1900, to: 1200, type: 'triangle', dur: 0.05, vol: 0.1 })
    noise({ dur: 0.025, vol: 0.04, filter: 'highpass', freq: 4000, attack: 0.002 })
  },

  /** Algo se armó: "pop" que sube. */
  pop() {
    if (!canPlay() || !throttle('pop', 70)) return
    duck()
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
    duck()
    tone({ freq: 240, to: 170, type: 'triangle', dur: 0.09, vol: 0.14 })
    noise({ dur: 0.05, vol: 0.04, filter: 'lowpass', freq: 900, attack: 0.003 })
  },

  /** Lo sueltan en su lugar: golpe grave. */
  drop() {
    if (!canPlay() || !throttle('drop', 120)) return
    duck()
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
    duck()
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone({ freq: f, type: 'triangle', dur: 0.45, vol: 0.1, delay: i * 0.075 }),
    )
    noise({ dur: 0.6, vol: 0.02, filter: 'highpass', freq: 6000, attack: 0.2, delay: 0.25 })
  },

  /** Aparece el logo de la intro: acorde que se abre. */
  logo() {
    if (!canPlay()) return
    duck()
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
