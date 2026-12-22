'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { GameScreen } from '@/components/videogames/game-screen'
import { CURRENT, RETIRED, type Game } from '@/components/videogames/games'
import { playSound } from '@/lib/sound'
import '@/components/videogames/videogames.css'

function Cartridge({ game }: { game: Game }) {
  return (
    <motion.div
      layoutId={`cart-${game.id}`}
      transition={{ type: 'spring', stiffness: 210, damping: 24 }}
      className="vg-cart"
      style={{ '--shell': game.shell } as React.CSSProperties}
    >
      <div className="vg-label">
        <Image src={game.icon} alt="" fill sizes="120px" loading="eager" className="object-cover" />
      </div>
    </motion.div>
  )
}

function Shelf({ games, playing, onPlay }: { games: Game[]; playing: Game; onPlay: (game: Game) => void }) {
  return (
    <div>
      <ul className="grid grid-cols-4 items-end gap-3 px-3 sm:gap-8 sm:px-8">
        {games.map((game) => {
          const inserted = game.id === playing.id
          return (
            <li key={game.id}>
              <button
                type="button"
                aria-pressed={inserted}
                aria-label={`${game.name}. ${game.category}. ${game.description}`}
                onClick={() => onPlay(game)}
                className="vg-slot block w-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-4 focus-visible:ring-offset-black"
              >
                <div className="vg-lift">
                  {inserted ? (
                    // The gap it left on the shelf.
                    <div className="aspect-[100/112] rounded-lg border border-dashed border-white/15" />
                  ) : (
                    <Cartridge game={game} />
                  )}
                </div>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="vg-plank" />
      <ul aria-hidden className="mt-3 grid grid-cols-4 gap-3 px-3 text-center text-[11px] leading-tight text-white/60 sm:gap-8 sm:px-8 sm:text-xs">
        {games.map((game) => (
          <li key={game.id} className={game.id === playing.id ? 'text-white' : ''}>
            {game.name}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function VideogamesPage() {
  const [playing, setPlaying] = useState(CURRENT[0])
  const tv = useRef<HTMLDivElement>(null)

  const play = (game: Game) => {
    if (game.id === playing.id) return
    setPlaying(game)
    playSound('whoosh')
    window.setTimeout(() => playSound('thud'), 380)
    // From the lower shelf the TV can be out of view, so bring it back.
    const top = tv.current?.getBoundingClientRect().top ?? 0
    if (top < 0) {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      tv.current?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })
    }
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center overflow-x-hidden bg-black font-light">
      <div className="absolute left-6 top-6 z-10">
        <Link href="/about" className="flex items-center gap-2 rounded text-white/70 transition-colors duration-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
          <ArrowLeft size={20} aria-hidden="true" />
          <span className="text-sm tracking-wide">About</span>
        </Link>
      </div>

      <main className="flex w-full max-w-3xl flex-col items-center px-4 pb-24 pt-20 sm:px-8">
        <h1 className="invite-rise mb-2 text-2xl font-bold tracking-tight text-white sm:text-4xl">Videogames</h1>
        <p className="invite-rise mb-8 text-sm text-white/60" style={{ animationDelay: '80ms' }}>
          what i play when i&apos;m not building. pick a cartridge
        </p>

        {/* TV */}
        <div ref={tv} className="invite-rise w-full max-w-xl scroll-mt-6" style={{ animationDelay: '160ms' }}>
          <div className="rounded-[28px] border border-white/10 bg-gradient-to-b from-[#2b2b30] to-[#141417] p-4 pb-3 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] sm:p-6 sm:pb-4">
            <div className="vg-screen transition-shadow duration-700" style={{ '--glow': playing.shell } as React.CSSProperties}>
              <GameScreen game={playing.id} />
            </div>
            <div className="mt-3 flex items-center justify-between px-1" aria-hidden>
              <span className="h-1.5 w-20 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.18)_0_2px,transparent_2px_6px)]" />
              <span className="size-2 rounded-full bg-red-500 shadow-[0_0_10px_#ef4444]" />
            </div>
          </div>

          {/* The game's details, read out when the cartridge changes. */}
          <div aria-live="polite" className="mx-auto flex min-h-[7.5rem] max-w-md flex-col items-center justify-center py-4 text-center">
            <p className="text-[11px] uppercase tracking-[0.25em] text-white/50">{playing.category}</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-white">{playing.name}</h2>
            <p className="mt-1 text-sm text-white/65">{playing.description}</p>
            {playing.modes && (
              <p className="mt-2 flex flex-wrap justify-center gap-1.5">
                {playing.modes.map((mode) => (
                  <span key={mode} className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] uppercase tracking-wider text-white/60">
                    {mode}
                  </span>
                ))}
              </p>
            )}
          </div>

          {/* Console, with the cartridge that's in it. */}
          <div className="relative mx-auto w-64 sm:w-72" aria-hidden>
            <div className="mx-auto h-16 w-24 sm:h-[4.5rem] sm:w-28">
              <Cartridge game={playing} />
            </div>
            <div className="relative z-10 h-20 rounded-2xl border border-white/10 bg-gradient-to-b from-[#3a3a41] to-[#1a1a1e] shadow-[0_24px_40px_-14px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.25)]">
              <div className="mx-auto h-2.5 w-32 rounded-b-md bg-black/80 sm:w-36" />
              <div className="mt-5 flex items-center justify-between px-6">
                <span className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                  <span className="h-2 w-10 rounded-full bg-black/50" />
                </span>
                <span className="flex gap-2">
                  <span className="size-4 rounded-full bg-black/60 ring-1 ring-white/10" />
                  <span className="size-4 rounded-full bg-black/60 ring-1 ring-white/10" />
                </span>
              </div>
            </div>
          </div>
        </div>

        <section aria-label="Playing now" className="mt-14 w-full">
          <Shelf games={CURRENT} playing={playing} onPlay={play} />
        </section>

        <h2 className="mb-1 mt-16 text-xl font-bold tracking-tight text-white">The Retired Shelf</h2>
        <p className="mb-8 text-center text-sm text-white/60">games i don&apos;t play anymore, still worth noting</p>
        <div className="w-full">
          <Shelf games={RETIRED} playing={playing} onPlay={play} />
        </div>
      </main>
    </div>
  )
}
