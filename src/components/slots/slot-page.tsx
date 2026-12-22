'use client'

import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { ArrowLeft, Coins, Minus, Plus } from 'lucide-react'
import { CoinCounter } from '@/components/games/coin-counter'
import { SceneBoundary } from '@/components/games/scene-boundary'
import { useReducedMotionSetting, useSceneMode } from '@/components/games/use-scene-mode'
import { FlatMachine } from '@/components/slots/flat-machine'
import { checkWin, spinStops, symbolsAt } from '@/lib/slots/game'
import { playSound } from '@/lib/sound'

function Loading404() {
  return (
    <p aria-hidden className="absolute inset-x-0 top-0 bottom-52 grid place-items-center text-8xl font-bold text-white/15">
      404
    </p>
  )
}

// three is a big bundle and touches the browser on import, so the machine
// loads after the page, and the controls work while it does.
const MachineScene = dynamic(() => import('@/components/slots/machine-scene'), { ssr: false, loading: Loading404 })

const START_COINS = 20
const MAX_BET = 5
/** Just after the last reel locks. */
const SPIN_MS = 2250
/** Height of the controls, so the machine can sit above them. */
const CONTROLS = 208

const ROUND_BUTTON =
  'grid size-11 place-items-center rounded-full border border-white/15 bg-black/60 text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-not-allowed disabled:opacity-30'

export default function SlotPage() {
  const mode = useSceneMode()
  const reduced = useReducedMotionSetting()
  const [coins, setCoins] = useState(START_COINS)
  const [bet, setBet] = useState(1)
  const [spinning, setSpinning] = useState(false)
  const [message, setMessage] = useState('Page not found. Try your luck?')
  const [stops, setStops] = useState([0, 0, 0])
  const [spinId, setSpinId] = useState(0)
  const [win, setWin] = useState(0)
  const [winnings, setWinnings] = useState(0)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const maxBet = Math.max(1, Math.min(MAX_BET, coins))
  // Derived, not synced: if coins drop below the chosen bet, play at what's
  // affordable without a state round-trip in an effect.
  const currentBet = Math.min(bet, maxBet)
  const broke = coins < 1

  const spin = () => {
    if (spinning || broke) return
    const next = spinStops()
    setCoins((c) => c - currentBet)
    setMessage('Spinning')
    setSpinning(true)
    setStops(next)
    setSpinId((id) => id + 1)
    playSound('whoosh')

    timer.current = window.setTimeout(
      () => {
        const result = checkWin(symbolsAt(next))
        if (result) {
          const paid = result.match * currentBet
          setCoins((c) => c + paid)
          setWinnings(paid)
          setWin((w) => w + 1)
          setMessage(`${result.label} +${paid} coins`)
          playSound('win')
        } else {
          setMessage(coins - currentBet < 1 ? 'Out of coins' : 'No match. Spin again')
        }
        setSpinning(false)
      },
      reduced ? 350 : SPIN_MS,
    )
  }

  const flat = <FlatMachine symbols={symbolsAt(stops)} spinning={spinning} />

  return (
    <main className="relative min-h-[100dvh] overflow-hidden bg-black">
      <h1 className="sr-only">404: page not found</h1>

      {mode === 'pending' && <Loading404 />}
      {mode === 'flat' && flat}
      {mode === '3d' && (
        <SceneBoundary fallback={flat}>
          <MachineScene
            stops={stops}
            spinId={spinId}
            win={win}
            winnings={winnings}
            disabled={spinning || broke}
            reduced={reduced}
            controls={CONTROLS}
            onPull={spin}
          />
        </SceneBoundary>
      )}

      <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-5 sm:p-6">
        <Link
          href="/"
          className="flex items-center gap-2 rounded text-white/70 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <ArrowLeft size={20} aria-hidden="true" />
          <span className="text-sm tracking-wide">Home</span>
        </Link>
        <p className="flex items-center gap-1.5 text-sm font-medium text-yellow-300">
          <Coins className="size-4" aria-hidden="true" />
          <CoinCounter value={coins} />
          <span className="sr-only">coins</span>
        </p>
      </header>

      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-4 bg-gradient-to-t from-black via-black/80 to-transparent px-16 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-10 [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:justify-center [@media(max-height:500px)]:pt-2">
        <p role="status" className="text-center text-sm text-white/80">
          {message}
        </p>
        {broke && !spinning ? (
          <button
            type="button"
            onClick={() => {
              setCoins(START_COINS)
              setMessage('On the house. Good luck')
              playSound('chip')
            }}
            className="min-h-12 rounded-full bg-white px-8 text-sm font-semibold text-black transition hover:bg-white/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            Get {START_COINS} more coins
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Bet less" onClick={() => setBet(currentBet - 1)} disabled={spinning || currentBet <= 1} className={ROUND_BUTTON}>
              <Minus size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={spin}
              disabled={spinning}
              className="min-h-12 min-w-36 rounded-full bg-[#d3131f] px-8 text-sm font-bold tracking-wide text-white shadow-[0_6px_24px_rgba(211,19,31,0.45),inset_0_2px_3px_rgba(255,255,255,0.35)] transition hover:bg-[#e52632] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:cursor-not-allowed disabled:opacity-60"
            >
              Spin for {currentBet}
            </button>
            <button type="button" aria-label="Bet more" onClick={() => setBet(currentBet + 1)} disabled={spinning || currentBet >= maxBet} className={ROUND_BUTTON}>
              <Plus size={18} aria-hidden="true" />
            </button>
          </div>
        )}
        <p className="text-center text-xs text-white/60 [@media(max-height:500px)]:hidden">Pull the lever or press spin</p>
      </div>
    </main>
  )
}
