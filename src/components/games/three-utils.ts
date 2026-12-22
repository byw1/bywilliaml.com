import * as THREE from 'three'

export function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** A rounded rectangle centred on the origin. */
export function roundedRect<T extends THREE.Path>(path: T, w: number, h: number, r: number): T {
  const x = w / 2
  const y = h / 2
  path.moveTo(-x + r, -y)
  path.lineTo(x - r, -y)
  path.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  path.lineTo(x, y - r)
  path.absarc(x - r, y - r, r, 0, Math.PI / 2, false)
  path.lineTo(-x + r, y)
  path.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  path.lineTo(-x, -y + r)
  path.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
  return path
}

/** Rescales a flat shape's UVs so a texture fills its w by h bounds once. */
export function fitUv(geometry: THREE.BufferGeometry, w: number, h: number) {
  const pos = geometry.attributes.position
  const uv = geometry.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5)
  uv.needsUpdate = true
  return geometry
}

/** Frame-rate independent smoothing toward a target. */
export function damp(from: number, to: number, speed: number, delta: number) {
  return THREE.MathUtils.damp(from, to, speed, delta)
}

export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3
export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

/** Three hard bands of light, for the flat sticker look. */
export function toonGradient() {
  const texture = new THREE.DataTexture(new Uint8Array([165, 220, 255]), 3, 1, THREE.RedFormat)
  texture.minFilter = THREE.NearestFilter
  texture.magFilter = THREE.NearestFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
  return texture
}
