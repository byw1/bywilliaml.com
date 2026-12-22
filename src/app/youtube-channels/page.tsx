'use client'

import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { playSound } from '@/lib/sound'
import '@/components/youtube/youtube.css'

// Handles verified against youtube.com (each resolves to the named channel);
// icons are local copies of the channel avatars in public/youtube/.
const channels = [
  { name: 'All-In Podcast', description: 'Tech, politics, and business with Chamath, Jason, Sacks & Friedberg', category: 'Business', href: 'https://www.youtube.com/@allin', icon: '/youtube/all-in.jpg' },
  { name: 'Harvard Business School', description: 'Case studies and leadership insights', category: 'Education', href: 'https://www.youtube.com/@HarvardHBS', icon: '/youtube/harvard-business-school.jpg' },
  { name: 'Kurzgesagt', description: 'Science and philosophy beautifully animated', category: 'Science', href: 'https://www.youtube.com/@kurzgesagt', icon: '/youtube/kurzgesagt.jpg' },
  { name: 'Search Party', description: 'Independent journalism', category: 'Journalism', href: 'https://www.youtube.com/@searchparty', icon: '/youtube/search-party.jpg' },
  { name: 'Chamath Palihapitiya', description: 'Venture capital, tech, and macro takes', category: 'Business', href: 'https://www.youtube.com/@chamath', icon: '/youtube/chamath.jpg' },
  { name: 'Chris Williamson', description: 'Long-form conversations on life and culture', category: 'Podcast', href: 'https://www.youtube.com/@ChrisWillx', icon: '/youtube/chris-williamson.jpg' },
  { name: 'hoe_math', description: 'Psychology and research through a math lens', category: 'Psychology', href: 'https://www.youtube.com/@hoe_math', icon: '/youtube/hoe-math.jpg' },
  { name: 'Johnny Harris', description: 'Storytelling-driven independent journalism', category: 'Journalism', href: 'https://www.youtube.com/@johnnyharris', icon: '/youtube/johnny-harris.jpg' },
  { name: 'Veritasium', description: 'Science, engineering, and the unexpected', category: 'Science', href: 'https://www.youtube.com/@veritasium', icon: '/youtube/veritasium.jpg' },
  { name: 'Lex Fridman', description: 'Deep conversations with scientists, leaders, and thinkers', category: 'Podcast', href: 'https://www.youtube.com/@lexfridman', icon: '/youtube/lex-fridman.jpg' },
  { name: 'SpoonFedStudy', description: 'Mindset, discipline, and self-improvement', category: 'Mindset', href: 'https://www.youtube.com/@SpoonFedStudy', icon: '/youtube/spoonfedstudy.jpg' },
]

export default function YoutubeChannelsPage() {
  const wall = useRef<HTMLUListElement>(null)

  // The wall turns a few degrees toward the pointer. Written as CSS variables
  // once a frame, so nothing re-renders while the mouse moves.
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    let frame = 0
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const x = e.clientX / window.innerWidth - 0.5
        const y = e.clientY / window.innerHeight - 0.5
        wall.current?.style.setProperty('--ry', `${x * 7}deg`)
        wall.current?.style.setProperty('--rx', `${y * -4}deg`)
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center overflow-x-hidden bg-black font-light">
      <div className="absolute left-6 top-6 z-10">
        <Link href="/about" className="flex items-center gap-2 rounded text-white/70 transition-colors duration-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
          <ArrowLeft size={20} aria-hidden="true" />
          <span className="text-sm tracking-wide">About</span>
        </Link>
      </div>

      <main className="flex w-full max-w-6xl flex-col items-center px-4 pb-24 pt-20 sm:px-10">
        <h1 className="invite-rise mb-2 text-2xl font-bold tracking-tight text-white sm:text-4xl">YouTube Channels</h1>
        <p className="invite-rise mb-10 text-sm text-white/60" style={{ animationDelay: '80ms' }}>
          channels i watch and recommend
        </p>

        <div className="yt-stage w-full">
          <ul ref={wall} className="yt-wall">
            {channels.map((ch, i) => (
              <li key={ch.name} className="yt-tile">
                <a
                  href={ch.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="yt-tv group"
                  onPointerEnter={(e) => e.pointerType === 'mouse' && playSound('tick')}
                  onClick={() => playSound('click')}
                >
                  <div className="yt-glass" style={{ '--i': i } as React.CSSProperties}>
                    <div aria-hidden className="yt-ambient" style={{ backgroundImage: `url(${ch.icon})` }} />
                    <div aria-hidden className="yt-lines" />
                    <span className="absolute inset-x-3 top-2 z-[1] flex justify-between font-mono text-[10px] tracking-wider text-emerald-300/90">
                      <span aria-hidden>CH {String(i + 1).padStart(2, '0')}</span>
                      <span className="uppercase text-white/75">{ch.category}</span>
                    </span>
                    <Image src={ch.icon} alt="" width={64} height={64} className="yt-avatar relative z-[1] size-12 rounded-full border border-white/20 shadow-lg md:size-16" />
                    <h2 className="relative z-[1] mt-2.5 flex max-w-full items-center gap-1 text-sm font-semibold leading-tight text-white">
                      {ch.name}
                      <ArrowUpRight size={13} aria-hidden="true" className="shrink-0 text-white/60 group-hover:text-white" />
                    </h2>
                    <p className="relative z-[1] mt-1 line-clamp-2 text-[11px] leading-snug text-white/75">{ch.description}</p>
                    <span className="sr-only">Opens in a new tab</span>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  )
}
