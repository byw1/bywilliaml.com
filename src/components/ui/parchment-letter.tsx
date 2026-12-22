'use client'

import { Children, cloneElement, isValidElement, useCallback, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { LetterPlayer } from '@/components/about/letter-player'
import type { Recording } from '@/components/about/recordings'
import { SIGNATURE_PATHS } from '@/lib/signature'
import { playSound } from '@/lib/sound'

// Fibrous paper grain: fractal noise, desaturated and tinted warm.
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.35 0 0 0 0 0.24 0 0 0 0 0.1 0 0 0 0.55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`

function Roller({ edge, open }: { edge: 'top' | 'bottom'; open: boolean }) {
  // The outer box is the height of the sheet, so sliding it by half its own
  // height meets the other roller in the middle using only a transform.
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-20 transition-transform duration-[1400ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none"
      style={{ transform: open ? 'none' : `translateY(${edge === 'top' ? 50 : -50}%)` }}
    >
      <div className="absolute inset-x-[-14px] h-7" style={{ [edge]: '-14px' }}>
      {/* the rolled-up paper */}
      <div
        className="absolute inset-y-0 left-3 right-3 rounded-full"
        style={{
          background:
            'linear-gradient(180deg, #6e5130 0%, #c9a971 22%, #f3e3bd 45%, #d9bf8a 62%, #8f6d3f 85%, #4a3418 100%)',
          boxShadow: '0 10px 18px rgba(0,0,0,0.55), inset 0 -2px 3px rgba(0,0,0,0.25)',
        }}
      />
      {/* wooden end knobs */}
      {(['left-0', 'right-0'] as const).map((side) => (
        <div
          key={side}
          className={`absolute ${side} top-1/2 h-9 w-4 -translate-y-1/2 rounded-[6px]`}
          style={{
            background: 'linear-gradient(180deg, #3a2410 0%, #8a5a2b 30%, #c08a4e 48%, #7a4c22 70%, #2a1808 100%)',
            boxShadow: '0 6px 12px rgba(0,0,0,0.6)',
          }}
        />
      ))}
      </div>
    </div>
  )
}

/** Wraps every word in a span that can be inked on its own; links and paragraphs keep their markup. */
function toWords(node: ReactNode): ReactNode {
  return Children.map(node, (child) => {
    if (typeof child === 'string') {
      return child.split(/(\s+)/).map((part, i) =>
        part.trim() ? (
          <span key={i} className="ink-word">
            {part}
          </span>
        ) : (
          part
        ),
      )
    }
    if (isValidElement(child)) {
      const el = child as ReactElement<{ children?: ReactNode }>
      return cloneElement(el, undefined, toWords(el.props.children))
    }
    return child
  })
}

/** Wait for the paper to unroll before the pen touches it. */
const UNROLL_MS = 1200
/** Words per second when the pen is caught up; it writes faster when it's behind. */
const PEN_SPEED = 42
/** How far down the viewport the pen writes to. */
const READING_LINE = 0.86

/**
 * A handwritten letter on an aged paper scroll. It sits tilted back in 3-D,
 * leans toward the pointer, and unrolls from the middle the first time it
 * scrolls into view. A pen then inks the words down to the reading line and
 * carries on as you scroll, and signs once it reaches the end. Words that
 * aren't inked yet show as a faint impression, so the text is always there.
 * With a `recording`, a play button reads the letter aloud and the pen keeps
 * up with the voice.
 */
export function ParchmentLetter({ children, recording }: { children: ReactNode; recording?: Recording | null }) {
  const ref = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const sigRef = useRef<SVGGElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const penRef = useRef<HTMLDivElement>(null)
  const spoken = useRef(0)
  const wakePen = useRef<() => void>(() => {})
  const [open, setOpen] = useState(false)
  const [signed, setSigned] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const id = requestAnimationFrame(() => setOpen(true))
      return () => cancelAnimationFrame(id)
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setOpen(true)
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -15% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const onSpoken = useCallback((count: number) => {
    spoken.current = count
    wakePen.current()
  }, [])

  // Ink the words. The loop only runs while the pen is behind the reading line.
  useEffect(() => {
    const text = textRef.current
    const paper = tiltRef.current
    const pen = penRef.current
    if (!open || !text || !paper || !pen) return

    const words = Array.from(text.querySelectorAll<HTMLElement>('.ink-word'))
    const finish = () => {
      text.classList.add('ink-done')
      setSigned(true)
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const id = requestAnimationFrame(finish)
      return () => cancelAnimationFrame(id)
    }

    let spots: { x: number; y: number }[] = []
    let raf = 0
    let last = 0
    let written = 0
    let ready = false
    let doneTimer: ReturnType<typeof setTimeout> | undefined

    // offsetLeft/Top ignore the 3-D tilt, which is what the pen needs: it sits
    // inside the tilted sheet.
    const measure = () => {
      spots = words.map((w) => {
        let x = w.offsetWidth
        let y = w.offsetHeight * 0.72
        for (let n: HTMLElement | null = w; n && n !== paper; n = n.offsetParent as HTMLElement | null) {
          x += n.offsetLeft
          y += n.offsetTop
        }
        return { x, y }
      })
    }

    const goal = () => {
      const page = document.documentElement
      if (window.scrollY + window.innerHeight >= page.scrollHeight - 4) return words.length
      const r = paper.getBoundingClientRect()
      const line = ((window.innerHeight * READING_LINE - r.top) / r.height) * paper.offsetHeight
      let i = Math.floor(written)
      while (i < spots.length && spots[i].y < line) i++
      return Math.max(i, spoken.current)
    }

    const step = (now: number) => {
      raf = 0
      const gap = goal() - written
      if (gap < 0.01) {
        pen.style.opacity = '0'
        last = 0
        return
      }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
      last = now
      const from = Math.floor(written)
      written += Math.min(gap, Math.max(PEN_SPEED, gap * 1.1) * dt)
      const to = Math.floor(written + 0.001)
      for (let i = from; i < to; i++) words[i].classList.add('ink-on')
      if (to > from) {
        const s = spots[to - 1]
        pen.style.opacity = '1'
        pen.style.transform = `translate3d(${s.x}px, ${s.y}px, 14px)`
      }
      if (to >= words.length) {
        pen.style.opacity = '0'
        doneTimer = setTimeout(finish, 450)
        window.removeEventListener('scroll', wake)
        return
      }
      raf = requestAnimationFrame(step)
    }
    const wake = () => {
      if (ready && !raf) raf = requestAnimationFrame(step)
    }

    wakePen.current = wake

    const resize = new ResizeObserver(() => {
      measure()
      wake()
    })
    resize.observe(text)
    window.addEventListener('scroll', wake, { passive: true })
    const start = setTimeout(() => {
      ready = true
      wake()
    }, UNROLL_MS)

    return () => {
      clearTimeout(start)
      clearTimeout(doneTimer)
      cancelAnimationFrame(raf)
      resize.disconnect()
      window.removeEventListener('scroll', wake)
    }
  }, [open])

  // Sign it once the last word is down.
  useEffect(() => {
    const g = sigRef.current
    if (!signed || !g) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let at = 0
    if (!reduced) playSound('pen')
    for (const path of Array.from(g.querySelectorAll('path'))) {
      const len = path.getTotalLength()
      path.style.strokeDasharray = `${len}`
      path.style.strokeDashoffset = reduced ? '0' : `${len}`
      path.getBoundingClientRect()
      if (!reduced) {
        path.style.transition = `stroke-dashoffset ${Math.round(len * 0.9)}ms cubic-bezier(0.45,0.05,0.35,0.95) ${at}ms`
        path.style.strokeDashoffset = '0'
        at += len * 0.9 + 90
      }
    }
    g.style.visibility = 'visible'
  }, [signed])

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return
    const el = tiltRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    el.style.setProperty('--ry', `${px * 6}deg`)
    el.style.setProperty('--rx', `${8 - py * 5}deg`)
  }
  const onLeave = () => {
    tiltRef.current?.style.setProperty('--ry', '0deg')
    tiltRef.current?.style.setProperty('--rx', '8deg')
  }

  return (
    <div ref={ref} className="w-full py-6" style={{ perspective: '1400px' }} onPointerMove={onMove} onPointerLeave={onLeave}>
      <div
        ref={tiltRef}
        className="relative mx-auto w-full max-w-xl transition-transform lg:max-w-none duration-700 ease-out motion-reduce:transition-none"
        style={
          {
            '--rx': '8deg',
            '--ry': '0deg',
            transform: 'rotateX(var(--rx)) rotateY(var(--ry))',
            transformStyle: 'preserve-3d',
          } as React.CSSProperties
        }
      >
        <Roller edge="top" open={open} />
        <Roller edge="bottom" open={open} />

        <div
          className="letter-sheet relative overflow-hidden transition-[clip-path] duration-[1400ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none"
          style={{
            clipPath: open ? 'inset(0 0 0 0)' : 'inset(49% 0 49% 0)',
            background: [
              // paper curling into the rollers
              'linear-gradient(180deg, rgba(90,60,25,0.38) 0%, transparent 5%, transparent 95%, rgba(90,60,25,0.38) 100%)',
              // age spots and uneven tone
              'radial-gradient(ellipse at 18% 22%, rgba(160,110,50,0.22), transparent 38%)',
              'radial-gradient(ellipse at 82% 70%, rgba(150,100,40,0.2), transparent 40%)',
              'radial-gradient(ellipse at 60% 15%, rgba(255,250,230,0.5), transparent 45%)',
              GRAIN,
              'linear-gradient(180deg, #ecd9ad 0%, #f4e6c4 40%, #ead5a6 100%)',
            ].join(', '),
            boxShadow: 'inset 0 0 70px rgba(110,70,25,0.5), inset 0 0 14px rgba(80,50,15,0.45), 0 30px 60px rgba(0,0,0,0.6)',
          }}
        >
          <div
            className="font-hand relative px-7 pb-8 pt-12 text-[#2b1b0c] sm:px-12 sm:pb-10 sm:pt-14"
          >
            {recording && <LetterPlayer recording={recording} textRef={textRef} onSpoken={onSpoken} />}

            <div ref={textRef} className="ink-text">
              {toWords(children)}
            </div>

            <div className="mt-6 flex flex-col items-end">
              <span className="-rotate-2 text-2xl sm:text-3xl">— William</span>
              <svg viewBox="60 30 850 340" className="-mr-2 mt-1 w-48 -rotate-3 sm:w-60" aria-label="William Lee's signature">
                <g
                  ref={sigRef}
                  style={{ visibility: 'hidden' }}
                  fill="none"
                  stroke="#1c1208"
                  strokeWidth={5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.88}
                >
                  {SIGNATURE_PATHS.map((d, i) => (
                    <path key={i} d={d} />
                  ))}
                </g>
              </svg>
            </div>
          </div>
        </div>

        {/* The pen: its nib sits on this element's origin. */}
        <div
          ref={penRef}
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 z-10 opacity-0 transition-[transform,opacity] duration-150 ease-out"
        >
          <svg viewBox="0 0 120 120" className="absolute bottom-0 left-0 w-24 drop-shadow-[6px_10px_6px_rgba(60,35,10,0.45)] sm:w-28">
            <defs>
              <linearGradient id="pen-barrel" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#5b4a7a" />
                <stop offset="0.35" stopColor="#1c1528" />
                <stop offset="1" stopColor="#07050b" />
              </linearGradient>
              <linearGradient id="pen-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#fff0b8" />
                <stop offset="0.5" stopColor="#d2a144" />
                <stop offset="1" stopColor="#7c5315" />
              </linearGradient>
            </defs>
            <path d="M0 120 L10 96 L24 110 Z" fill="url(#pen-gold)" />
            <path d="M0 120 L15 105" stroke="#5a3b0c" strokeWidth="1.2" />
            <path d="M10 96 L18 88 L32 102 L24 110 Z" fill="url(#pen-barrel)" />
            <path d="M18 88 L21 85 L35 99 L32 102 Z" fill="url(#pen-gold)" />
            <path d="M21 85 L98 10 Q106 4 111 9 Q116 14 110 22 L35 99 Z" fill="url(#pen-barrel)" />
            <path d="M62 45 L65 42 L79 56 L76 59 Z" fill="url(#pen-gold)" />
          </svg>
        </div>
      </div>
    </div>
  )
}
