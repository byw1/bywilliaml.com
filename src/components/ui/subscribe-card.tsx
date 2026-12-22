import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

const SUBSTACK = 'https://bywilliaml.substack.com'

interface SubscribeCardProps {
  title: string
  text: string
  className?: string
}

/**
 * Sends people to William's Substack to subscribe. A plain form, so it needs no
 * JavaScript: it opens Substack's subscribe page in a new tab and passes the
 * address along. Subscribing always finishes on Substack.
 */
export function SubscribeCard({ title, text, className }: SubscribeCardProps) {
  return (
    <section
      aria-label="Subscribe on Substack"
      className={cn(
        'relative overflow-hidden rounded-2xl border border-[#ff6719]/20 bg-[radial-gradient(ellipse_at_0%_0%,rgba(255,103,25,0.18),rgba(255,103,25,0.03)_55%,transparent)] p-6 sm:p-7',
        className,
      )}
    >
      <div className="flex items-start gap-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#ff6719]" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="size-5" fill="#fff">
            <path d="M4 3h16v2.6H4zM4 7.4h16V10H4zM4 11.8h16V22l-8-4.6L4 22z" />
          </svg>
        </span>
        <div className="min-w-0">
          <h3 className="text-lg font-semibold leading-snug tracking-tight text-white sm:text-xl">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-white/60">{text}</p>
        </div>
      </div>

      <form action={`${SUBSTACK}/subscribe`} method="get" target="_blank" className="mt-5 flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-label="Your email"
          className="h-12 w-full min-w-0 shrink-0 rounded-full sm:w-auto sm:flex-1 sm:shrink border border-white/10 bg-black/40 px-5 text-base text-white placeholder:text-white/40 focus-visible:border-[#ff6719]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6719]/40"
        />
        <button
          type="submit"
          className="group inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#ff6719] px-6 text-sm font-semibold text-black transition-colors hover:bg-[#ff8142] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
        >
          Subscribe on Substack
          <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
        </button>
      </form>

      <p className="mt-3 text-xs text-white/50">
        You&apos;ll finish on Substack, in a new tab.{' '}
        <a
          href={`${SUBSTACK}/archive`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-white/75 underline underline-offset-4 transition-colors hover:text-white"
        >
          Read the posts first
        </a>
      </p>
    </section>
  )
}
