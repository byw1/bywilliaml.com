import type * as THREE from 'three'
import { canvasTexture } from '@/components/games/three-utils'
import { isRed, type Card, type ChipValue, type Rank, type Suit } from '@/lib/blackjack/game'

/** Everything printed on the table, drawn to canvases once and reused. */

const W = 320
const H = 448
const SERIF = 'Georgia, "Times New Roman", serif'
const RED = '#c0202c'
const BLACK = '#17171b'

/** Suits as paths, so no platform swaps them for emoji. Centred, size s. */
export function drawSuit(ctx: CanvasRenderingContext2D, suit: Suit, x: number, y: number, s: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s / 100, s / 100)
  ctx.beginPath()
  if (suit === '♥') {
    ctx.moveTo(0, 46)
    ctx.bezierCurveTo(-18, 22, -48, 6, -48, -18)
    ctx.bezierCurveTo(-48, -46, -12, -52, 0, -22)
    ctx.bezierCurveTo(12, -52, 48, -46, 48, -18)
    ctx.bezierCurveTo(48, 6, 18, 22, 0, 46)
  } else if (suit === '♦') {
    ctx.moveTo(0, -52)
    ctx.quadraticCurveTo(16, -20, 38, 0)
    ctx.quadraticCurveTo(16, 20, 0, 52)
    ctx.quadraticCurveTo(-16, 20, -38, 0)
    ctx.quadraticCurveTo(-16, -20, 0, -52)
  } else if (suit === '♠') {
    ctx.moveTo(0, -50)
    ctx.bezierCurveTo(16, -24, 46, -8, 46, 14)
    ctx.bezierCurveTo(46, 38, 14, 40, 5, 20)
    ctx.quadraticCurveTo(6, 40, 18, 50)
    ctx.lineTo(-18, 50)
    ctx.quadraticCurveTo(-6, 40, -5, 20)
    ctx.bezierCurveTo(-14, 40, -46, 38, -46, 14)
    ctx.bezierCurveTo(-46, -8, -16, -24, 0, -50)
  } else {
    ctx.arc(0, -25, 22, 0, Math.PI * 2)
    ctx.moveTo(-4, 10)
    ctx.arc(-25, 10, 21, 0, Math.PI * 2)
    ctx.moveTo(46, 10)
    ctx.arc(25, 10, 21, 0, Math.PI * 2)
    ctx.moveTo(-8, -10)
    ctx.lineTo(8, -10)
    ctx.lineTo(5, 20)
    ctx.quadraticCurveTo(6, 40, 18, 50)
    ctx.lineTo(-18, 50)
    ctx.quadraticCurveTo(-6, 40, -5, 20)
    ctx.closePath()
  }
  ctx.fill()
  ctx.restore()
}

const L = 0.3
const C = 0.5
const R = 0.7
const T = 0.2
const B = 0.8
const PIPS: Partial<Record<Rank, [number, number][]>> = {
  '2': [[C, T], [C, B]],
  '3': [[C, T], [C, C], [C, B]],
  '4': [[L, T], [R, T], [L, B], [R, B]],
  '5': [[L, T], [R, T], [C, C], [L, B], [R, B]],
  '6': [[L, T], [R, T], [L, C], [R, C], [L, B], [R, B]],
  '7': [[L, T], [R, T], [C, 0.35], [L, C], [R, C], [L, B], [R, B]],
  '8': [[L, T], [R, T], [C, 0.35], [L, C], [R, C], [C, 0.65], [L, B], [R, B]],
  '9': [[L, T], [R, T], [L, 0.4], [R, 0.4], [C, C], [L, 0.6], [R, 0.6], [L, B], [R, B]],
  '10': [[L, T], [R, T], [C, 0.3], [L, 0.4], [R, 0.4], [L, 0.6], [R, 0.6], [C, 0.7], [L, B], [R, B]],
}

