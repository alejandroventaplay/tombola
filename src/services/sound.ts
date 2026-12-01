/**
 * Sonidos sintetizados con Web Audio (sin archivos: funciona offline). El navegador solo deja sonar
 * después de un toque o tecla: el primer atajo del operador los habilita.
 */
let ctx: AudioContext | null = null
let master: GainNode | null = null
let muted = false
let roll: { src: AudioBufferSourceNode; gain: GainNode } | null = null

function ac(): AudioContext | null {
  if (muted) return null
  try {
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.gain.value = 0.7
      master.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

export const unlockAudio = () => void ac()
export const isMuted = () => muted
export function setMuted(m: boolean) {
  muted = m
  if (m) stopRoll()
}

function noiseBuffer(c: AudioContext, seconds: number) {
  const b = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return b
}

function tone(freq: number, dur: number, type: OSCType = 'sine', vol = 0.3, at = 0, slideTo?: number) {
  const c = ac()
  if (!c || !master) return
  const t = c.currentTime + at
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + dur + 0.05)
}
type OSCType = 'sine' | 'square' | 'sawtooth' | 'triangle'

function burst(dur: number, freq: number, q: number, vol: number, at = 0, type: BiquadFilterType = 'bandpass') {
  const c = ac()
  if (!c || !master) return
  const t = c.currentTime + at
  const s = c.createBufferSource()
  s.buffer = noiseBuffer(c, dur)
  const f = c.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  const g = c.createGain()
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  s.connect(f).connect(g).connect(master)
  s.start(t)
}

/** «Tic» de cada nombre que pasa en la tómbola. */
export const tick = () => tone(1500 + Math.random() * 300, 0.035, 'square', 0.06)
/** Golpe al frenar. */
export const thump = () => {
  tone(140, 0.45, 'sine', 0.7, 0, 50)
  burst(0.12, 2000, 0.8, 0.25)
}
/** «Ding» suave por cada nuevo calificado. */
export const ding = () => {
  tone(1318, 0.5, 'sine', 0.18)
  tone(1976, 0.6, 'sine', 0.08, 0.04)
}
/** Chapuzón al caer a la piscina. */
export const splash = () => {
  burst(0.9, 900, 0.6, 0.6)
  burst(0.5, 3000, 1.2, 0.25, 0.05)
  tone(420, 0.25, 'sine', 0.25, 0, 120)
}
/** Clic de las paletas del tablero de aeropuerto. */
export const flap = () => burst(0.025, 2500, 2, 0.12)
/** Timbre «¡Buen viaje!». */
export const stamp = () => {
  tone(90, 0.3, 'sine', 0.8, 0, 45)
  burst(0.08, 1200, 1, 0.4)
}
/** Fanfarria del ganador: arpegio mayor con brillo. */
export function fanfare() {
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((f, i) => {
    tone(f, 0.5, 'sawtooth', 0.12, i * 0.12)
    tone(f, 0.5, 'triangle', 0.18, i * 0.12)
  })
  ;[523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(f, 1.6, 'triangle', 0.14, 0.55))
  burst(1.6, 6000, 0.5, 0.05, 0.55, 'highpass')
}

/** Redoble que acompaña el giro; su volumen sigue la velocidad (0 a 1). */
export function startRoll() {
  const c = ac()
  if (!c || !master || roll) return
  const src = c.createBufferSource()
  src.buffer = noiseBuffer(c, 2)
  src.loop = true
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = 220
  f.Q.value = 0.7
  const am = c.createGain()
  const lfo = c.createOscillator()
  lfo.frequency.value = 22
  const lfoGain = c.createGain()
  lfoGain.gain.value = 0.5
  am.gain.value = 0.5
  lfo.connect(lfoGain).connect(am.gain)
  const gain = c.createGain()
  gain.gain.value = 0.0001
  src.connect(f).connect(am).connect(gain).connect(master)
  src.start()
  lfo.start()
  roll = { src, gain }
}
export function rollLevel(v: number) {
  if (!roll || !ctx) return
  roll.gain.gain.setTargetAtTime(Math.max(0.0001, v * 0.5), ctx.currentTime, 0.05)
}
export function stopRoll() {
  if (!roll || !ctx) return
  const r = roll
  roll = null
  r.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04)
  setTimeout(() => r.src.stop(), 300)
}
