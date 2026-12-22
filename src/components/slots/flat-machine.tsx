'use client'

import { useEffect, useRef } from 'react'
import type { SlotSymbol } from '@/lib/slots/game'

function FlatSymbol({ symbol }: { symbol: SlotSymbol }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    let live = true
    void import('./symbols').then(({ drawSymbol }) => {
      if (!live) return
      ctx.clearRect(0, 0, 160, 160)
      drawSymbol(ctx, symbol, 80, 80, 140)
    })
    return () => {
      live = false
    }
  }, [symbol])
  return <canvas ref={ref} width={160} height={160} role="img" aria-label={symbol} className="size-20 rounded-lg bg-[#f7f1e2]" />
}

/** The machine without WebGL: the same three symbols, no drums. */
export function FlatMachine({ symbols, spinning }: { symbols: SlotSymbol[]; spinning: boolean }) {
  return (
    <div className="absolute inset-x-0 top-0 bottom-52 grid place-items-center">
      <div className="rounded-3xl border border-yellow-600/50 bg-[#5c0c14] p-6 text-center">
        <p className="mb-4 text-5xl font-bold text-yellow-300" aria-hidden>
          404
        </p>
        <div className={`flex gap-2 transition-opacity ${spinning ? 'opacity-30' : ''}`}>
          {symbols.map((symbol, i) => (
            <FlatSymbol key={i} symbol={symbol} />
          ))}
        </div>
      </div>
    </div>
  )
}
