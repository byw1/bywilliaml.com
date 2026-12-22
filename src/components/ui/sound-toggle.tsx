'use client'

import { usePathname } from 'next/navigation'
import { Volume2, VolumeX } from 'lucide-react'
import { playSound, setSoundOn, useSoundOn } from '@/lib/sound'

/** Pages that never make a sound, so the button would only be clutter. */
const SILENT = ['/admin', '/meet', '/date', '/charades/privacy', '/imposter/privacy']

/** The site's one sound switch. Off until the visitor turns it on. */
export function SoundToggle() {
  const on = useSoundOn()
  const pathname = usePathname()
  if (SILENT.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null

  // The homepage dock fills the bottom of a phone, so sit just above it there.
  const lift = pathname === '/' ? 'bottom-28 sm:bottom-6' : 'bottom-4 sm:bottom-6'

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Sound effects"
      title={on ? 'Sound on' : 'Sound off'}
      onClick={() => {
        setSoundOn(!on)
        if (!on) playSound('click')
      }}
      className={`fixed right-4 z-50 grid size-10 place-items-center rounded-full border border-white/10 bg-black/60 text-white/60 backdrop-blur-md transition-colors duration-300 hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:right-6 ${lift}`}
    >
      {on ? <Volume2 className="size-4" aria-hidden /> : <VolumeX className="size-4" aria-hidden />}
    </button>
  )
}
