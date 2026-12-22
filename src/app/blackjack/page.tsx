'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { ArrowLeft, Coins } from 'lucide-react'
import { FlatTable } from '@/components/blackjack/flat-table'
import { CoinCounter } from '@/components/games/coin-counter'
import { SceneBoundary } from '@/components/games/scene-boundary'
import { PreloadScene } from '@/components/three/preload'
import { useReducedMotionSetting, useSceneMode } from '@/components/games/use-scene-mode'
import { buildDeck, cardName, handTotal, isBlackjack, settle, type Card, type Outcome } from '@/lib/blackjack/game'
import { playSound } from '@/lib/sound'

// three is a big bundle and touches the browser on import, so the table loads
// after the page, and the controls work while it does.
const TableScene = dynamic(() => import('@/components/blackjack/table-scene'), { ssr: false })

type Phase = 'opening' | 'betting' | 'playing' | 'dealer' | 'result'

const BUY_IN = 50
const MAX_BET = 25
const CHIPS = [
  { value: 1, className: 'bg-[#e9e6df] text-[#33415f] border-[#33415f]' },
  { value: 5, className: 'bg-[#c22733] text-white border-white' },
  { value: 10, className: 'bg-[#2b5fb0] text-white border-white' },
  { value: 25, className: 'bg-[#1f8a55] text-white border-white' },
]

function resultMessage(outcome: Outcome, payout: number) {
  switch (outcome) {
    case 'blackjack':
      return `Blackjack! +${payout}`
    case 'dealer-bust':
      return `Dealer busts! +${payout}`
    case 'win':
      return `You win! +${payout}`
    case 'push':
      return payout > 0 ? 'Push. Bet returned' : 'Push'
    case 'bust':
      return 'Bust! You lose'
    case 'lose':
      return 'Dealer wins'
  }
}

const BUTTON =
  'min-h-12 flex-1 rounded-full px-6 text-sm font-semibold tracking-wide transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none'
const PRIMARY = `${BUTTON} bg-white text-black hover:bg-white/85`
const SECONDARY = `${BUTTON} border border-white/20 bg-black/60 text-white backdrop-blur hover:bg-white/15`

/**
 * The empty table, until the 3D one is drawn over it. It is sized the way the
 * 3D camera frames the table (Rig in table-scene.tsx): by width on phones, by
 * height elsewhere. The camera sits 22px low at every size and the picture's
 * share of that grows with it, hence the odd offsets. Take new pictures if the
 * table changes.
 */
function TablePicture({ hidden }: { hidden: boolean }) {
  return (
    <picture>
      <source media="(max-aspect-ratio: 4/5)" srcSet="/games/blackjack-tall.webp" width={780} height={1688} />
      <img
        src="/games/blackjack-wide.webp"
        alt=""
        width={1920}
        height={1200}
        fetchPriority="high"
        className={`absolute left-1/2 top-[calc(47.7%+27px)] h-[calc((100%-205px)*1.205)] w-auto max-w-none -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300 [@media(max-aspect-ratio:4/5)]:top-[calc(50%+22px-5.8vw)] [@media(max-aspect-ratio:4/5)]:h-auto [@media(max-aspect-ratio:4/5)]:w-full [@media(max-height:500px)]:hidden ${
          hidden ? 'opacity-0 delay-300' : ''
        }`}
      />
    </picture>
  )
}

