/*
 * What the sky over Los Angeles is doing, and how the setup room should be lit
 * to match. Pure maths, no three.js, so the About page can use it for free.
 */

const LA = { lat: 34.0522, lon: -118.2437 }
const RAD = Math.PI / 180

export type Phase = "morning" | "day" | "sunset" | "night"
export const PHASES: Phase[] = ["morning", "day", "sunset", "night"]

export interface Sun {
  /** Degrees above the horizon; negative once it has set. */
  altitude: number
  /** True from solar midnight to solar noon. */
  rising: boolean
}

/** Low-precision solar position (good to a fraction of a degree). */
export function sunOverLA(date: Date): Sun {
  const days = date.getTime() / 86_400_000 - 10_957.5 // since J2000
  const meanLon = 280.46 + 0.9856474 * days
  const anomaly = (357.528 + 0.9856003 * days) * RAD
  const lon = (meanLon + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD
  const tilt = 23.439 * RAD
  const dec = Math.asin(Math.sin(tilt) * Math.sin(lon))
  const ra = Math.atan2(Math.cos(tilt) * Math.sin(lon), Math.cos(lon)) / RAD
  const sidereal = 280.46062 + 360.98564737 * days + LA.lon
  const hour = ((((sidereal - ra + 180) % 360) + 360) % 360) - 180
  const lat = LA.lat * RAD
  const altitude = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hour * RAD)) / RAD
  return { altitude, rising: hour < 0 }
}

export function phaseOf({ altitude, rising }: Sun): Phase {
  if (altitude < -7) return "night"
  if (altitude < 9) return rising ? "morning" : "sunset"
  return rising && altitude < 22 ? "morning" : "day"
}

/** A representative sun for each phase, used for previews and the still images. */
export const PHASE_SUN: Record<Phase, Sun> = {
  morning: { altitude: 9, rising: true },
  day: { altitude: 48, rising: false },
  sunset: { altitude: 1.5, rising: false },
  night: { altitude: -20, rising: false },
}

export function laClock(date: Date) {
  return date.toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" })
}

/* ---------- lighting ---------- */

type RGB = [number, number, number]

export interface Look {
  skyTop: string
  skyMid: string
  skyLow: string
  /** Sunlight (or moonlight) through the window. */
  sun: string
  sunPower: number
  /** Soft light bouncing around the room. */
  fill: string
  fillPower: number
  /** The room's own warm lamp. */
  lampPower: number
  /** Violet strip behind the monitors. */
  led: number
  /** Strength of reflections. */
  env: number
  /** City windows and stars, 0 to 1. */
  city: number
}

const NIGHT: Look = {
  skyTop: "#060817", skyMid: "#141a44", skyLow: "#49306b",
  sun: "#8ea6ff", sunPower: 0.9, fill: "#9a90d8", fillPower: 0.75, lampPower: 26, led: 1, env: 0.5, city: 1,
}
const DUSK: Look = {
  skyTop: "#232a66", skyMid: "#94457f", skyLow: "#ff8a57",
  sun: "#ff7d55", sunPower: 3, fill: "#c79bc4", fillPower: 0.9, lampPower: 20, led: 0.85, env: 0.55, city: 0.8,
}
const GOLDEN: Look = {
  skyTop: "#4a62ad", skyMid: "#f2946a", skyLow: "#ffd38c",
  sun: "#ff9d4d", sunPower: 11, fill: "#ffcfb0", fillPower: 1.05, lampPower: 11, led: 0.55, env: 0.6, city: 0.35,
}
const DAWN: Look = {
  skyTop: "#34498f", skyMid: "#b98bb4", skyLow: "#ffc9a3",
  sun: "#ffb48a", sunPower: 3, fill: "#b9b4e0", fillPower: 0.95, lampPower: 17, led: 0.75, env: 0.55, city: 0.55,
}
const MORNING: Look = {
  skyTop: "#6fa8e6", skyMid: "#c9dff0", skyLow: "#ffe6bd",
  sun: "#ffd08a", sunPower: 11, fill: "#ece6ff", fillPower: 1.9, lampPower: 7, led: 0.22, env: 0.85, city: 0,
}
const DAY: Look = {
  skyTop: "#2f7fdd", skyMid: "#83c0f4", skyLow: "#e4f2fc",
  sun: "#fff3dc", sunPower: 10, fill: "#e8efff", fillPower: 2.7, lampPower: 7, led: 0.1, env: 1.05, city: 0,
}

const EVENING_STOPS: [number, Look][] = [[-14, NIGHT], [-4, DUSK], [3, GOLDEN], [24, DAY]]
const MORNING_STOPS: [number, Look][] = [[-14, NIGHT], [-4, DAWN], [8, MORNING], [30, DAY]]

const parse = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB
const mix = (a: number, b: number, t: number) => a + (b - a) * t

function mixHex(a: string, b: string, t: number) {
  const [x, y] = [parse(a), parse(b)]
  return "#" + x.map((v, i) => Math.round(mix(v, y[i], t)).toString(16).padStart(2, "0")).join("")
}

export function lookFor({ altitude, rising }: Sun): Look {
  const stops = rising ? MORNING_STOPS : EVENING_STOPS
  if (altitude <= stops[0][0]) return stops[0][1]
  for (let i = 1; i < stops.length; i++) {
    const [hi, b] = stops[i]
    if (altitude > hi) continue
    const [lo, a] = stops[i - 1]
    const t = (altitude - lo) / (hi - lo)
    const out = {} as Record<string, string | number>
    for (const key of Object.keys(a) as (keyof Look)[]) {
      const [va, vb] = [a[key], b[key]]
      out[key] = typeof va === "string" ? mixHex(va, vb as string, t) : mix(va, vb as number, t)
    }
    return out as unknown as Look
  }
  return stops[stops.length - 1][1]
}
