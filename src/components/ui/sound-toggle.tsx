'use client'

import { usePathname } from 'next/navigation'
import { Volume2, VolumeX } from 'lucide-react'
import { playSound, setSoundOn, useSoundOn } from '@/lib/sound'

/** Pages that never make a sound, so the button would only be clutter. */
const SILENT = ['/admin', '/meet', '/date', '/charades/privacy', '/charades/support', '/imposter/privacy']

export const isSilent = (pathname: string) => SILENT.some((p) => pathname === p || pathname.startsWith(`${p}/`))

/**
 * Where the button goes on a phone, where the bottom corner is on top of the
 * text. It sits at the top of the page and scrolls away with it, below
 * whatever the page already keeps in that corner.
 */
function phoneSpot(pathname: string) {
  // The homepage doesn't scroll, and has room above the dock.
  if (pathname === '/') return 'fixed bottom-28'
  if (/^\/(charades|imposter)(\/|$)/.test(pathname)) return 'absolute top-[4.75rem]'
  if (/^\/(about|projects|setup|subscribe|videogames|youtube-channels)(\/|$)/.test(pathname)) return 'absolute top-3.5'
  // The games keep the coins there.
  return 'absolute top-14'
}

/** The site's one sound switch. Off until the visitor turns it on. */
export function SoundToggle() {
  const on = useSoundOn()
  const pathname = usePathname()
  if (isSilent(pathname)) return null

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Sound"
      title={on ? 'Sound on' : 'Sound off'}
      onClick={() => {
        setSoundOn(!on)
        if (!on) playSound('click')
      }}
      className={`right-4 z-50 grid size-10 place-items-center rounded-full border border-white/10 bg-black/60 text-white/60 backdrop-blur-md transition-colors duration-300 hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:fixed sm:bottom-6 sm:right-6 sm:top-auto ${phoneSpot(pathname)}`}
    >
      {on ? <Volume2 className="size-4" aria-hidden /> : <VolumeX className="size-4" aria-hidden />}
    </button>
  )
}
