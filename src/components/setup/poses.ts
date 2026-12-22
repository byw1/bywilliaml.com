import type { GearId } from "@/app/setup/gear"

type V3 = [number, number, number]

export const DESK_Y = 0.74
export const FOV = 38

/** Where each item's hotspot floats and where the camera flies to inspect it. */
export const FOCUS: Record<GearId, { hotspot: V3; target: V3; camera: V3 }> = {
  monitors: { hotspot: [0, 1.42, -1.72], target: [0, 1.1, -1.75], camera: [0.35, 1.3, -0.15] },
  macbook: { hotspot: [0.74, 1.02, -1.46], target: [0.7, 0.82, -1.4], camera: [1.0, 1.15, -0.62] },
  keyboard: { hotspot: [-0.05, 0.86, -1.23], target: [-0.05, 0.77, -1.25], camera: [0.0, 1.25, -0.55] },
  mouse: { hotspot: [0.34, 0.86, -1.2], target: [0.34, 0.78, -1.22], camera: [0.6, 1.15, -0.65] },
  streamdeck: { hotspot: [-0.48, 0.88, -1.27], target: [-0.48, 0.79, -1.3], camera: [-0.62, 1.12, -0.7] },
  mic: { hotspot: [-0.8, 1.08, -1.42], target: [-0.8, 0.9, -1.45], camera: [-1.1, 1.2, -0.7] },
  speakers: { hotspot: [0.88, 1.03, -1.78], target: [0.6, 0.6, -1.7], camera: [1.5, 1.05, -0.4] },
  airpods: { hotspot: [0.52, 0.84, -1.09], target: [0.52, 0.76, -1.1], camera: [0.75, 1.02, -0.62] },
  chair: { hotspot: [0.05, 1.32, -0.5], target: [0.05, 0.7, -0.6], camera: [1.6, 1.4, 1.1] },
}

/** The view /setup opens on, and the one the About page's room flies into. */
export const HOME: { target: V3; camera: V3 } = { target: [0, 0.95, -1.35], camera: [2.1, 1.75, 1.35] }
