'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { playSound } from '@/lib/sound'

interface Book {
  title: string
  author: string
  /** Name on the spine. */
  short: string
  cloth: string
  foil: string
  /** Height and spine thickness, in shelf units. */
  height: number
  thickness: number
  serif?: boolean
  /** Foil artwork, drawn in a 232×200 box on the cover. */
  art: ReactNode
}

const BOOKS: Book[] = [
  {
    title: 'Principles',
    author: 'Ray Dalio',
    short: 'Dalio',
    cloth: '#14243f',
    foil: '#93c5fd',
    height: 338,
    thickness: 78,
    // One loop that keeps coming back around, a little higher each time.
    art: <path d="M20 170 C70 170 96 150 96 118 A28 28 0 1 0 68 146 C120 146 148 122 148 88 A26 26 0 1 0 122 114 C176 114 196 84 212 34" />,
  },
  {
    title: 'Steve Jobs',
    author: 'Walter Isaacson',
    short: 'Isaacson',
    cloth: '#24201f',
    foil: '#e8e4dc',
    height: 326,
    thickness: 72,
    // Round glasses.
    art: <path d="M34 100 A36 36 0 1 0 106 100 A36 36 0 1 0 34 100 M126 100 A36 36 0 1 0 198 100 A36 36 0 1 0 126 100 M106 94 Q116 84 126 94 M34 92 L14 84 M198 92 L218 84" />,
  },
  {
    title: 'Elon Musk',
    author: 'Walter Isaacson',
    short: 'Isaacson',
    cloth: '#251b4d',
    foil: '#c4b5fd',
    height: 332,
    thickness: 74,
    // A transfer orbit between two circles.
    art: <path d="M88 100 A28 28 0 1 0 144 100 A28 28 0 1 0 88 100 M26 100 A90 90 0 1 0 206 100 A90 90 0 1 0 26 100 M88 100 C88 52 206 34 206 100 M200 90 L206 101 L213 91" />,
  },
  {
    title: 'Good to Great',
    author: 'Jim Collins',
    short: 'Collins',
    cloth: '#123527',
    foil: '#6ee7b7',
    height: 308,
    thickness: 56,
    // Flat for a long time, then the climb.
    art: <path d="M16 168 H46 V158 H76 V150 H106 V132 H136 V104 H166 V66 H196 V22 H216 M16 182 H216" />,
  },
  {
    title: 'The Republic',
    author: 'Plato',
    short: 'Plato',
    cloth: '#4a3310',
    foil: '#fcd34d',
    height: 298,
    thickness: 58,
    serif: true,
    // A temple front.
    art: <path d="M26 72 L116 24 L206 72 Z M36 84 H196 M50 84 V164 M64 84 V164 M94 84 V164 M108 84 V164 M124 84 V164 M138 84 V164 M168 84 V164 M182 84 V164 M36 164 H196 M26 178 H206" />,
  },
  {
    title: 'Your Next Five Moves',
    author: 'Patrick Bet-David',
    short: 'Bet-David',
    cloth: '#4c1d12',
    foil: '#fdba74',
    height: 316,
    thickness: 60,
    // Five knight's moves across a board.
    art: <path d="M36 180 V20 M76 180 V20 M116 180 V20 M156 180 V20 M196 180 V20 M36 180 H196 M36 140 H196 M36 100 H196 M36 60 H196 M36 20 H196 M56 160 L96 140 L116 100 L156 80 L136 40 L176 40" />,
  },
]

const GAP = 3
/** Room a book takes once it's out and showing its cover. */
const OUT_WIDTH = 296
/** Phones split the books over two shelves of this many. */
const PER_SHELF = 3

/** Center x of each book in a row, in shelf units from the middle, making room for the one that's out. */
function rowPositions(row: Book[], out: number) {
  const widths = row.map((b, i) => (i === out ? OUT_WIDTH : b.thickness + GAP))
  let x = -widths.reduce((a, b) => a + b, 0) / 2
  return widths.map((w) => {
    const center = x + w / 2
    x += w
    return center
  })
}

const units = (n: number) => `calc(var(--u) * ${n})`

