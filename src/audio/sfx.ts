// Sound effects are synthesised with the Web Audio API, so there are no files to load.
let context: AudioContext | null = null
let enabled = false

export function setSoundEnabled(on: boolean) {
  enabled = on
}

function audio(): AudioContext | null {
  if (!enabled || typeof AudioContext === 'undefined') return null
  context ??= new AudioContext()
  return context
}

/** Browsers only allow sound after the player has touched or typed something. */
export function unlockSound(): () => void {
  const events = ['pointerup', 'touchend', 'keydown'] as const
  const resume = () => {
    if (enabled) void audio()?.resume()
  }
  events.forEach((e) => window.addEventListener(e, resume))
  return () => events.forEach((e) => window.removeEventListener(e, resume))
}

function tone(type: OscillatorType, from: number, to: number, start: number, length: number, volume: number) {
  const ctx = audio()
  if (!ctx || ctx.state !== 'running') return
  const at = ctx.currentTime + start
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(from, at)
  oscillator.frequency.exponentialRampToValueAtTime(to, at + length)
  gain.gain.setValueAtTime(volume, at)
  gain.gain.exponentialRampToValueAtTime(0.001, at + length)
  oscillator.connect(gain).connect(ctx.destination)
  oscillator.start(at)
  oscillator.stop(at + length)
}

/** A burst of filtered noise: the body of the explosion. */
function crash(length: number, volume: number) {
  const ctx = audio()
  if (!ctx || ctx.state !== 'running') return
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) {
    samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 2
  }
  const source = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()
  source.buffer = buffer
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(3500, ctx.currentTime)
  filter.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + length)
  gain.gain.value = volume
  source.connect(filter).connect(gain).connect(ctx.destination)
  source.start()
}

/** A correct prime: a blip that climbs with each one on the same wall. */
export function playHit(streak: number) {
  const pitch = 440 * 2 ** ((streak - 1) / 4)
  tone('square', pitch, pitch * 1.5, 0, 0.09, 0.12)
}

export function playBreak() {
  crash(0.5, 0.5)
  tone('sine', 150, 40, 0, 0.35, 0.5)
  ;[660, 880, 1320].forEach((f, i) => tone('triangle', f, f, 0.04 + i * 0.06, 0.16, 0.16))
}

export function playFail() {
  tone('sawtooth', 220, 55, 0, 0.55, 0.22)
  tone('square', 208, 52, 0, 0.55, 0.1)
}
