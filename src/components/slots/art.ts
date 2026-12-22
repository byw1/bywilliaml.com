import type * as THREE from 'three'
import { canvasTexture } from '@/components/games/three-utils'
import { STOPS, STRIPS, type SlotSymbol } from '@/lib/slots/game'

type Ctx = CanvasRenderingContext2D

const INK = '#2a1512'

function blob(ctx: Ctx, x: number, y: number, r: number, light: string, dark: string) {
  const fill = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
  fill.addColorStop(0, light)
  fill.addColorStop(1, dark)
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.65)'
  ctx.beginPath()
  ctx.ellipse(x - r * 0.38, y - r * 0.42, r * 0.22, r * 0.13, -0.7, 0, Math.PI * 2)
  ctx.fill()
}

function leaf(ctx: Ctx, x: number, y: number, angle: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.fillStyle = '#3f9b3a'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(size * 0.5, -size * 0.5, size, 0)
  ctx.quadraticCurveTo(size * 0.5, size * 0.4, 0, 0)
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

/** Reel symbols, drawn rather than emoji so every device shows the same art. */
const DRAW: Record<SlotSymbol, (ctx: Ctx) => void> = {
  cherry(ctx) {
    ctx.beginPath()
    ctx.moveTo(-20, 18)
    ctx.quadraticCurveTo(-12, -22, 14, -42)
    ctx.quadraticCurveTo(18, -12, 24, 22)
    ctx.stroke()
    leaf(ctx, 12, -40, 0.25, 34)
    blob(ctx, -21, 24, 20, '#ff6b6b', '#a80f1e')
    blob(ctx, 24, 28, 20, '#ff6b6b', '#a80f1e')
  },
  lemon(ctx) {
    ctx.save()
    ctx.rotate(-0.45)
    const fill = ctx.createRadialGradient(-12, -14, 4, 0, 0, 48)
    fill.addColorStop(0, '#fff6a0')
    fill.addColorStop(1, '#e9b500')
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.moveTo(-50, 0)
    ctx.quadraticCurveTo(-38, -7, -32, -17)
    ctx.quadraticCurveTo(0, -46, 32, -17)
    ctx.quadraticCurveTo(38, -7, 50, 0)
    ctx.quadraticCurveTo(38, 7, 32, 17)
    ctx.quadraticCurveTo(0, 46, -32, 17)
    ctx.quadraticCurveTo(-38, 7, -50, 0)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
    leaf(ctx, 32, -28, -0.5, 26)
  },
  orange(ctx) {
    blob(ctx, 0, 6, 36, '#ffc46b', '#e36a00')
    leaf(ctx, 0, -28, -0.35, 32)
  },
  grapes(ctx) {
    ctx.beginPath()
    ctx.moveTo(0, -24)
    ctx.lineTo(4, -46)
    ctx.stroke()
    leaf(ctx, 3, -36, -0.1, 34)
    for (const [x, y] of [[-24, -14], [0, -18], [24, -14], [-13, 6], [13, 6], [0, 27]]) blob(ctx, x, y, 14, '#c79bff', '#5b21a8')
  },
  diamond(ctx) {
    const facets: [string, number[]][] = [
      ['#d9fbff', [-26, -30, 26, -30, 14, -8, -14, -8]],
      ['#8fe9ff', [-26, -30, -14, -8, -46, -8]],
      ['#5fd0f5', [26, -30, 46, -8, 14, -8]],
      ['#4cc3ee', [-46, -8, -14, -8, 0, 42]],
      ['#9ff0ff', [-14, -8, 14, -8, 0, 42]],
      ['#2b9fd6', [14, -8, 46, -8, 0, 42]],
    ]
    ctx.lineWidth = 2.5
    for (const [color, p] of facets) {
      ctx.fillStyle = color
      ctx.beginPath()
      for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1])
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
  },
  seven(ctx) {
    ctx.beginPath()
    for (const [x, y] of [[-34, -42], [36, -42], [36, -22], [6, 42], [-22, 42], [8, -18], [-18, -18], [-22, -8], [-34, -8]]) ctx.lineTo(x, y)
    ctx.closePath()
    const fill = ctx.createLinearGradient(0, -42, 0, 42)
    fill.addColorStop(0, '#ff5a5a')
    fill.addColorStop(1, '#b30d1d')
    ctx.lineWidth = 11
    ctx.strokeStyle = '#d6a84f'
    ctx.stroke()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = INK
    ctx.stroke()
  },
  clover(ctx) {
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(4, 28, 18, 46)
    ctx.lineWidth = 7
    ctx.strokeStyle = '#1d6b2c'
    ctx.stroke()
    ctx.lineWidth = 3
    ctx.strokeStyle = INK
    for (let i = 0; i < 4; i++) {
      ctx.save()
      ctx.rotate((i * Math.PI) / 2 + Math.PI / 4)
      const fill = ctx.createRadialGradient(0, -24, 2, 0, -20, 30)
      fill.addColorStop(0, '#86e27a')
      fill.addColorStop(1, '#1f8a3a')
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.bezierCurveTo(-32, -14, -24, -48, 0, -34)
      ctx.bezierCurveTo(24, -48, 32, -14, 0, 0)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
  },
  star(ctx) {
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 20 : 46
      const a = (i * Math.PI) / 5 - Math.PI / 2
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r + 3)
    }
    ctx.closePath()
    const fill = ctx.createLinearGradient(0, -44, 0, 44)
    fill.addColorStop(0, '#fff3a6')
    fill.addColorStop(1, '#f0a400')
    ctx.fillStyle = fill
    ctx.fill()
    ctx.stroke()
  },
}

