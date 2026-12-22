import type * as THREE from 'three'
import { canvasTexture } from '@/components/games/three-utils'
import { STOPS, STRIPS } from '@/lib/slots/game'
import { drawSymbol } from './symbols'

const CELL = 160
const BAND = 187
const strips: THREE.CanvasTexture[] = []

/**
 * One reel's strip, wrapped around a cylinder lying on its side. U runs around
 * the drum, so each symbol is drawn turned a quarter to stand upright.
 */
export function stripTexture(reel: number) {
  strips[reel] ??= canvasTexture(CELL * STOPS, BAND, (ctx) => {
    ctx.fillStyle = '#f7f1e2'
    ctx.fillRect(0, 0, CELL * STOPS, BAND)
    STRIPS[reel].forEach((symbol, i) => {
      ctx.fillStyle = 'rgba(90,60,30,0.18)'
      ctx.fillRect(i * CELL - 1, 0, 2, BAND)
      ctx.save()
      ctx.translate((i + 0.5) * CELL, BAND / 2)
      ctx.rotate(Math.PI / 2)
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
