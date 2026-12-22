import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { ProjectGrid } from '@/components/ui/project-grid'
import { SubscribeCard } from '@/components/ui/subscribe-card'
import { PROJECTS } from '@/lib/projects'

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

        <SubscribeCard
          title="Follow along as I build these"
          text="New posts from my Substack, straight to your inbox."
          className="mt-16 sm:mt-20"
        />
      </main>
    </div>
  )
}
