/** Slot machine rules as pure functions: the strip, the stops and the pays. */

export const SYMBOLS = ['cherry', 'lemon', 'orange', 'grapes', 'diamond', 'seven', 'clover', 'star'] as const
export type SlotSymbol = (typeof SYMBOLS)[number]

/** Every symbol appears twice per reel, so each is equally likely to land. */
export const STRIPS: SlotSymbol[][] = [
  ['seven', 'cherry', 'grapes', 'star', 'lemon', 'diamond', 'orange', 'clover', 'cherry', 'seven', 'lemon', 'grapes', 'clover', 'orange', 'star', 'diamond'],
  ['star', 'orange', 'clover', 'cherry', 'diamond', 'lemon', 'seven', 'grapes', 'orange', 'star', 'cherry', 'clover', 'lemon', 'diamond', 'grapes', 'seven'],
  ['lemon', 'seven', 'star', 'orange', 'cherry', 'clover', 'grapes', 'diamond', 'lemon', 'star', 'seven', 'orange', 'grapes', 'cherry', 'diamond', 'clover'],
]
export const STOPS = 16

export interface Payout {
  match: number
  label: string
  jackpot?: boolean
}

const THREE_OF_A_KIND: Record<SlotSymbol, Payout> = {
  diamond: { match: 100, label: 'JACKPOT!', jackpot: true },
  seven: { match: 77, label: 'LUCKY 7s!' },
  clover: { match: 50, label: 'LUCKY!' },
  star: { match: 30, label: 'STARS!' },
  cherry: { match: 20, label: 'CHERRIES!' },
  grapes: { match: 15, label: 'GRAPES!' },
  orange: { match: 10, label: 'ORANGES!' },
  lemon: { match: 10, label: 'LEMONS!' },
}

export function spinStops(random: () => number = Math.random): number[] {
  return STRIPS.map(() => Math.floor(random() * STOPS))
}

export function symbolsAt(stops: number[]): SlotSymbol[] {
  return stops.map((stop, reel) => STRIPS[reel][stop])
}

/** The payout for a line, as a multiple of the bet, or null for no match. */
export function checkWin([a, b, c]: SlotSymbol[]): Payout | null {
  if (a === b && b === c) return THREE_OF_A_KIND[a]
  if (a === b || b === c || a === c) return { match: 3, label: 'small win' }
  return null
}
