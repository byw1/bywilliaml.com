import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { GithubMark } from '@/components/charades/github-mark'
import { ProjectVideo } from '@/components/ui/project-video'
import { RepoStats } from '@/components/ui/repo-stats'
import { pageMeta } from '@/lib/page-meta'
import { PROJECTS, statusText } from '@/lib/projects'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return PROJECTS.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const project = PROJECTS.find((p) => p.slug === slug)
  return project ? pageMeta(project.name, project.tagline, `/projects/${slug}`) : {}
}

const focus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-black'

export default async function ProjectStoryPage({ params }: Props) {
  const { slug } = await params
  const index = PROJECTS.findIndex((p) => p.slug === slug)
  const project = PROJECTS[index]
  if (!project) notFound()

  const next = PROJECTS[(index + 1) % PROJECTS.length]
  const [from, to] = project.accent
  const external = project.href?.startsWith('http')
  const host = external ? new URL(project.href!).host : `bywilliaml.com${project.href}`
  const primary = `inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-black transition hover:bg-white/85 active:scale-95 ${focus}`
  const heading = 'text-[11px] uppercase tracking-[0.3em] text-white/50'

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-black text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[720px]"
        style={{ background: `radial-gradient(ellipse 60% 55% at 65% 10%, ${from}33, transparent 70%), radial-gradient(ellipse 50% 45% at 10% 45%, ${to}22, transparent 70%)` }}
      />

      <div className="absolute left-6 top-6 z-10">
        <Link href="/projects" className="flex items-center gap-2 text-white/70 transition-colors duration-300 hover:text-white">
          <ArrowLeft size={20} aria-hidden="true" />
          <span className="text-sm tracking-wide">Projects</span>
        </Link>
      </div>

      <main className="relative mx-auto w-full max-w-5xl px-5 pb-20 pt-24 sm:px-8">
        <header className="invite-rise">
          <div className="flex items-center gap-4 sm:gap-6">
            <Image src={project.icon} alt="" width={120} height={120} className="size-16 rounded-2xl shadow-2xl sm:size-24 sm:rounded-[26px]" />
            <h1 className="text-4xl font-bold tracking-tight sm:text-7xl">{project.name}</h1>
          </div>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/75 sm:text-2xl sm:leading-relaxed">{project.tagline}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-4">
            {external ? (
              <a href={project.href} target="_blank" rel="noopener noreferrer" className={primary}>
                Open {project.name}
                <ArrowUpRight size={18} aria-hidden="true" />
                <span className="sr-only">in a new tab</span>
              </a>
            ) : (
              <Link href={project.href!} className={primary}>
                Open {project.name}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            )}
            {project.repo && (
              <a
                href={`https://github.com/${project.repo.owner}/${project.repo.name}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-12 items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] px-5 text-sm font-medium text-white transition-colors hover:bg-white/10 ${focus}`}
              >
                <GithubMark size={18} />
                GitHub
                <RepoStats repo={project.repo} className="text-xs font-normal text-white/60 empty:hidden" />
              </a>
            )}
            <span className="text-xs uppercase tracking-widest text-white/50">{statusText(project)}</span>
          </div>
        </header>

        <div className="invite-rise mt-12 sm:mt-16" style={{ animationDelay: '120ms' }}>
          <ProjectVideo project={project} host={host} />
        </div>

        <section className="mt-20 grid gap-5 sm:mt-28 lg:grid-cols-[1fr_2fr] lg:gap-12">
          <h2 className={`${heading} lg:pt-3`}>The problem</h2>
          <div className="space-y-5 text-xl leading-relaxed text-white/85 sm:text-2xl sm:leading-relaxed">
            {project.story.problem.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
        </section>

        <section className="mt-20 sm:mt-28">
          <h2 className={heading}>What I built</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 sm:gap-5">
            {project.story.built.map(({ title, body }) => (
              <li key={title} className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
                <span aria-hidden className="absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${from}, ${to}, transparent)` }} />
                <h3 className="text-lg font-semibold tracking-tight sm:text-xl">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-white/65">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-20 grid gap-5 sm:mt-28 lg:grid-cols-[1fr_2fr] lg:gap-12">
          <h2 className={`${heading} lg:pt-2`}>Where it is now</h2>
          <div className="space-y-4 text-lg leading-relaxed text-white/75">
            {project.story.now.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
        </section>

        <Link
          href={`/projects/${next.slug}`}
          className={`group mt-24 flex items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.03] p-5 transition-colors hover:bg-white/[0.07] sm:mt-32 sm:gap-6 sm:p-7 ${focus}`}
        >
          <Image src={next.icon} alt="" width={120} height={120} className="size-14 rounded-2xl sm:size-16" />
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-white/50">Next project</span>
            <span className="block text-xl font-semibold tracking-tight sm:text-2xl">{next.name}</span>
          </span>
          <ArrowRight size={22} aria-hidden="true" className="shrink-0 text-white/50 transition group-hover:translate-x-1 group-hover:text-white" />
        </Link>
      </main>
    </div>
  )
}
