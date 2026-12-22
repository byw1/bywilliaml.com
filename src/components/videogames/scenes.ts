import type { GameId } from './games'

/**
 * Little pixel-art loops for the TV, one per game. Each draws a whole frame at
 * SCREEN_W by SCREEN_H for a time in seconds, so any single frame also works as
 * a still when motion is off.
 */
export const SCREEN_W = 192
export const SCREEN_H = 120

type Ctx = CanvasRenderingContext2D

function rect(ctx: Ctx, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), w, h)
}

function poly(ctx: Ctx, color: string, points: number[]) {
  ctx.fillStyle = color
  ctx.beginPath()
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.closePath()
  ctx.fill()
}

const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453
  return s - Math.floor(s)
}

/** Blocks scrolling past under a square sun. */
function minecraft(ctx: Ctx, t: number) {
  const B = 8
  rect(ctx, '#7fb4ff', 0, 0, SCREEN_W, SCREEN_H)
  rect(ctx, '#a9cdff', 0, 50, SCREEN_W, 30)
  rect(ctx, '#fff6c9', 150, 12, 16, 16)
  for (let i = 0; i < 4; i++) {
    const x = ((i * 67 - t * 3) % 260 + 260) % 260 - 40
    rect(ctx, 'rgba(255,255,255,0.85)', x, 14 + (i % 3) * 9, 34, 6)
    rect(ctx, 'rgba(255,255,255,0.85)', x + 8, 10 + (i % 3) * 9, 16, 4)
  }
  const scroll = t * 14
  const first = Math.floor(scroll / B)
  const top = (c: number) => 9 + Math.round(Math.sin(c * 0.22) * 1.6 + Math.sin(c * 0.09 + 2) * 1.8)
  for (let i = -3; i <= SCREEN_W / B + 3; i++) {
    const col = first + i
    const x = col * B - scroll
    const h = top(col)
    for (let row = h; row < 15; row++) {
      const y = row * B
      const depth = row - h
      const n = hash(col * 31 + row * 7)
      const base = depth === 0 ? '#6b4a2f' : depth < 3 ? '#79553a' : '#7d7d7d'
      rect(ctx, base, x, y, B, B)
      rect(ctx, 'rgba(0,0,0,0.16)', x + Math.floor(n * 6), y + Math.floor(n * 40) % 6, 2, 2)
      if (depth >= 4 && n > 0.88) {
        rect(ctx, n > 0.95 ? '#5ce0e6' : '#1f1f1f', x + 2, y + 2, 2, 2)
        rect(ctx, n > 0.95 ? '#5ce0e6' : '#1f1f1f', x + 5, y + 4, 2, 2)
      }
      if (depth === 0) {
        rect(ctx, '#5fa03a', x, y, B, 3)
        rect(ctx, '#5fa03a', x + (n > 0.5 ? 1 : 4), y + 3, 2, 1)
      }
    }
    if (col % 9 === 4) {
      const y = h * B
      rect(ctx, '#5a3d22', x + 1, y - 20, 6, 20)
      rect(ctx, '#3f7a2a', x - 8, y - 30, 24, 14)
      rect(ctx, '#4d8f34', x - 4, y - 37, 16, 8)
    }
  }
}

/** A paint swirl behind a fanned hand. */
function balatro(ctx: Ctx, t: number) {
  const image = ctx.createImageData(SCREEN_W, SCREEN_H)
  const px = image.data
  for (let y = 0; y < SCREEN_H; y += 2) {
    for (let x = 0; x < SCREEN_W; x += 2) {
      const u = (x - 96) / 60
      const v = (y - 60) / 60
      const r = Math.hypot(u, v)
      const a = Math.atan2(v, u) + r * 1.6 - t * 0.25
      const w = Math.sin(a * 3 + Math.sin(r * 4 - t * 0.6) * 1.8) + Math.sin(u * 3 + t * 0.4) * 0.4
      const c = w > 0.55 ? [222, 68, 59] : w > -0.25 ? [38, 44, 60] : [0, 108, 180]
      for (let k = 0; k < 4; k++) {
        const i = ((y + (k >> 1)) * SCREEN_W + x + (k & 1)) * 4
        px[i] = c[0]
        px[i + 1] = c[1]
        px[i + 2] = c[2]
        px[i + 3] = 255
      }
    }
  }
  ctx.putImageData(image, 0, 0)
  const suits = ['#d8343c', '#26262e', '#d8343c', '#26262e', '#d8343c']
  suits.forEach((color, i) => {
    const k = i - 2
    ctx.save()
    ctx.translate(96 + k * 27, 72 + Math.abs(k) * 4 + Math.sin(t * 2 + i) * 2.5 - (i === 2 ? 10 : 0))
    ctx.rotate(k * 0.09)
    rect(ctx, 'rgba(0,0,0,0.35)', -11, -16, 26, 38)
    rect(ctx, '#f6f1e4', -13, -19, 26, 38)
    if (i % 2) poly(ctx, color, [0, -9, 8, 3, 2, 3, 4, 9, -4, 9, -2, 3, -8, 3])
    else poly(ctx, color, [0, 9, -8, -2, -5, -8, 0, -4, 5, -8, 8, -2])
    rect(ctx, color, -10, -16, 4, 5)
    rect(ctx, color, 6, 11, 4, 5)
    ctx.restore()
  })
}

