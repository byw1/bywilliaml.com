import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseRepos, timeAgo, timeAgoShort } from './github.ts'

const DAY = 86_400_000

test('keeps stars and last push by lowercase name', () => {
  const stats = parseRepos([
    { name: 'Hired', stargazers_count: 4, pushed_at: '2026-12-16T08:30:17Z' },
    { name: 'empty', stargazers_count: 0, pushed_at: null },
  ])
  assert.deepEqual(stats, { hired: { stars: 4, pushedAt: Date.parse('2026-12-16T08:30:17Z') } })
})

test('an error body gives no stats', () => {
  assert.deepEqual(parseRepos({ message: 'API rate limit exceeded' }), {})
})

test('says how long ago in words', () => {
  const now = Date.parse('2026-12-22T12:00:00Z')
  assert.equal(timeAgo(now + 5000, now), 'today')
  assert.equal(timeAgo(now - DAY, now), 'yesterday')
  assert.equal(timeAgo(now - 6 * DAY, now), '6 days ago')
  assert.equal(timeAgo(now - 45 * DAY, now), 'a month ago')
  assert.equal(timeAgo(now - 362 * DAY, now), 'a year ago')
  assert.equal(timeAgo(now - 800 * DAY, now), '2 years ago')
  assert.equal(timeAgoShort(now, now), 'today')
  assert.equal(timeAgoShort(now - 6 * DAY, now), '6d ago')
  assert.equal(timeAgoShort(now - 45 * DAY, now), '1mo ago')
  assert.equal(timeAgoShort(now - 362 * DAY, now), '1y ago')
})
