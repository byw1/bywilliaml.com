'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatedFolder, type FolderItem } from '@/components/ui/animated-folder'
import { FolderBurst } from '@/components/about/folder-burst'
import { playSound } from '@/lib/sound'

interface Folder {
  title: string
  color: string
  href: string
  /** Width / height of the art. */
  shape: number
  items: FolderItem[]
}

const FOLDERS: Folder[] = [
  {
    title: 'YouTube Channels',
    color: '#8b5cf6',
    href: '/youtube-channels',
    shape: 1,
    items: [
      { id: 'p1', title: 'All-In Podcast', color: '#1a1a2e', image: '/youtube/all-in.jpg' },
      { id: 'p2', title: 'Harvard Business School', color: '#2d1a1a', image: '/youtube/harvard-business-school.jpg' },
      { id: 'p3', title: 'Kurzgesagt', color: '#0d1a2e', image: '/youtube/kurzgesagt.jpg' },
      { id: 'p4', title: 'Veritasium', color: '#101418', image: '/youtube/veritasium.jpg' },
      { id: 'p5', title: 'Lex Fridman', color: '#141414', image: '/youtube/lex-fridman.jpg' },
      { id: 'p6', title: 'Johnny Harris', color: '#1a1714', image: '/youtube/johnny-harris.jpg' },
      { id: 'p7', title: 'Chris Williamson', color: '#14181a', image: '/youtube/chris-williamson.jpg' },
    ],
  },
  {
    title: 'Movies & Shows',
    color: '#ef4444',
    href: 'https://www.imdb.com/user/p.posf2ez26r3fk5jjlduldg7xpe/ratings/?ref_=up_hd_ql_urrat&sort=top_rated%2Cdesc',
    shape: 232 / 304,
    items: [
      { id: 'm1', title: 'Landman', color: '#3a2812', image: '/favorites/landman.jpg' },
      { id: 'm2', title: 'Altered Carbon', color: '#140404', image: '/favorites/altered-carbon.jpg' },
      { id: 'm3', title: 'Good Will Hunting', color: '#1a1a2e', image: '/favorites/good-will-hunting.jpg' },
    ],
  },
  {
    title: 'Videogames',
    color: '#3b82f6',
    href: '/videogames',
    shape: 1,
    items: [
      { id: 'g1', title: 'Minecraft', color: '#1a2e1a', image: '/games/minecraft.jpg' },
      { id: 'g2', title: 'Balatro', color: '#2d1a1a', image: '/games/balatro.jpg' },
      { id: 'g3', title: 'Satisfactory', color: '#2d2a1a', image: '/games/satisfactory.jpg' },
      { id: 'g4', title: 'Clash Royale', color: '#14203a', image: '/games/clash-royale.jpg' },
      { id: 'g5', title: 'Polytopia', color: '#142a30', image: '/games/polytopia.jpg' },
    ],
  },
  {
    title: 'Music',
    color: '#22c55e',
    href: 'https://music.apple.com/profile/bywilliaml',
    shape: 232 / 304,
    items: [
      { id: 'mu1', title: 'Ye', color: '#1a1a1a', image: '/favorites/ye.jpg' },
      { id: 'mu2', title: 'Morgan Wallen', color: '#1a1414', image: '/favorites/morgan-wallen.jpg' },
      { id: 'mu3', title: 'Akon', color: '#1f1a14', image: '/favorites/akon.jpg' },
    ],
  },
]

/**
 * Tapping a folder throws its covers out over the section, where they can be
 * dragged and tossed. Tapping it again, opening another, or Escape gathers
 * them back in. The link under each folder goes to the full list.
 */
export function FavoriteFolders() {
  const areaRef = useRef<HTMLDivElement>(null)
  const folderRefs = useRef<(HTMLDivElement | null)[]>([])
  const [open, setOpen] = useState<number | null>(null)
  // A folder's covers stay mounted after it closes, until they've flown home.
  const [mounted, setMounted] = useState<number[]>([])

  useEffect(() => {
    if (open === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const toggle = (i: number) => {
    playSound(open === i ? 'tick' : 'whoosh')
    setOpen(open === i ? null : i)
    setMounted((m) => (m.includes(i) ? m : [...m, i]))
  }
  const unmount = useCallback((i: number) => setMounted((m) => m.filter((x) => x !== i)), [])
  const getMouth = useCallback((i: number) => folderRefs.current[i]?.getBoundingClientRect() ?? null, [])

  return (
    <section
      ref={areaRef}
      aria-labelledby="random-favorites"
      className="relative mx-auto w-full max-w-lg lg:max-w-none"
    >
      <h2 id="random-favorites" className="mb-6 text-center text-2xl font-bold tracking-tight text-white lg:text-3xl">
        Random Favorites
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {FOLDERS.map((f, i) => (
          <AnimatedFolder
            key={f.title}
            title={f.title}
            folderColor={f.color}
            href={f.href}
            items={f.items}
            burst={open === i}
            emptied={mounted.includes(i)}
            onToggle={() => toggle(i)}
            folderRef={(el) => {
              folderRefs.current[i] = el
            }}
          />
        ))}
      </div>

      {mounted.map((i) => (
        <FolderBurst
          key={i}
          index={i}
          label={FOLDERS[i].title}
          items={FOLDERS[i].items}
          shape={FOLDERS[i].shape}
          active={open === i}
          areaRef={areaRef}
          getMouth={getMouth}
          onGone={unmount}
        />
      ))}
    </section>
  )
}