/** Belts feeding a factory under a ringed planet. */
function satisfactory(ctx: Ctx, t: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, 80)
  sky.addColorStop(0, '#26355e')
  sky.addColorStop(1, '#f0a56b')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H)
  ctx.fillStyle = '#e6c9b0'
  ctx.beginPath()
  ctx.arc(150, 26, 15, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#f7e6d4'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.ellipse(150, 26, 26, 6, -0.35, 0, Math.PI * 2)
  ctx.stroke()
  poly(ctx, '#5a4a63', [0, 74, 24, 46, 46, 66, 74, 38, 108, 70, 140, 52, 192, 74, 192, 84, 0, 84])
  rect(ctx, '#3c4a3a', 0, 76, SCREEN_W, 44)
  for (let i = 0; i < 3; i++) {
    const x = 20 + i * 58
    rect(ctx, '#3a3f4a', x + 6, 30, 7, 24)
    rect(ctx, '#e8792b', x + 6, 30, 7, 4)
    for (let s = 0; s < 3; s++) {
      const age = (t * 0.45 + s / 3 + i * 0.2) % 1
      ctx.globalAlpha = 0.5 * (1 - age)
      rect(ctx, '#e9e4de', x + 5 + age * 14, 26 - age * 24, 5 + Math.round(age * 7), 5 + Math.round(age * 5))
    }
    ctx.globalAlpha = 1
    rect(ctx, '#4c5361', x, 52, 40, 28)
    rect(ctx, '#e8792b', x, 52, 40, 5)
    rect(ctx, '#1b1e26', x + 5, 62, 18, 10)
    const fill = (t * 0.6 + i * 0.3) % 1
    rect(ctx, '#6fe08a', x + 6, 63, Math.round(16 * fill), 8)
    rect(ctx, Math.floor(t * 3 + i) % 2 ? '#6fe08a' : '#2c4a35', x + 29, 64, 4, 4)
  }
  for (const [y, dir] of [[88, 1], [106, -1]]) {
    rect(ctx, '#20232b', 0, y, SCREEN_W, 8)
    rect(ctx, '#e8792b', 0, y + 8, SCREEN_W, 2)
    for (let i = -1; i < 25; i++) rect(ctx, '#3b404c', i * 8 + ((((t * 22 * dir) % 8) + 8) % 8), y + 1, 2, 6)
    for (let i = 0; i < 8; i++) {
      const x = ((((i * 26 + t * 22 * dir) % 208) + 208) % 208) - 10
      rect(ctx, dir > 0 ? '#c56a3f' : '#aab4c4', x, y - 5, 10, 6)
      rect(ctx, dir > 0 ? '#e79a6c' : '#d8e0ec', x + 1, y - 5, 8, 2)
    }
  }
}