function drawFace(ctx: CanvasRenderingContext2D, { suit, rank }: Card) {
  const ink = isRed(suit) ? RED : BLACK
  ctx.fillStyle = '#fbf8f0'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  for (const flip of [false, true]) {
    ctx.save()
    if (flip) {
      ctx.translate(W, H)
      ctx.rotate(Math.PI)
    }
    ctx.font = `700 ${rank === '10' ? 54 : 62}px ${SERIF}`
    ctx.fillText(rank, 40, 46)
    drawSuit(ctx, suit, 40, 98, 40)
    ctx.restore()
  }

  const pips = PIPS[rank]
  if (pips) {
    for (const [x, y] of pips) {
      ctx.save()
      ctx.translate(x * W, y * H)
      if (y > 0.5) ctx.rotate(Math.PI)
      drawSuit(ctx, suit, 0, 0, 62)
      ctx.restore()
    }
    return
  }
  if (rank === 'A') {
    drawSuit(ctx, suit, W / 2, H / 2, 170)
    return
  }

  // Court cards: a framed monogram, mirrored top to bottom like the real thing.
  const [x, y, w, h] = [74, 52, W - 148, H - 104]
  ctx.fillStyle = isRed(suit) ? '#f3dcd3' : '#dfe0ea'
  ctx.fillRect(x, y, w, h)
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.strokeStyle = '#c99a3c'
  ctx.globalAlpha = 0.4
  ctx.lineWidth = 3
  for (let i = -h; i < w; i += 22) {
    ctx.beginPath()
    ctx.moveTo(x + i, y)
    ctx.lineTo(x + i + h, y + h)
    ctx.moveTo(x + i + h, y)
    ctx.lineTo(x + i, y + h)
    ctx.stroke()
  }
  ctx.restore()
  ctx.strokeStyle = '#c99a3c'
  ctx.lineWidth = 6
  ctx.strokeRect(x, y, w, h)
  for (const flip of [false, true]) {
    ctx.save()
    if (flip) {
      ctx.translate(W, H)
      ctx.rotate(Math.PI)
    }
    ctx.fillStyle = '#c99a3c'
    crown(ctx, rank, W / 2, y + 44)
    ctx.fillStyle = ink
    ctx.font = `700 112px ${SERIF}`
    ctx.fillText(rank, W / 2, y + 114)
    ctx.restore()
  }
  ctx.strokeStyle = '#c99a3c'
  ctx.beginPath()
  ctx.moveTo(x, H / 2)
  ctx.lineTo(x + w, H / 2)
  ctx.stroke()
}

function crown(ctx: CanvasRenderingContext2D, rank: Rank, x: number, y: number) {
  const points = rank === 'K' ? 5 : rank === 'Q' ? 3 : 1
  const half = rank === 'J' ? 18 : 42
  ctx.beginPath()
  ctx.moveTo(x - half, y + 16)
  for (let i = 0; i < points; i++) {
    const step = (half * 2) / points
    const left = x - half + i * step
    ctx.lineTo(left + step / 2, y - 20)
    ctx.lineTo(left + step, i === points - 1 ? y + 16 : y + 2)
  }
  ctx.closePath()
  ctx.fill()
}

const faces = new Map<string, THREE.CanvasTexture>()
export function cardFace(card: Card) {
  let texture = faces.get(card.id)
  if (!texture) {
    texture = canvasTexture(W, H, (ctx) => drawFace(ctx, card))
    faces.set(card.id, texture)
  }
  return texture
}

let back: THREE.CanvasTexture | null = null
export function cardBack() {
  back ??= canvasTexture(W, H, (ctx) => {
    ctx.fillStyle = '#fbf8f0'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#121016'
    ctx.fillRect(16, 16, W - 32, H - 32)
    ctx.save()
    ctx.beginPath()
    ctx.rect(26, 26, W - 52, H - 52)
    ctx.clip()
    ctx.strokeStyle = 'rgba(214,168,79,0.5)'
    ctx.lineWidth = 2.5
    for (let i = -H; i < W + H; i += 24) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i + H, H)
      ctx.moveTo(i, 0)
      ctx.lineTo(i - H, H)
      ctx.stroke()
    }
    ctx.restore()
    ctx.strokeStyle = '#d6a84f'
    ctx.lineWidth = 4
    ctx.strokeRect(26, 26, W - 52, H - 52)
    ctx.fillStyle = '#121016'
    ctx.beginPath()
    ctx.arc(W / 2, H / 2, 62, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#d6a84f'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `italic 700 74px ${SERIF}`
    ctx.fillText('W', W / 2 - 3, H / 2 + 4)
  })
  return back
}

