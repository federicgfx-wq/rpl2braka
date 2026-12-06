/**
 * Web Audio API synthesizer for special student intro backsounds.
 * Generates bespoke thematic music/SFX per student without external audio assets.
 */
import raihaanMusic from '@/assets/spesialCard/raihaan/final.mp3'

let activeCtx: AudioContext | null = null
let activeTimers: number[] = []
let activeNodes: AudioNode[] = []
let activeAudioEl: HTMLAudioElement | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  if (!activeCtx || activeCtx.state === 'closed') {
    activeCtx = new Ctx()
  }
  if (activeCtx.state === 'suspended') {
    void activeCtx.resume()
  }
  return activeCtx
}

export function playExplosionSfx(intensity = 1): void {
  const ctx = getAudioContext()
  if (!ctx) return

  // Sub-bass shockwave thump
  playTone(ctx, 135, 0, 0.95, 'sine', Math.min(0.28, 0.22 * intensity), 24)
  // Low crunch impact
  playTone(ctx, 88, 0, 0.55, 'sawtooth', Math.min(0.18, 0.14 * intensity), 28)
  // Wide explosion roar (lowpass noise)
  playNoiseBurst(ctx, 0, 0.9, 1100, 'lowpass', Math.min(0.26, 0.22 * intensity))
  // High debris crackle tail
  playNoiseBurst(ctx, 0.06, 0.45, 2200, 'bandpass', Math.min(0.14, 0.11 * intensity))
}
export function stopSpecialBacksound(): void {
  if (activeAudioEl) {
    activeAudioEl.pause()
    activeAudioEl.currentTime = 0
    activeAudioEl = null
  }
  activeTimers.forEach((id) => window.clearTimeout(id))
  activeTimers = []
  activeNodes.forEach((node) => {
    try {
      if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
        ;(node as OscillatorNode).stop()
      }
      node.disconnect()
    } catch {
      // Ignore already-stopped nodes
    }
  })
  activeNodes = []
}

function schedule(delayMs: number, fn: () => void): void {
  const id = window.setTimeout(fn, delayMs)
  activeTimers.push(id)
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.14,
  endFreq?: number,
): void {
  const now = ctx.currentTime + startOffsetSec
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(freq, now)
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + durationSec)
  }

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.03, durationSec * 0.25))
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + durationSec + 0.02)
  activeNodes.push(osc, gain)
}

function playNoiseBurst(
  ctx: AudioContext,
  startOffsetSec: number,
  durationSec: number,
  filterFreq: number,
  filterType: BiquadFilterType = 'bandpass',
  gainPeak = 0.12,
): void {
  const sampleRate = ctx.sampleRate
  const length = Math.max(1, Math.floor(sampleRate * durationSec))
  const buffer = ctx.createBuffer(1, length, sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1
  }

  const src = ctx.createBufferSource()
  src.buffer = buffer

  const filter = ctx.createBiquadFilter()
  filter.type = filterType
  filter.frequency.setValueAtTime(filterFreq, ctx.currentTime + startOffsetSec)

  const gain = ctx.createGain()
  const now = ctx.currentTime + startOffsetSec
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)

  src.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)

  src.start(now)
  src.stop(now + durationSec + 0.02)
  activeNodes.push(src, filter, gain)
}