/** Draws one symbol centred at (x, y), `size` across. */
export function drawSymbol(ctx: Ctx, symbol: SlotSymbol, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 108, size / 108)
  ctx.lineWidth = 3
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.strokeStyle = INK
  DRAW[symbol](ctx)
  ctx.restore()
}

const CELL = 160
const strips: THREE.CanvasTexture[] = []

/**
 * One reel's strip, wrapped around a cylinder lying on its side. U runs around
 * the drum, so each symbol is drawn turned a quarter to stand upright.
 */
export function stripTexture(reel: number) {
  strips[reel] ??= canvasTexture(CELL * STOPS, 256, (ctx) => {
    ctx.fillStyle = '#f7f1e2'
    ctx.fillRect(0, 0, CELL * STOPS, 256)
    STRIPS[reel].forEach((symbol, i) => {
      ctx.fillStyle = 'rgba(90,60,30,0.18)'
      ctx.fillRect(i * CELL - 1, 0, 2, 256)
      ctx.save()
      ctx.translate((i + 0.5) * CELL, 128)
      ctx.rotate(-Math.PI / 2)
      drawSymbol(ctx, symbol, 0, 0, 138)
      ctx.restore()
    })
  })
  return strips[reel]
}

export function marqueeTexture() {
  return canvasTexture(1024, 320, (ctx) => {
    const glow = ctx.createRadialGradient(512, 160, 20, 512, 160, 520)
    glow.addColorStop(0, '#fff6d8')
    glow.addColorStop(0.55, '#ffd77a')
    glow.addColorStop(1, '#d98a1c')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 1024, 320)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '700 270px Georgia, "Times New Roman", serif'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 22
    ctx.strokeStyle = '#3b0a0c'
    ctx.strokeText('404', 512, 172)
    ctx.fillStyle = '#c0202c'
    ctx.fillText('404', 512, 172)
  })
}

export function coinTexture() {
  return canvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = '#ffd35c'
    ctx.fillRect(0, 0, 128, 128)
    ctx.strokeStyle = '#b27a12'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(64, 64, 48, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#b27a12'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'italic 700 66px Georgia, "Times New Roman", serif'
    ctx.fillText('W', 62, 67)
  })
}