export const CHIP_COLORS: Record<ChipValue, string> = { 1: '#e9e6df', 5: '#c22733', 25: '#1f8a55', 100: '#1c1b22' }

export function chipTop(value: ChipValue) {
  const color = CHIP_COLORS[value]
  const light = value === 1
  return canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 256, 256)
    ctx.translate(128, 128)
    ctx.fillStyle = light ? '#33415f' : '#f5f1e6'
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4)
      ctx.fillRect(-15, 92, 30, 40)
    }
    ctx.strokeStyle = light ? '#33415f' : '#f5f1e6'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(0, 0, 82, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = light ? '#33415f' : '#f5f1e6'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `700 ${value === 100 ? 72 : 88}px ${SERIF}`
    ctx.fillText(String(value), 0, 5)
  })
}

export function chipSide(value: ChipValue) {
  return canvasTexture(256, 16, (ctx) => {
    ctx.fillStyle = CHIP_COLORS[value]
    ctx.fillRect(0, 0, 256, 16)
    ctx.fillStyle = value === 1 ? '#33415f' : '#f5f1e6'
    for (let i = 0; i < 8; i++) ctx.fillRect(i * 32 + 10, 0, 11, 16)
    // A dark seam, so stacked chips read as separate chips.
    ctx.fillStyle = 'rgba(0,0,0,0.55)'
    ctx.fillRect(0, 0, 256, 2)
    ctx.fillRect(0, 14, 256, 2)
  })
}

/** The printed layout. The canvas covers `w` by `d` table units around (0, cz). */
export function feltTexture(w: number, d: number, cz: number, betZ: number) {
  const px = 220
  return canvasTexture(w * px, d * px, (ctx) => {
    const cw = w * px
    const ch = d * px
    const at = (x: number, z: number) => [(x + w / 2) * px, (z - cz + d / 2) * px] as const

    const glow = ctx.createRadialGradient(cw / 2, ch * 0.45, 0, cw / 2, ch * 0.45, cw * 0.55)
    glow.addColorStop(0, '#12734b')
    glow.addColorStop(1, '#073a27')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, cw, ch)

    // Nap: a cheap speckle tile, so the cloth isn't a flat fill.
    const tile = document.createElement('canvas')
    tile.width = tile.height = 128
    const tctx = tile.getContext('2d')!
    const image = tctx.createImageData(128, 128)
    for (let i = 0; i < image.data.length; i += 4) {
      const v = Math.random() < 0.5 ? 0 : 255
      image.data[i] = image.data[i + 1] = image.data[i + 2] = v
      image.data[i + 3] = Math.random() * 20
    }
    tctx.putImageData(image, 0, 0)
    ctx.fillStyle = ctx.createPattern(tile, 'repeat')!
    ctx.fillRect(0, 0, cw, ch)

    const gold = 'rgba(236,200,120,0.85)'
    const arcText = (text: string, radius: number, size: number, color: string, spacing: number) => {
      ctx.save()
      const [x, y] = at(0, -4.4)
      ctx.translate(x, y)
      ctx.font = `700 ${size}px ${SERIF}`
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const widths = [...text].map((c) => ctx.measureText(c).width + spacing)
      const total = widths.reduce((a, b) => a + b, 0)
      let angle = total / 2 / (radius * px)
      ;[...text].forEach((c, i) => {
        const half = widths[i] / 2 / (radius * px)
        angle -= half
        ctx.save()
        ctx.rotate(angle)
        ctx.fillText(c, 0, radius * px)
        ctx.restore()
        angle -= half
      })
      ctx.restore()
    }
    arcText('BLACKJACK PAYS 3 TO 2', 4.29, 40, gold, 5)
    arcText('Dealer stands on all 17s', 4.51, 23, 'rgba(255,255,255,0.55)', 2)

    ctx.strokeStyle = gold
    ctx.lineWidth = 5
    const [bx, by] = at(0, betZ)
    ctx.beginPath()
    ctx.arc(bx, by, 0.36 * px, 0, Math.PI * 2)
    ctx.stroke()
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(bx, by, 0.31 * px, 0, Math.PI * 2)
    ctx.stroke()
  })
}
