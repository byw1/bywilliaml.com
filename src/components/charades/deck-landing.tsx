'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Check, Copy, Smartphone } from 'lucide-react'
import { buildDeck, decodePayload, LINK_PREFIX, type Deck } from '@/lib/charades/deck'
import { AppStoreButton } from './app-store-button'
import { DexSticker } from './dex-sticker'
import { textOn } from './data'

type State =
  | { status: 'reading' }
  | { status: 'none' }
  | { status: 'bad'; message: string }
  | { status: 'ok'; deck: Deck; payload: string }

/** The deck in this page's address: `?d=` from the app, `#d=` from the deck maker. */
function payloadFromAddress(): string | null {
  const match = /[?&#]d=([A-Za-z0-9\-_+/=%.]+)/.exec(window.location.search + window.location.hash)
  if (!match) return null
  try {
    return decodeURIComponent(match[1])
  } catch {
    return match[1]
  }
}

async function readDeck(payload: string | null): Promise<State> {
  if (!payload) return { status: 'none' }
  try {
    const result = buildDeck(await decodePayload(payload))
    return result.ok
      ? { status: 'ok', deck: result.deck, payload }
      : { status: 'bad', message: result.errors[0]?.message ?? 'This deck could not be read.' }
  } catch (error) {
    return { status: 'bad', message: error instanceof Error ? error.message : 'This deck could not be read.' }
  }
}

/**
 * Shows a shared deck and gets it onto the phone. With Charades installed,
 * iOS usually opens the app before this page loads; when it does not (an
 * in-app browser, a link opened from this site), "Open in Charades" does it.
 * Without the app, the download button, then the same link again.
 */
export function DeckLanding() {
  const [state, setState] = useState<State>({ status: 'reading' })
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let live = true
    void readDeck(payloadFromAddress()).then((next) => {
      if (live) setState(next)
    })
    return () => {
      live = false
    }
  }, [])

  const copy = async () => {
    await navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (state.status === 'reading') {
    return <div className="mx-auto min-h-[60vh] max-w-xl" aria-busy />
  }

  if (state.status !== 'ok') {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center text-center">
        <DexSticker size={96} mood="wow" glyph="?" />
        <h1 className="cr-display mt-6 text-[clamp(2.2rem,7vw,3.6rem)] leading-[0.95] tracking-[-0.035em]">
          {state.status === 'none' ? 'No deck in this link.' : 'This deck link is broken.'}
        </h1>
        <p className="mt-4 text-white/60">
          {state.status === 'bad' ? `${state.message} ` : ''}
          Ask whoever sent it to share it again, or pick a deck from the gallery.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/charades/gallery" className="cr-btn cr-btn-primary">
            Browse the deck gallery
          </Link>
          <Link href="/charades" className="cr-btn cr-btn-glass">
            About Charades
          </Link>
        </div>
      </section>
    )
  }

  const { deck, payload } = state
  const fg = textOn(deck.accentColor)

  return (
    <section className="mx-auto grid max-w-5xl gap-8 md:grid-cols-[1.1fr_1fr] md:items-start">
      <div
        className="flex flex-col rounded-[28px] p-6 sm:p-8"
        style={{ background: deck.accentColor, color: fg, boxShadow: '0 0 0 4px #0A0A0D, 0 0 0 9px #fff' }}
      >
        <span className="text-6xl">{deck.emoji ?? '🃏'}</span>
        <h1 className="cr-display mt-4 text-[clamp(2.4rem,7vw,3.6rem)] leading-none tracking-[-0.03em]">{deck.name}</h1>
        {deck.description ? <p className="mt-2 opacity-80">{deck.description}</p> : null}
        <p className="mt-3 text-xs font-extrabold uppercase tracking-[0.16em] opacity-70">
          {deck.cards.length} cards{deck.author ? ` · by ${deck.author}` : ''}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {deck.cards.slice(0, 10).map((c) => (
            <span key={c.id} className="cr-display rounded-xl bg-white px-3 py-1.5 text-sm text-[#0A0A0D]">
              {c.text}
            </span>
          ))}
          {deck.cards.length > 10 ? (
            <span className="rounded-xl bg-black/20 px-3 py-1.5 text-sm font-bold">+{deck.cards.length - 10} more</span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col rounded-[28px] border border-[var(--cr-line)] bg-[var(--cr-surface)] p-6 sm:p-8">
        <p className="cr-kicker">Someone sent you a deck</p>
        <h2 className="cr-display mt-2 text-3xl leading-none tracking-[-0.03em]">Play it in Charades</h2>

        <ol className="mt-6 space-y-5">
          <li className="flex gap-3">
            <span className="cr-display flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#0A0A0D]">1</span>
            <div className="min-w-0">
              <p className="font-bold">Get the free app</p>
              <p className="mt-1 text-sm text-white/55">iPhone. No ads, no accounts, works offline.</p>
              <div className="mt-3">
                <AppStoreButton />
              </div>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="cr-display flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#0A0A0D]">2</span>
            <div className="min-w-0">
              <p className="font-bold">Come back and open the deck</p>
              <p className="mt-1 text-sm text-white/55">
                Charades shows it first, and adds it when you say so.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={LINK_PREFIX + payload} className="cr-btn cr-btn-glass">
                  <Smartphone size={18} aria-hidden />
                  Open in Charades
                </a>
                <button type="button" onClick={() => void copy()} className="cr-btn cr-btn-glass">
                  {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
                  {copied ? 'Copied' : 'Copy link'}
                </button>
              </div>
            </div>
          </li>
        </ol>

        <p className="mt-6 text-xs text-white/40">
          On a computer? Open this link on your iPhone, or make your own deck with the{' '}
          <Link href="/charades/decks" className="underline underline-offset-4 hover:text-white">
            AI deck maker
          </Link>
          . The deck is read in your browser and never uploaded.
        </p>
      </div>
    </section>
  )
}
