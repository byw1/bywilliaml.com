'use client'

import { useSyncExternalStore } from 'react'

/**
 * Which piece of real audio is playing: a song on the record player, or the
 * letter being read. Only one plays at a time, so starting one stops the other,
 * and background sound can go quiet while anything is on.
 *
 *   claimPlayback('letter', () => audio.pause())
 *   releasePlayback('letter')
 *   const playing = useNowPlaying() // 'letter' | 'record' | null
 *
 * These play because someone pressed play, so they ignore the sound toggle.
 */
export type Player = 'letter' | 'record'

let current: Player | null = null
let stopCurrent: (() => void) | null = null
const listeners = new Set<() => void>()

/** Call when audio starts. Stops whatever else was playing. */
export function claimPlayback(player: Player, stop: () => void) {
  const stopOther = current !== player ? stopCurrent : null
  current = player
  stopCurrent = stop
  stopOther?.()
  listeners.forEach((l) => l())
}

/** Call when audio pauses, ends or unmounts. Does nothing if another player has taken over. */
export function releasePlayback(player: Player) {
  if (current !== player) return
  current = null
  stopCurrent = null
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useNowPlaying() {
  return useSyncExternalStore(subscribe, () => current, () => null)
}
