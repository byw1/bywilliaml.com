'use client'

import { useEffect, useRef } from 'react'
import { SIGNATURE_PATHS } from '@/lib/signature'
import { playSound } from '@/lib/sound'
import { inkTargets, runInk } from './signature-ink'

export { SIGNATURE_PATHS }

const MS_PER_PX = 0.28
const PEN_LIFT_MS = 70
const HOLD_MS = 220

export type IntroStage = 'drawing' | 'forming' | 'done'

interface SignatureIntroProps {
  stage: IntroStage
  /** The pen has lifted: uncover the page while the ink flies. */
  onForming: () => void
  onDone: () => void
}

/**
 * The signature draws itself, then its ink breaks apart and settles into the
 * shape of whatever is marked up with data-part="corner" / "title" underneath.
 * Any tap, key or scroll skips it.
 */
export function SignatureIntro({ stage, onForming, onDone }: SignatureIntroProps) {
  const groupRef = useRef<SVGGElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (stage !== 'drawing') return
    const g = groupRef.current
    if (!g) return
    let at = 200
    for (const path of g.querySelectorAll('path')) {
      const length = path.getTotalLength()
      path.style.transition = 'none'
      path.style.strokeDasharray = `${length}`
      path.style.strokeDashoffset = `${length}`
      // Commit the hidden dash state before the transition arms, so the
      // stroke draws from zero instead of popping in fully drawn.
      path.getBoundingClientRect()
      path.style.transition = `stroke-dashoffset ${Math.round(length * MS_PER_PX)}ms cubic-bezier(0.45, 0.05, 0.35, 0.95) ${Math.round(at)}ms`
      path.style.strokeDashoffset = '0'
      at += length * MS_PER_PX + PEN_LIFT_MS
    }
    g.style.visibility = 'visible'
    const pen = setInterval(() => playSound('pen'), 130)
    const lift = setTimeout(() => clearInterval(pen), at)
    const form = setTimeout(onForming, at + HOLD_MS)
    return () => {
      clearInterval(pen)
      clearTimeout(lift)
      clearTimeout(form)
    }
  }, [stage, onForming])

  useEffect(() => {
    if (stage !== 'forming') return
    const g = groupRef.current
    const canvas = canvasRef.current
    if (!g || !canvas) return onDone()
    playSound('whoosh')
    return runInk(canvas, Array.from(g.querySelectorAll('path')), inkTargets(), onDone)
  }, [stage, onDone])

  useEffect(() => {
    if (stage === 'done') return
    const events = ['pointerdown', 'keydown', 'wheel'] as const
    events.forEach((name) => window.addEventListener(name, onDone, { passive: true }))
    return () => events.forEach((name) => window.removeEventListener(name, onDone))
  }, [stage, onDone])

  if (stage === 'done') return null

  return (
    <div
      data-intro
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex cursor-pointer touch-none items-center justify-center motion-reduce:hidden ${
        stage === 'drawing' ? 'bg-black' : ''
      }`}
    >
      <svg viewBox="60 30 850 340" className={`w-[min(80vw,520px)] ${stage === 'forming' ? 'invisible' : ''}`}>
        <g
          ref={groupRef}
          style={{ visibility: stage === 'forming' ? 'inherit' : 'hidden' }}
          fill="none"
          stroke="#ffffff"
          strokeWidth={4.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {SIGNATURE_PATHS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </svg>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 size-full" />
      {stage === 'drawing' && (
        <span className="intro-skip absolute bottom-10 text-[11px] font-medium uppercase tracking-[0.25em] text-white/45">
          tap to skip
        </span>
      )}
    </div>
  )
}
