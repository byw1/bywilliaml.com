"use client"

import { useMemo, useSyncExternalStore } from "react"
import { lookFor, PHASE_SUN, phaseOf, sunOverLA, type Phase } from "./la-sky"

const MINUTE = 60_000

function subscribe(tick: () => void) {
  const timer = setInterval(tick, 10_000)
  return () => clearInterval(timer)
}

/** The current minute, or null while server-rendering (the page is static, so it can't know). */
export function useMinute() {
  return useSyncExternalStore(subscribe, () => Math.floor(Date.now() / MINUTE), () => null)
}

/** How the room should look right now in LA, or at a chosen time of day. */
export function useLaLook(preview: Phase | null = null) {
  const minute = useMinute()
  // The light moves too slowly to notice, so only recompute it every five minutes.
  const slot = minute === null ? null : Math.floor(minute / 5)
  return useMemo(() => {
    const sun = preview ? PHASE_SUN[preview] : slot === null ? PHASE_SUN.night : sunOverLA(new Date(slot * 5 * MINUTE))
    return { look: lookFor(sun), phase: phaseOf(sun) }
  }, [preview, slot])
}