export function Bookshelf() {
  const rootRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const [out, setOut] = useState<number | null>(null)
  const touched = useRef(false)

  // The first book comes out by itself once the shelf is on screen, which
  // shows what the shelf does without a line of instructions.
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        timer = setTimeout(() => {
          if (!touched.current) setOut(0)
        }, 500)
      },
      { threshold: 0.4 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      clearTimeout(timer)
    }
  }, [])

  const toggle = (i: number) => {
    touched.current = true
    playSound('page')
    setOut((cur) => (cur === i ? null : i))
  }

  const onMove = (e: React.PointerEvent) => {
    const scene = sceneRef.current
    if (!scene || e.pointerType === 'touch') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = e.currentTarget.getBoundingClientRect()
    scene.style.setProperty('--tilt-y', `${((e.clientX - r.left) / r.width - 0.5) * 9}deg`)
    scene.style.setProperty('--tilt-x', `${((e.clientY - r.top) / r.height - 0.5) * -4}deg`)
  }
  const onLeave = () => {
    sceneRef.current?.style.setProperty('--tilt-y', '0deg')
    sceneRef.current?.style.setProperty('--tilt-x', '0deg')
  }

  const wide = rowPositions(BOOKS, out ?? -1)
  const narrow = [0, PER_SHELF].flatMap((start) =>
    rowPositions(BOOKS.slice(start, start + PER_SHELF), (out ?? -1) - start),
  )
  const current = out === null ? null : BOOKS[out]

  return (
    <div ref={rootRef} className="shelf w-full">
      <div className="shelf-stage" onPointerMove={onMove} onPointerLeave={onLeave}>
        <div className="shelf-wall" aria-hidden="true" />
        <div ref={sceneRef} className="shelf-scene">
          {[0, 1].map((row) => (
            <div
              key={row}
              aria-hidden="true"
              className="shelf-plank"
              data-second={row === 1 ? '' : undefined}
              style={{ '--row': row } as CSSProperties}
            >
              <div className="shelf-top" />
              <div className="shelf-lip" />
              <div className="shelf-glow" />
            </div>
          ))}

          {BOOKS.map((book, i) => {
            const isOut = out === i
            const font = book.serif ? 'Georgia, serif' : undefined
            return (
              <div
                key={book.title}
                className="book"
                data-out={isOut ? '' : undefined}
                onClick={() => toggle(i)}
                style={
                  {
                    '--xd': wide[i],
                    '--xm': narrow[i],
                    '--row': i < PER_SHELF ? 1 : 0,
                    '--bh': book.height,
                    '--bt': book.thickness,
                    '--cloth': book.cloth,
                    '--foil': book.foil,
                  } as CSSProperties
                }
              >
                <div className="book-shadow" aria-hidden="true" />
                <div className="book-face book-cloth book-back" aria-hidden="true" />
                <div className="book-face book-edge" aria-hidden="true" />
                <div className="book-face book-crown" aria-hidden="true" />

                {/* The click bubbles to the book, so the cover works too. */}
                <button
                  type="button"
                  aria-pressed={isOut}
                  aria-label={`${book.title} by ${book.author}`}
                  className="book-face book-cloth book-spine"
                >
                  <span
                    className="absolute inset-0 flex items-center justify-between [writing-mode:vertical-rl]"
                    style={{ paddingBlock: 0, paddingInline: units(26), fontFamily: font }}
                  >
                    <span className="book-foil whitespace-nowrap font-semibold tracking-wide" style={{ fontSize: units(book.title.length > 15 ? 17 : 24) }}>
                      {book.title}
                    </span>
                    <span className="book-foil whitespace-nowrap uppercase tracking-widest opacity-75" style={{ fontSize: units(11) }}>
                      {book.short}
                    </span>
                  </span>
                  {[12, 18].map((y) => (
                    <span key={y} className="absolute inset-x-0 h-px opacity-60" style={{ top: units(y), background: book.foil }} />
                  ))}
                  {[12, 18].map((y) => (
                    <span key={y} className="absolute inset-x-0 h-px opacity-60" style={{ bottom: units(y), background: book.foil }} />
                  ))}
                </button>

                <div className="book-hinge" aria-hidden="true">
                  <div
                    className="book-face book-title-page flex flex-col items-center justify-center text-center"
                    style={{ fontFamily: 'Georgia, serif', padding: units(24) }}
                  >
                    <span style={{ fontSize: units(22), lineHeight: 1.25 }}>{book.title}</span>
                    <span className="my-[8%] h-px w-1/4 bg-[#2b2118]/40" />
                    <span className="italic" style={{ fontSize: units(14) }}>{book.author}</span>
                  </div>
                  <div className="book-board">
                    <div className="book-face book-lining" />
                    <div
                      className="book-face book-cloth book-front flex flex-col justify-between"
                      style={{ paddingBlock: units(26), paddingInline: `${units(30)} ${units(20)}`, fontFamily: font }}
                    >
                      <span
                        className="book-foil font-bold leading-[1.08] tracking-tight"
                        style={{ fontSize: units(book.title.length > 15 ? 28 : 34) }}
                      >
                        {book.title}
                      </span>
                      <svg
                        viewBox="0 0 232 200"
                        className="w-full"
                        fill="none"
                        stroke={book.foil}
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {book.art}
                      </svg>
                      <span className="book-foil" style={{ fontSize: units(15) }}>
                        {book.author}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <p aria-live="polite" className="mt-6 min-h-12 text-center text-sm text-white/50">
        {current && (
          <span key={current.title} className="invite-rise inline-block">
            <span className="block text-base font-medium text-white">{current.title}</span>
            {current.author}
          </span>
        )}
      </p>
    </div>
  )
}
