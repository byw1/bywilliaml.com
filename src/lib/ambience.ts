import { audio, hiss, noiseBuffer, tone, type Recipe } from '@/lib/sound'

/**
 * The quiet background sound behind each page, under the site's one sound
 * switch. Like the effects it is all synthesised, so there is nothing to
 * download. A scene is made of slow layers that never stop, plus small events
 * scattered over them at random.
 */

/** Builds a layer that plays until the scene is stopped; returns its sources. */
type Layer = (c: BaseAudioContext, out: AudioNode) => AudioScheduledSourceNode[]

interface Scene {
  layers: Layer[]
  /** Something small happens every so often, `every` seconds apart on average. */
  events?: { every: number; play: () => Recipe }[]
}

/** Slowly wavering noise: air, a fire, a distant street. */
function air(type: BiquadFilterType, frequency: number, volume: number, sway = 0.12): Layer {
  return (c, out) => {
    const source = c.createBufferSource()
    source.buffer = noiseBuffer(c)
    source.loop = true
    const filter = c.createBiquadFilter()
    filter.type = type
    filter.frequency.value = frequency
    const gain = c.createGain()
    gain.gain.value = volume
    const lfo = c.createOscillator()
    lfo.frequency.value = sway
    const depth = c.createGain()
    depth.gain.value = volume * 0.4
    lfo.connect(depth).connect(gain.gain)
    source.connect(filter).connect(gain).connect(out)
    return [source, lfo]
  }
}

/** A held chord, each note swelling at its own pace so it never quite repeats. */
function pad(notes: number[], volume: number, type: OscillatorType = 'sine'): Layer {
  return (c, out) => {
    const soften = c.createBiquadFilter()
    soften.type = 'lowpass'
    soften.frequency.value = 900
    soften.connect(out)
    return notes.flatMap((note, i) => {
      const level = volume / notes.length
      const swell = c.createGain()
      swell.gain.value = level * 0.6
      swell.connect(soften)
      const lfo = c.createOscillator()
      lfo.frequency.value = 0.045 + i * 0.017
      const depth = c.createGain()
      depth.gain.value = level * 0.4
      lfo.connect(depth).connect(swell.gain)
      // Two voices a hair apart, for warmth.
      const voices = [-4, 4].map((cents) => {
        const osc = c.createOscillator()
        osc.type = type
        osc.frequency.value = note
        osc.detune.value = cents
        osc.connect(swell)
        return osc
      })
      return [...voices, lfo]
    })
  }
}

const pick = <T,>(from: T[]) => from[Math.floor(Math.random() * from.length)]
const both = (...recipes: Recipe[]): Recipe => (c, out, at) => recipes.forEach((r) => r(c, out, at))
/** One soft plucked note. */
const pluck = (notes: number[], volume: number, type: OscillatorType = 'triangle') => () => {
  const note = pick(notes)
  return tone(type, note, note, 0.9, volume)
}

const PENTATONIC = [392, 440, 523.25, 587.33, 659.25]

const SCENES = {
  /** Late evening: a low, warm chord. */
  home: { layers: [pad([110, 164.81, 246.94, 329.63], 0.16), air('lowpass', 260, 0.05)] },
  /** By the fire, where the letter was written. */
  about: {
    layers: [air('lowpass', 220, 0.16, 0.3), air('bandpass', 700, 0.02, 0.5)],
    events: [
      { every: 0.5, play: () => hiss(1500 + Math.random() * 2600, 900, 0.02 + Math.random() * 0.03, 0.05 + Math.random() * 0.1, { q: 2, attack: 0.002 }) },
      { every: 7, play: () => both(tone('sine', 150, 70, 0.12, 0.08), hiss(900, 500, 0.12, 0.08)) },
    ],
  },
  /** A workshop with the lights low. */
  projects: { layers: [pad([98, 146.83, 220, 293.66], 0.15, 'triangle'), air('bandpass', 420, 0.03)] },
  /** The room at night: a computer fan, and the city outside the window. */
  setup: {
    layers: [air('lowpass', 150, 0.2, 0.07), air('bandpass', 1100, 0.012, 0.05), pad([65.41, 130.81, 196], 0.08)],
    events: [{ every: 14, play: () => hiss(180, 420, 3.4, 0.09, { attack: 1.5, q: 0.7 }) }],
  },
  /** A casino lounge, with somebody else's chips. */
  casino: {
    layers: [pad([87.31, 130.81, 220, 329.63], 0.15, 'triangle'), air('bandpass', 480, 0.05, 0.2)],
    events: [
      { every: 5, play: () => both(tone('sine', 2500, 2350, 0.08, 0.02), tone('sine', 2700, 2500, 0.07, 0.015, 0.09)) },
    ],
  },
  /** A console left on its title screen. */
  arcade: {
    layers: [pad([130.81, 196, 261.63], 0.08, 'triangle'), air('lowpass', 180, 0.05)],
    events: [{ every: 1.3, play: pluck(PENTATONIC, 0.022, 'square') }],
  },
  /** A wall of televisions between programmes. */
  television: {
    layers: [air('highpass', 3200, 0.008, 0.4), pad([60, 120, 180], 0.1)],
    events: [{ every: 9, play: () => hiss(2600, 1800, 0.18, 0.03, { q: 0.8 }) }],
  },
  /** Party games: a music box that can't remember its tune. */
  party: {
    layers: [pad([130.81, 164.81, 196, 246.94], 0.09)],
    events: [{ every: 1.8, play: pluck(PENTATONIC, 0.045) }],
  },
  /** The same box, a little less innocent. */
  suspense: {
    layers: [pad([110, 130.81, 164.81, 207.65], 0.11), air('lowpass', 200, 0.05)],
    events: [{ every: 2.4, play: pluck([329.63, 349.23, 415.3, 440, 523.25], 0.04) }],
  },
} satisfies Record<string, Scene>

export type SceneName = keyof typeof SCENES

const FADE = 1.6

/** Starts a scene and returns the function that fades it out. */
export function startScene(name: SceneName) {
  const a = audio()
  if (!a) return () => {}
  const { ctx, out } = a
  const scene: Scene = SCENES[name]

  const level = ctx.createGain()
  level.gain.setValueAtTime(0, ctx.currentTime)
  level.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE)
  level.connect(out)

  const sources = scene.layers.flatMap((layer) => layer(ctx, level))
  sources.forEach((s) => s.start())

  const timers = new Set<ReturnType<typeof setTimeout>>()
  for (const { every, play } of scene.events ?? []) {
    const next = () => {
      const timer = setTimeout(() => {
        timers.delete(timer)
        if (ctx.state === 'running') play()(ctx, level, ctx.currentTime)
        next()
      }, every * (0.3 + Math.random() * 1.4) * 1000)
      timers.add(timer)
    }
    next()
  }

  return () => {
    timers.forEach(clearTimeout)
    const now = ctx.currentTime
    level.gain.cancelScheduledValues(now)
    level.gain.setTargetAtTime(0, now, FADE / 5)
    sources.forEach((s) => s.stop(now + FADE))
    sources[0].onended = () => level.disconnect()
  }
}
