import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkWin, spinStops, STOPS, STRIPS, SYMBOLS, symbolsAt } from '../game.ts'

test('every strip carries each symbol exactly twice', () => {
  for (const strip of STRIPS) {
    assert.equal(strip.length, STOPS)
    for (const symbol of SYMBOLS) assert.equal(strip.filter((s) => s === symbol).length, 2)
  }
})

test('stops stay on the strip', () => {
  assert.deepEqual(spinStops(() => 0), [0, 0, 0])
  assert.deepEqual(spinStops(() => 0.9999), [15, 15, 15])
  assert.deepEqual(symbolsAt([0, 0, 0]), ['seven', 'star', 'lemon'])
})

test('pays three of a kind, then any pair, then nothing', () => {
  assert.equal(checkWin(['diamond', 'diamond', 'diamond'])?.jackpot, true)
  assert.equal(checkWin(['seven', 'seven', 'seven'])?.match, 77)
  assert.equal(checkWin(['star', 'lemon', 'star'])?.match, 3)
  assert.equal(checkWin(['star', 'lemon', 'cherry']), null)
})
