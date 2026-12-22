/** Blackjack rules as pure functions, so the table only has to draw them. */

export type Suit = '♠' | '♥' | '♦' | '♣'
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K'

export interface Card {
  /** Unique within a deck, so a card keeps its identity as hands change. */
  id: string
  suit: Suit
  rank: Rank
  hidden?: boolean
}

export const SUITS: Suit[] = ['♠', '♥', '♦', '♣']
export const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

const SUIT_NAMES: Record<Suit, string> = { '♠': 'spades', '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs' }
const RANK_NAMES: Partial<Record<Rank, string>> = { A: 'ace', J: 'jack', Q: 'queen', K: 'king' }

export function buildDeck(random: () => number = Math.random): Card[] {
  const deck = SUITS.flatMap((suit) => RANKS.map((rank): Card => ({ id: rank + suit, suit, rank })))
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

export function isRed(suit: Suit) {
  return suit === '♥' || suit === '♦'
}

function cardValue(card: Card): number {
  if (card.rank === 'A') return 11
  if (card.rank === 'J' || card.rank === 'Q' || card.rank === 'K') return 10
  return Number(card.rank)
}

/** Best total for the face-up cards, counting aces as 1 where 11 would bust. */
export function handTotal(hand: Card[]): number {
  let total = 0
  let aces = 0
  for (const card of hand) {
    if (card.hidden) continue
    total += cardValue(card)
    if (card.rank === 'A') aces++
  }
  while (total > 21 && aces > 0) {
    total -= 10
    aces--
  }
  return total
}

export function isBlackjack(hand: Card[]) {
  return hand.length === 2 && handTotal(hand) === 21
}

export function cardName(card: Card) {
  return card.hidden ? 'a face-down card' : `${RANK_NAMES[card.rank] ?? card.rank} of ${SUIT_NAMES[card.suit]}`
}

export type Outcome = 'blackjack' | 'win' | 'dealer-bust' | 'push' | 'bust' | 'lose'

export interface Settlement {
  outcome: Outcome
  /** Coins handed back to the player, stake included. */
  payout: number
}

/**
 * Settles a finished round. `staked` is false for the free opening hand: it
 * never took a bet, so it pays the profit only and no coins come from nothing.
 */
export function settle(player: Card[], dealer: Card[], bet: number, staked: boolean): Settlement {
  const p = handTotal(player)
  const d = handTotal(dealer)
  const stake = staked ? bet : 0

  if (p > 21) return { outcome: 'bust', payout: 0 }
  if (isBlackjack(player) && !isBlackjack(dealer)) return { outcome: 'blackjack', payout: Math.floor(bet * 1.5) + stake }
  if (isBlackjack(dealer) && !isBlackjack(player)) return { outcome: 'lose', payout: 0 }
  if (d > 21) return { outcome: 'dealer-bust', payout: bet + stake }
  if (p > d) return { outcome: 'win', payout: bet + stake }
  if (p === d) return { outcome: 'push', payout: stake }
  return { outcome: 'lose', payout: 0 }
}

export const CHIP_VALUES = [100, 25, 5, 1] as const
export type ChipValue = (typeof CHIP_VALUES)[number]

/** Chips for an amount, largest first. */
export function toChips(amount: number): ChipValue[] {
  const chips: ChipValue[] = []
  let rest = Math.max(0, Math.floor(amount))
  for (const value of CHIP_VALUES) {
    while (rest >= value) {
      chips.push(value)
      rest -= value
    }
  }
  return chips
}
