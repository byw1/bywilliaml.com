'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import { startScene, type SceneName } from '@/lib/ambience'
import { useNowPlaying } from '@/lib/now-playing'
import { audio, useSoundOn } from '@/lib/sound'
import { isSilent } from './sound-toggle'

const SCENE_OF: [path: string, scene: SceneName][] = [
  ['/about', 'about'],
  ['/projects', 'projects'],
  ['/setup', 'setup'],
  ['/subscribe', 'about'],
  ['/blackjack', 'casino'],
  ['/videogames', 'arcade'],
  ['/youtube-channels', 'television'],
  ['/charades', 'party'],
  ['/imposter', 'suspense'],
]

function sceneFor(pathname: string): SceneName | null {
  if (isSilent(pathname)) return null
  if (pathname === '/') return 'home'
  // Anything else is the 404 page, which is a slot machine.
  return SCENE_OF.find(([p]) => pathname === p || pathname.startsWith(`${p}/`))?.[1] ?? 'casino'
}

function onVisibility(notify: () => void) {
  document.addEventListener('visibilitychange', notify)
  return () => document.removeEventListener('visibilitychange', notify)
}

/** Background sound for the current page. Quiet in a hidden tab, and while the letter or a record plays. */
export function Ambience() {
  const on = useSoundOn()
  const visible = useSyncExternalStore(onVisibility, () => !document.hidden, () => false)
  const busy = useNowPlaying() !== null
  const scene = sceneFor(usePathname())
  const playing = on && visible && !busy ? scene : null

  useEffect(() => (playing ? startScene(playing) : undefined), [playing])

  // Someone who left sound on last time has to touch the page before the
  // browser will let any of it be heard.
  useEffect(() => {
    if (!playing) return
    const unlock = () => void audio()?.ctx.resume().catch(() => {})
    unlock()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [playing])

  return null
}