export function playSpecialBacksound(absen: number): void {
  stopSpecialBacksound()
  const ctx = getAudioContext()
  if (!ctx) return

  switch (absen) {
    case 1: {
      // Afa: Mailbox delivery chimes + paper whoosh
      playNoiseBurst(ctx, 0.05, 0.35, 900, 'bandpass', 0.08)
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 987.77, 1046.5]
      notes.forEach((n, i) => playTone(ctx, n, 0.15 + i * 0.22, 0.38, 'triangle', 0.14))
      break
    }
    case 5: {
      // Anandita: Math calculation synth pulses + harmonic resolve
      const pulses = [440, 554.37, 659.25, 880, 659.25, 880, 1108.73, 1318.51]
      pulses.forEach((f, i) => playTone(ctx, f, 0.08 + i * 0.26, 0.18, 'square', 0.06))
      schedule(2200, () => {
        ;[440, 554.37, 659.25, 880].forEach((f) => playTone(ctx, f, 0, 0.75, 'triangle', 0.09))
      })
      break
    }
    case 8: {
      // Arlan: Naval radar sonar pings + deep ship horn
      playTone(ctx, 98, 0.05, 1.1, 'sawtooth', 0.09, 92)
      playTone(ctx, 146.83, 0.05, 1.1, 'triangle', 0.08, 138)
      ;[0.35, 1.15, 1.95].forEach((t) => playTone(ctx, 1174.66, t, 0.42, 'sine', 0.14))
      playNoiseBurst(ctx, 0.2, 2.2, 420, 'lowpass', 0.06)
      break
    }
    case 14: {
      // Fadhil: Spider-Verse portal bass + glitch zaps + hero hits
      playTone(ctx, 55, 0.05, 0.9, 'sawtooth', 0.14, 42)
      playNoiseBurst(ctx, 0.08, 0.45, 1800, 'bandpass', 0.11)
      ;[0.7, 1.42, 2.14].forEach((t, idx) => {
        playTone(ctx, 220 + idx * 90, t, 0.16, 'sawtooth', 0.12, 880)
        playNoiseBurst(ctx, t + 0.04, 0.14, 2400, 'highpass', 0.09)
      })
      schedule(2850, () => {
        playTone(ctx, 110, 0, 0.65, 'square', 0.09, 55)
        playTone(ctx, 659.25, 0.55, 0.55, 'triangle', 0.13)
      })
      break
    }
    case 15: {
      // Nikko: Nahida Dendro magical harp & chimes
      const harp = [587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98]
      harp.forEach((f, i) => playTone(ctx, f, 0.08 + i * 0.24, 0.65, 'sine', 0.12))
      ;[587.33, 880, 1174.66].forEach((f) => playTone(ctx, f, 2.0, 1.1, 'triangle', 0.08))
      break
    }
    case 17: {
      // Grendy: Error glitch buzz -> Windows startup chord
      ;[0.04, 0.22, 0.44].forEach((t) => playTone(ctx, 150, t, 0.14, 'sawtooth', 0.11, 95))
      schedule(1050, () => {
        const winChord = [261.63, 329.63, 392.0, 523.25, 659.25]
        winChord.forEach((f, i) => playTone(ctx, f, i * 0.14, 1.0, 'triangle', 0.11))
      })
      break
    }
    case 18: {
      // Habib: Solar hum -> warning alarm (1.05s) -> blackhole suction (1.75s) -> SUPERNOVA EXPLOSION (3.65s)
      playTone(ctx, 64, 0.05, 1.0, 'sine', 0.09, 72)
      ;[1.05, 1.3, 1.55].forEach((t) => playTone(ctx, 880, t, 0.14, 'square', 0.08, 660))
      schedule(1750, () => {
        playTone(ctx, 48, 0, 1.85, 'sawtooth', 0.13, 28)
        playTone(ctx, 96, 0.05, 1.8, 'sine', 0.14, 440)
        playNoiseBurst(ctx, 0.1, 1.7, 360, 'lowpass', 0.11)
      })
      schedule(3650, () => {
        playExplosionSfx(1.25)
      })
      break
    }
    case 24: {
      // Lukluul: Rose petals romantic waltz harp + bloom chord
      const waltz = [349.23, 440, 523.25, 659.25, 587.33, 698.46, 880, 1046.5]
      waltz.forEach((f, i) => playTone(ctx, f, 0.08 + i * 0.21, 0.58, 'sine', 0.12))
      schedule(1820, () => {
        ;[523.25, 659.25, 783.99, 1046.5].forEach((f) => playTone(ctx, f, 0, 1.05, 'triangle', 0.11))
      })
      break
    }
    case 27: {
      // Mubarok: Masterball wobble ticks -> burst explosion + catch fanfare
      ;[0.35, 1.05, 1.75].forEach((t) => {
        playTone(ctx, 320, t, 0.12, 'triangle', 0.13, 520)
      })
      schedule(2350, () => {
        playExplosionSfx(0.85)
        const fanfare = [523.25, 659.25, 783.99, 1046.5]
        fanfare.forEach((f, i) => playTone(ctx, f, i * 0.13, 0.42, 'triangle', 0.14))
      })
      break
    }
    case 28: {
      // Nazna: Sunflower stem grow notes -> sunny golden bloom chord
      const growNotes = [261.63, 329.63, 392.0, 493.88, 523.25]
      growNotes.forEach((f, i) => playTone(ctx, f, 0.08 + i * 0.2, 0.42, 'triangle', 0.12))
      schedule(1150, () => {
        ;[523.25, 659.25, 783.99, 1174.66].forEach((f, i) =>
          playTone(ctx, f, i * 0.08, 1.25, 'sine', 0.12),
        )
        playTone(ctx, 1567.98, 0.35, 0.9, 'sine', 0.09)
      })
      break
    }
    case 32: {
      // Raihaan: Putar musik dari folder asset spesial Raihaan (final.mp3)
      const audio = new Audio(raihaanMusic)
      audio.volume = 0.85
      activeAudioEl = audio
      void audio.play().catch(() => {})
      break
    }
  }
}
