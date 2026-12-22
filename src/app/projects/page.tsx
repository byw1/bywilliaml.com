import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import type { Project } from '@/components/ui/project-card'
import { ProjectGrid } from '@/components/ui/project-grid'

/**
 * Every project gets the identical card. Copy for the live ones is taken
 * from each product's own site description.
 */
const PROJECTS: Project[] = [
  {
    rank: 1,
    name: 'Hired',
    href: 'https://hired.tools',
    status: 'live',
    tagline:
      'The ATS for applicants. Theirs keeps a record on you; this one keeps the record on them.',
    accent: ['#e4e4e7', '#71717a'],
    icon: '/projects/hired.png',
    preview: '/projects/previews/hired.webp',
    tags: ['web', 'self-host'],
  },
  {
    rank: 2,
    name: 'Recruited',
    href: 'https://recruited.tools',
    status: 'live',
    tagline:
      'Post one role to every job board, split-test it, and see which brings people worth hiring.',
    accent: ['#e7dcc8', '#b08d57'],
    icon: '/projects/recruited.png',
    preview: '/projects/previews/recruited.webp',
    tags: ['web', 'open source'],
  },
  {
    rank: 3,
    name: 'Comms',
    href: 'https://comms.support',
    status: 'live',
    tagline:
      'A shared team inbox for iMessage, with a help desk built in — tickets, macros, replying together.',
    accent: ['#60a5fa', '#818cf8'],
    icon: '/projects/comms.png',
    preview: '/projects/previews/comms.webp',
    tags: ['web', 'open source'],
  },
  {
    rank: 4,
    name: 'Select Creators',
    href: 'https://creators.select',
    status: 'live',
    tagline: 'The free, open-source handbook for the creator economy. Every claim sourced.',
    accent: ['#8b9cff', '#c3a6ff'],
    icon: '/projects/creators.png',
    preview: '/projects/previews/creators.webp',
    tags: ['web', 'open source'],
  },
  {
    rank: 5,
    name: 'Charades',
    href: '/charades',
    status: 'soon',
    statusLabel: 'iPhone · soon',
    tagline:
      'A forehead-card party game where you make your own decks. Offline, no ads, no accounts.',
    accent: ['#9B5CFF', '#FFE500'],
    icon: '/projects/charades.png',
    preview: '/projects/previews/charades.webp',
    tags: ['iOS', 'open source'],
  },
  {
    rank: 6,
    name: 'Imposter',
    href: '/imposter',
    status: 'soon',
    statusLabel: 'iPhone · soon',
    tagline:
      'The party game where everyone knows the secret word, except one of you. Offline, no ads, no accounts.',
    accent: ['#FF4560', '#C8FF2E'],
    icon: '/projects/imposter.png',
    preview: '/projects/previews/imposter.webp',
    tags: ['iOS', 'offline'],
  },
]

export default function ProjectsPage() {
  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-black">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px]"
        style={{ background: 'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(139,92,246,0.14), transparent 70%)' }}
      />

      <div className="absolute left-6 top-6 z-10">
        <Link href="/" className="flex items-center gap-2 text-white/70 transition-colors duration-300 hover:text-white">
          <ArrowLeft size={20} aria-hidden="true" />
          <span className="text-sm tracking-wide">Home</span>
        </Link>
      </div>

      <main className="relative mx-auto flex w-full max-w-5xl flex-col px-5 py-20 sm:px-8">
        <p className="invite-rise text-[11px] uppercase tracking-[0.3em] text-white/40">selected work</p>
        <h1 className="invite-rise mt-3 text-4xl font-bold tracking-tight text-white sm:text-6xl" style={{ animationDelay: '80ms' }}>
          Projects
        </h1>
        <p className="invite-rise mt-3 max-w-md text-sm text-white/50" style={{ animationDelay: '160ms' }}>
          things i&apos;m building — the live ones open, the rest are on the way.
        </p>

        <ProjectGrid projects={PROJECTS} />
      </main>
    </div>
  )
}