/** A tiny isometric island, revealed tile by tile. */
function polytopia(ctx: Ctx, t: number) {
  rect(ctx, '#8fd3f2', 0, 0, SCREEN_W, SCREEN_H)
  const map = ['wwggw', 'wgmgg', 'gfcfg', 'ggfmw', 'wggww']
  map.forEach((line, r) =>
    [...line].forEach((kind, c) => {
      const x = 96 + (c - r) * 17
      const water = kind === 'w'
      const y = 26 + (c + r) * 9.5 + (water ? 3 + Math.sin(t * 2 + r + c) : 0)
      const top = water ? '#3f9be0' : (r + c) % 2 ? '#8fd14f' : '#84c545'
      poly(ctx, water ? '#2f7fc0' : '#7a5a3a', [x - 17, y, x, y + 9.5, x, y + 18, x - 17, y + 8.5])
      poly(ctx, water ? '#286eaa' : '#664a2f', [x + 17, y, x, y + 9.5, x, y + 18, x + 17, y + 8.5])
      poly(ctx, top, [x, y - 9.5, x + 17, y, x, y + 9.5, x - 17, y])
      if (kind === 'm') {
        poly(ctx, '#8b8f9c', [x - 11, y + 2, x, y - 20, x, y + 7])
        poly(ctx, '#6d7180', [x + 11, y + 2, x, y - 20, x, y + 7])
        poly(ctx, '#ffffff', [x - 4, y - 12, x, y - 20, x + 4, y - 12, x, y - 9])
      } else if (kind === 'f') {
        for (const [dx, dy] of [[-6, 0], [5, -2], [0, 4]]) {
          poly(ctx, '#2f7d3b', [x + dx - 4, y + dy, x + dx, y + dy - 12, x + dx + 4, y + dy])
        }
      } else if (kind === 'c') {
        for (const [dx, h] of [[-6, 9], [1, 15], [7, 7]]) {
          rect(ctx, '#f4ead6', x + dx - 3, y - h + 3, 6, h)
          poly(ctx, '#d8433f', [x + dx - 4, y - h + 3, x + dx, y - h - 3, x + dx + 4, y - h + 3])
        }
      }
    }),
  )
  const hop = Math.abs(Math.sin(t * 3)) * 5
  const leg = Math.floor(t * 0.5) % 2
  const ux = 96 + (leg ? 17 : -17)
  const uy = 54.5 - hop
  rect(ctx, '#d8433f', ux - 4, uy - 8, 8, 9)
  rect(ctx, '#f1c79b', ux - 3, uy - 13, 6, 5)
  rect(ctx, '#7a5a3a', ux + 5, uy - 14, 1, 15)
}

/** Two towers, one river, and a push down the bridge. */
function clash(ctx: Ctx, t: number) {
  for (let y = 0; y < SCREEN_H; y += 12)
    for (let x = 0; x < SCREEN_W; x += 12) rect(ctx, (x + y) % 24 ? '#7fb548' : '#8bc152', x, y, 12, 12)
  rect(ctx, '#3f9be0', 88, 0, 16, SCREEN_H)
  for (let i = 0; i < 6; i++) rect(ctx, '#7cc4f5', 91 + (i % 2) * 6, ((i * 22 + t * 10) % 132) - 8, 3, 8)
  for (const y of [24, 82]) {
    rect(ctx, '#a87646', 84, y, 24, 14)
    for (let i = 0; i < 4; i++) rect(ctx, '#7e5530', 86 + i * 6, y, 1, 14)
  }
  const tower = (x: number, y: number, color: string, big = false) => {
    const s = big ? 24 : 18
    rect(ctx, 'rgba(0,0,0,0.25)', x - s / 2 + 2, y - s / 2 + 4, s, s)
    rect(ctx, '#c9c2b4', x - s / 2, y - s / 2, s, s)
    rect(ctx, color, x - s / 2 + 3, y - s / 2 + 3, s - 6, s - 6)
    if (big) poly(ctx, '#ffd54a', [x - 6, y + 4, x - 6, y - 4, x - 3, y, x, y - 6, x + 3, y, x + 6, y - 4, x + 6, y + 4])
  }
  tower(16, 60, '#3b6fd8', true)
  tower(38, 31, '#3b6fd8')
  tower(38, 89, '#3b6fd8')
  tower(176, 60, '#d8433f', true)
  tower(154, 31, '#d8433f')
  tower(154, 89, '#d8433f')
  const march = (t * 0.16) % 1
  for (let i = 0; i < 3; i++) {
    const bx = 52 + march * 84 - i * 9
    const bob = Math.abs(Math.sin(t * 8 + i)) * 2
    rect(ctx, '#3b6fd8', bx, 27 - bob, 6, 7)
    rect(ctx, '#f1c79b', bx + 1, 23 - bob, 4, 4)
    const rx = 136 - march * 84 + i * 9
    rect(ctx, '#d8433f', rx, 86 - bob, 6, 7)
    rect(ctx, '#f1c79b', rx + 1, 82 - bob, 4, 4)
  }
  const shot = (t * 1.4) % 1
  rect(ctx, '#ffdf6b', 48 + shot * 100, 60 - Math.sin(shot * Math.PI) * 26, 4, 4)
  rect(ctx, '#2a1c3f', 48, 111, 96, 7)
  rect(ctx, '#e06bf0', 49, 112, Math.round(94 * ((t * 0.2) % 1)), 5)
}

export const SCENES: Record<GameId, (ctx: Ctx, t: number) => void> = {
  minecraft,
  balatro,
  satisfactory,
  polytopia,
  'clash-royale': clash,
}

/** Untuned-TV snow, for the moment between cartridges. */
export function snow(ctx: Ctx) {
  const image = ctx.createImageData(SCREEN_W, SCREEN_H)
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] = image.data[i + 1] = image.data[i + 2] = Math.random() * 190
    image.data[i + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
}
