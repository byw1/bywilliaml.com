'use client'

import { useSyncExternalStore } from 'react'

/**
 * Site-wide sound effects. Everything is synthesised with Web Audio, so there
 * are no files to download, and nothing plays until the visitor turns sound on
 * with the SoundToggle in the root layout. The choice is remembered.
 *
 *   import { playSound } from '@/lib/sound'
 *   onClick={() => playSound('click')}
 *
 * playSound is a no-op on the server and while sound is off, so call it freely.
 * For a one-off that isn't in the list, use playCustom. The quiet background
 * sound behind each page is in ambience.ts.
 */

const STORAGE_KEY = 'sound'
/** Most sounds allowed to start inside one 50ms window, so bursts can't clip. */
const MAX_BURST = 6

export type Recipe = (ctx: AudioContext, out: AudioNode, at: number) => void

let ctx: AudioContext | null = null
let master: GainNode | null = null
let noise: AudioBuffer | null = null
/** Used when storage is blocked, so the toggle still works for this page view. */
let memory = false
let storageWorks = true
let burstStart = 0
let burstCount = 0
const listeners = new Set<() => void>()

function read(): boolean {
  if (typeof window === 'undefined') return false
  if (!storageWorks) return memory
  try {
    return localStorage.getItem(STORAGE_KEY) === 'on'
  } catch {
    storageWorks = false
    return memory
  }
}

/** The shared audio context and volume. Null on the server. */
export function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === 'undefined' || typeof AudioContext === 'undefined') return null
  if (!ctx || !master) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0.5
    master.connect(ctx.destination)
  }
  return { ctx, out: master }
}

export function noiseBuffer(c: BaseAudioContext) {
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  return noise
}

/** A pitched blip that glides from one frequency to another. */
export function tone(
  type: OscillatorType,
  from: number,
  to: number,
  length: number,
  volume: number,
  delay = 0,
): Recipe {
  return (c, out, at) => {
    const start = at + delay
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, start)
    osc.frequency.exponentialRampToValueAtTime(to, start + length)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    osc.connect(gain).connect(out)
    osc.start(start)
    osc.stop(start + length + 0.02)
  }
}

/** A band of filtered noise: paper, air and friction. */
export function hiss(
  from: number,
  to: number,
  length: number,
  volume: number,
  { q = 1, attack = 0.01, delay = 0 }: { q?: number; attack?: number; delay?: number } = {},
): Recipe {
  return (c, out, at) => {
    const start = at + delay
    const source = c.createBufferSource()
    const filter = c.createBiquadFilter()
    const gain = c.createGain()
    source.buffer = noiseBuffer(c)
    source.loop = true
    filter.type = 'bandpass'
    filter.Q.value = q
    filter.frequency.setValueAtTime(from, start)
    filter.frequency.exponentialRampToValueAtTime(to, start + length)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(volume, start + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    source.connect(filter).connect(gain).connect(out)
    source.start(start, Math.random() * 0.5)
    source.stop(start + length + 0.02)
  }
}

const SOUNDS = {
  /** Buttons, dock icons, toggles. */
  click: [tone('triangle', 900, 420, 0.05, 0.25), hiss(3200, 2400, 0.02, 0.12)],
  /** A keyboard key. */
  key: [hiss(2600, 1500, 0.03, 0.3, { q: 2 }), tone('sine', 210, 120, 0.04, 0.18)],
  /** One short pen stroke; repeat it for a longer line. */
  pen: [hiss(4200, 5600, 0.12, 0.1, { q: 3, attack: 0.03 })],
  /** A page turning, or paper unrolling. */
  page: [hiss(900, 3800, 0.28, 0.22, { attack: 0.09 })],
  /** A playing card landing or flipping. */
  card: [hiss(2200, 1100, 0.07, 0.35), tone('sine', 170, 90, 0.05, 0.15)],
  /** A chip or coin landing. */
  chip: [tone('sine', 2500, 2300, 0.09, 0.14), tone('sine', 3750, 3500, 0.07, 0.08, 0.012)],
  /** A slot reel passing one symbol. */
  tick: [tone('square', 1300, 900, 0.018, 0.06)],
  /** A card, folder or bubble popping out. */
  pop: [tone('sine', 280, 720, 0.09, 0.28)],
  /** Something big moving past: page transitions, zooms. */
  whoosh: [hiss(260, 1500, 0.5, 0.3, { q: 0.8, attack: 0.2 })],
  /** Something heavy landing. */
  thud: [tone('sine', 130, 48, 0.2, 0.5), hiss(400, 160, 0.08, 0.2)],
  /** Winning. */
  win: [
    tone('triangle', 523, 523, 0.16, 0.2),
    tone('triangle', 659, 659, 0.16, 0.2, 0.09),
    tone('triangle', 784, 784, 0.16, 0.2, 0.18),
    tone('triangle', 1047, 1047, 0.36, 0.22, 0.27),
  ],
  /** Losing. */
  lose: [tone('triangle', 330, 311, 0.2, 0.18), tone('triangle', 247, 196, 0.36, 0.18, 0.17)],
} satisfies Record<string, Recipe[]>

export type SoundName = keyof typeof SOUNDS

export function isSoundOn() {
  return read()
}

export function setSoundOn(on: boolean) {
  memory = on
  try {
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off')
  } catch {
    storageWorks = false
  }
  // The toggle is a click, which is the moment browsers allow audio to start.
  if (on) void audio()?.ctx.resume().catch(() => {})
  else void ctx?.suspend().catch(() => {})
  listeners.forEach((l) => l())
}

/** Plays your own Web Audio graph under the same toggle and volume. */
export function playCustom(recipe: Recipe) {
  if (!read()) return
  const a = audio()
  if (!a) return
  if (a.ctx.state !== 'running') {
    // Returning visitor who hasn't clicked yet: the browser keeps audio locked,
    // and queued sounds would all fire at once later. Unlock, skip this one.
    void a.ctx.resume().catch(() => {})
    if (!navigator.userActivation?.hasBeenActive) return
  }
  const now = performance.now()
  if (now - burstStart > 50) {
    burstStart = now
    burstCount = 0
  }
  if (++burstCount > MAX_BURST) return
  recipe(a.ctx, a.out, a.ctx.currentTime)
}

export function playSound(name: SoundName) {
  playCustom((c, out, at) => SOUNDS[name].forEach((layer) => layer(c, out, at)))
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function useSoundOn() {
  return useSyncExternalStore(subscribe, read, () => false)
}