export default function BlackjackPage() {
  const mode = useSceneMode()
  const reduced = useReducedMotionSetting()

  const [coins, setCoins] = useState(BUY_IN)
  const [bet, setBet] = useState(5)
  const [player, setPlayer] = useState<Card[]>([])
  const [dealer, setDealer] = useState<Card[]>([])
  const [phase, setPhase] = useState<Phase>('opening')
  const [message, setMessage] = useState('Shuffling up')
  const [round, setRound] = useState(0)
  /** Coins sitting in the bet circle while a round is live or just settled. */
  const [pile, setPile] = useState(0)
  const [win, setWin] = useState(0)
  const [tableReady, setTableReady] = useState(false)
  const deck = useRef<Card[]>([])
  // The opening hand never collected a stake, so it settles for profit only.
  const staked = useRef(false)
  const timers = useRef(new Set<number>())

  const later = useCallback((run: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id)
      run()
    }, ms)
    timers.current.add(id)
  }, [])
  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach((id) => window.clearTimeout(id))
      pending.clear()
    }
  }, [])

  const finish = (playerHand: Card[], dealerHand: Card[], stake: number) => {
    const { outcome, payout } = settle(playerHand, dealerHand, stake, staked.current)
    setPhase('result')
    setMessage(resultMessage(outcome, payout))
    setCoins((c) => c + payout)
    setPile(payout)
    if (outcome === 'win' || outcome === 'dealer-bust' || outcome === 'blackjack') {
      setWin((w) => w + 1)
      playSound('win')
      playSound('chip')
    } else if (outcome !== 'push') playSound('lose')
  }

  const dealerTurn = (playerHand: Card[], dealerHand: Card[], stake: number) => {
    setPhase('dealer')
    setMessage('Dealer plays')
    let hand: Card[] = dealerHand.map((c) => ({ ...c, hidden: false }))
    setDealer(hand)
    playSound('card')
    const step = () => {
      // A natural ends the round: the dealer only turns the card over.
      if (handTotal(hand) < 17 && !isBlackjack(playerHand)) {
        hand = [...hand, deck.current.shift()!]
        setDealer(hand)
        playSound('card')
        later(step, 750)
      } else finish(playerHand, hand, stake)
    }
    later(step, 750)
  }

  const deal = (stake: number, free: boolean) => {
    deck.current = buildDeck()
    const [p1, d1, p2, d2] = deck.current.splice(0, 4)
    const playerHand = [p1, p2]
    const dealerHand = [d1, { ...d2, hidden: true }]
    staked.current = !free
    if (!free) setCoins((c) => c - stake)
    setPile(free ? 0 : stake)
    setPlayer(playerHand)
    setDealer(dealerHand)
    setRound((r) => r + 1)
    setPhase('playing')
    setMessage(free ? 'First hand is free. Hit or stand?' : 'Hit or stand?')
    for (let i = 0; i < 4; i++) later(() => playSound('card'), i * 160 + 200)
    if (isBlackjack(playerHand)) {
      setPhase('dealer')
      setMessage('Blackjack!')
      later(() => dealerTurn(playerHand, dealerHand, stake), 1200)
    }
  }

  const onTableReady = useCallback(() => setTableReady(true), [])

  // The free opening hand, dealt once there is a table to deal it on.
  const canDeal = tableReady || mode === 'flat'
  useEffect(() => {
    if (round > 0) return
    // Without a table by then, something is wrong with it: play on regardless.
    const id = window.setTimeout(() => deal(5, true), canDeal ? 450 : 4000)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canDeal])

  const hit = () => {
    if (phase !== 'playing') return
    const hand = [...player, deck.current.shift()!]
    setPlayer(hand)
    playSound('card')
    const total = handTotal(hand)
    if (total > 21) {
      setPhase('dealer')
      later(() => finish(hand, dealer, bet), 550)
    } else if (total === 21) {
      setPhase('dealer')
      later(() => dealerTurn(hand, dealer, bet), 550)
    }
  }

  const maxBet = Math.min(MAX_BET, coins)
  const nextRound = () => {
    setPhase('betting')
    setPile(0)
    setBet((b) => Math.max(1, Math.min(b, maxBet)))
    setMessage(coins > 0 ? 'Place your bet' : 'Out of coins')
    playSound('chip')
  }
  const changeBet = (value: number) => {
    setBet(Math.max(1, Math.min(value, maxBet)))
    playSound('chip')
  }

  const betting = phase === 'betting'
  const swept = betting
  // While betting, the chips slide across live as the bet changes.
  const circle = betting ? Math.min(bet, coins) : pile
  const bank = betting ? coins - circle : phase === 'result' ? coins - pile : coins

  const flat = <FlatTable player={player} dealer={dealer} swept={swept} />

  return (
    <main className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden bg-black">
      <PreloadScene name="blackjack" />
      <div className="absolute inset-0">
        {mode !== 'flat' && <TablePicture hidden={tableReady} />}
        {mode === '3d' ? (
          <SceneBoundary fallback={flat}>
            <div className={`absolute inset-0 transition-opacity duration-300 ${tableReady ? 'opacity-100' : 'opacity-0'}`}>
              <TableScene onReady={onTableReady} player={player} dealer={dealer} swept={swept} round={round} bank={bank} pile={circle} win={win} reduced={reduced} />
            </div>
          </SceneBoundary>
        ) : (
          mode === 'flat' && flat
        )}
      </div>

      <header className="pointer-events-none relative z-10 bg-gradient-to-b from-black via-black/70 to-transparent px-5 pb-10 pt-5 sm:px-6 sm:pt-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="pointer-events-auto flex items-center gap-2 rounded text-white/70 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <ArrowLeft size={20} aria-hidden="true" />
            <span className="text-sm tracking-wide">Home</span>
          </Link>
          <p className="flex items-center gap-1.5 text-sm font-medium text-yellow-300">
            <Coins className="size-4" aria-hidden="true" />
            <CoinCounter value={coins} />
            <span className="sr-only">coins</span>
          </p>
        </div>
        <h1 className="mt-3 text-center text-3xl font-bold tracking-tight text-white sm:mt-0 sm:text-4xl [@media(max-height:500px)]:sr-only">Blackjack</h1>
        <p className="mt-1 text-center text-sm text-white/70 [@media(max-height:500px)]:-mt-5" role="status">
          {message}
        </p>
      </header>

      {/* What the canvas shows, for screen readers. */}
      <p className="sr-only" aria-live="polite">
        {!swept && player.length > 0 &&
          `You have ${player.map(cardName).join(', ')}, total ${handTotal(player)}. Dealer shows ${dealer.map(cardName).join(', ')}, total ${handTotal(dealer)}.`}
      </p>

      <div className="relative z-10 bg-gradient-to-t from-black via-black/80 to-transparent px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-12">
        <div className="mx-auto flex max-w-sm flex-col gap-4">
          {betting && coins > 0 && (
            <div className="flex items-center justify-center gap-3" role="group" aria-label={`Bet, now ${circle} coins`}>
              {CHIPS.map(({ value, className }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => changeBet(bet + value)}
                  disabled={bet >= maxBet}
                  aria-label={`Add ${value} to the bet`}
                  className={`grid size-12 place-items-center rounded-full border-[3px] border-dashed text-sm font-bold shadow-lg transition hover:-translate-y-1 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-35 motion-reduce:transition-none ${className}`}
                >
                  {value}
                </button>
              ))}
              <button
                type="button"
                onClick={() => changeBet(1)}
                disabled={bet <= 1}
                className="min-h-11 rounded-full px-2 text-xs text-white/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-35"
              >
                Clear
              </button>
            </div>
          )}

          {/* Inset on phones to clear the sound button in the corner. */}
          <div className="flex gap-3 px-11 sm:px-0">
            {betting &&
              (coins > 0 ? (
                <button type="button" onClick={() => deal(circle, false)} className={PRIMARY}>
                  Deal for {circle}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setCoins(BUY_IN)
                    setBet(5)
                    setMessage('Place your bet')
                    playSound('chip')
                  }}
                  className={PRIMARY}
                >
                  Get {BUY_IN} more coins
                </button>
              ))}
            {(phase === 'playing' || phase === 'dealer' || phase === 'opening') && (
              <>
                <button type="button" onClick={hit} disabled={phase !== 'playing'} className={PRIMARY}>
                  Hit
                </button>
                <button type="button" onClick={() => phase === 'playing' && dealerTurn(player, dealer, bet)} disabled={phase !== 'playing'} className={SECONDARY}>
                  Stand
                </button>
              </>
            )}
            {phase === 'result' && (
              <button type="button" onClick={nextRound} className={PRIMARY}>
                Next hand
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
