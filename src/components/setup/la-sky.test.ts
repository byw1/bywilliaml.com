import assert from "node:assert/strict"
import { test } from "node:test"
import { PHASES, PHASE_SUN, laClock, lookFor, phaseOf, sunOverLA } from "./la-sky.ts"

const at = (iso: string) => sunOverLA(new Date(iso))

test("sun height matches Los Angeles almanac values", () => {
  // Solar noon: 90 - latitude + declination.
  assert.ok(Math.abs(at("2026-12-21T19:51:00Z").altitude - 32.5) < 0.5)
  assert.ok(Math.abs(at("2026-06-21T19:55:00Z").altitude - 79.4) < 0.5)
  // Sunset on Dec 21 is 4:48 PM PST; the centre of the sun is just under the horizon.
  assert.ok(Math.abs(at("2026-12-22T00:48:00Z").altitude + 0.8) < 0.6)
})

test("phases follow the LA day", () => {
  assert.equal(phaseOf(at("2026-12-22T15:30:00Z")), "morning") // 7:30 AM
  assert.equal(phaseOf(at("2026-12-22T21:00:00Z")), "day") // 1 PM
  assert.equal(phaseOf(at("2026-12-23T00:40:00Z")), "sunset") // 4:40 PM
  assert.equal(phaseOf(at("2026-12-22T06:21:00Z")), "night") // 10:21 PM
})

test("each preview sun lands in its own phase", () => {
  for (const p of PHASES) assert.equal(phaseOf(PHASE_SUN[p]), p)
})

test("lighting stays continuous across the whole day", () => {
  for (const rising of [true, false])
    for (let a = -30; a < 80; a += 0.5) {
      const [x, y] = [lookFor({ altitude: a, rising }), lookFor({ altitude: a + 0.5, rising })]
      assert.match(x.skyMid, /^#[0-9a-f]{6}$/)
      assert.ok(Math.abs(x.sunPower - y.sunPower) < 1)
    }
})

test("clock is always LA time", () => {
  assert.equal(laClock(new Date("2026-12-22T06:21:00Z")).replace(/\s/g, " "), "10:21 PM")
})
