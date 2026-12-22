import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildDeck, handTotal, settle, toChips, type Card, type Rank } from '../game.ts'

const hand = (...ranks: Rank[]): Card[] => ranks.map((rank, i) => ({ id: `${rank}${i}`, suit: '♠', rank }))

test('a deck is 52 different cards', () => {
  assert.equal(new Set(buildDeck().map((c) => c.id)).size, 52)
})

test('aces drop to 1 when 11 would bust', () => {
  assert.equal(handTotal(hand('A', 'K')), 21)
  assert.equal(handTotal(hand('A', 'A')), 12)
  assert.equal(handTotal(hand('A', 'A', '9', 'K')), 21)
})

test('hidden cards do not count', () => {
  const [a, b] = hand('K', '9')
  assert.equal(handTotal([a, { ...b, hidden: true }]), 10)
})

test('payouts return the stake on a paid hand and only the profit on the free one', () => {
  const twenty = hand('K', 'Q')
  const nineteen = hand('K', '9')
  assert.deepEqual(settle(twenty, nineteen, 10, true), { outcome: 'win', payout: 20 })
  assert.deepEqual(settle(twenty, nineteen, 10, false), { outcome: 'win', payout: 10 })
  assert.deepEqual(settle(twenty, twenty, 10, true), { outcome: 'push', payout: 10 })
  assert.deepEqual(settle(twenty, twenty, 10, false), { outcome: 'push', payout: 0 })
  assert.deepEqual(settle(nineteen, twenty, 10, true), { outcome: 'lose', payout: 0 })
  assert.deepEqual(settle(hand('K', 'Q', '5'), hand('K', 'Q', '6'), 10, true), { outcome: 'bust', payout: 0 })
  assert.deepEqual(settle(nineteen, hand('K', '6', 'K'), 10, true), { outcome: 'dealer-bust', payout: 20 })
})

test('blackjack pays 3 to 2 and beats a three-card 21', () => {
  assert.deepEqual(settle(hand('A', 'K'), hand('7', '7', '7'), 10, true), { outcome: 'blackjack', payout: 25 })
  assert.deepEqual(settle(hand('7', '7', '7'), hand('A', 'K'), 10, true), { outcome: 'lose', payout: 0 })
  assert.deepEqual(settle(hand('A', 'K'), hand('A', 'Q'), 10, true), { outcome: 'push', payout: 10 })
})

test('chips add back up to the amount', () => {
  assert.deepEqual(toChips(131), [100, 25, 5, 1])
  assert.equal(toChips(394).reduce((a: number, b) => a + b, 0), 394)
  assert.deepEqual(toChips(0), [])
})
