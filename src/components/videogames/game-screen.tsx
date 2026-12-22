'use client'

import { useEffect, useRef } from 'react'
import { useReducedMotionSetting } from '@/components/games/use-scene-mode'
import type { GameId } from './games'
import { SCENES, SCREEN_H, SCREEN_W, snow } from './scenes'

const FPS = 15

/** The TV picture. Stops drawing when it's off screen or motion is off. */
export function GameScreen({ game }: { game: GameId }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotionSetting()
  const booted = useRef(false)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    if (reduced) {
      SCENES[game](ctx, 2.5)
      return
    }

    let frame = 0
    let last = -Infinity
    let start: number | null = null
    // A blast of static while the new cartridge settles; none on first load.
    const static_ = booted.current ? 650 : 0
    booted.current = true

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      if (now - last < 1000 / FPS) return
      last = now
      start ??= now
      if (now - start < static_) snow(ctx)
      else SCENES[game](ctx, (now - start - static_) / 1000 + 2.5)
    }
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting) frame = requestAnimationFrame(loop)
    })
    io.observe(canvas)
    return () => {
      io.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [game, reduced])

  return <canvas ref={ref} width={SCREEN_W} height={SCREEN_H} aria-hidden />
}
