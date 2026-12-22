import Link from 'next/link'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { pageMeta } from '@/lib/page-meta'
import { INK, PAPER } from '@/lib/paper'
import { SIGNATURE_PATHS } from '@/lib/signature'
import { SUBSTACK } from '@/lib/substack-feed'
import { LatestLine } from './latest-line'

export const metadata = pageMeta('Blog', "I write about business, AI, relationships, education and life. I don't sugarcoat any of it.", '/subscribe')

/** The one page inside the homepage's Blog book. */
export default function SubscribePage() {
  return (
    <main
      className="relative flex min-h-[100dvh] w-full flex-col px-7 py-6 sm:px-12 sm:py-9"
      style={{ backgroundColor: PAPER, color: INK }}
    >
      {/* The gutter: the page curving into the spine. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#5a4320]/25 via-[#5a4320]/5 to-transparent sm:w-48"
      />
      <Link
        href="/"
        className="relative flex items-center gap-2 self-start rounded-sm opacity-70 transition-opacity duration-300 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        <span className="text-sm">back</span>
      </Link>

      <div className="relative mx-auto flex w-full max-w-[640px] flex-1 flex-col justify-center py-12">
        <h1 className="text-balance text-[2.6rem] font-bold leading-[1.05] tracking-[-0.035em] sm:text-[4.25rem]">
          The unfiltered version of me.
        </h1>
        <p className="mt-6 max-w-[30rem] text-pretty text-lg leading-relaxed sm:text-xl sm:leading-relaxed">
          I write about business, AI, relationships, education and life. I don&apos;t sugarcoat any of it.
        </p>

        <div className="mt-10 flex flex-col items-start gap-x-8 gap-y-6 sm:flex-row sm:items-center">
          <a
            href={`${SUBSTACK}/subscribe`}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex h-16 w-full items-center justify-center gap-2.5 rounded-full bg-[#ff6719] px-9 text-lg font-semibold text-black shadow-[0_14px_30px_-14px_rgba(160,60,0,0.8)] transition-[background-color,transform] duration-200 hover:bg-[#ff7a35] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 motion-reduce:transition-none sm:w-auto"
          >
            Subscribe on Substack
            <ArrowUpRight className="size-5" aria-hidden="true" />
          </a>
          <a
            href={`${SUBSTACK}/archive`}
            target="_blank"
            rel="noopener noreferrer"
            className="self-center rounded-sm text-[15px] underline decoration-current/30 underline-offset-4 transition-colors hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            read the posts first
          </a>
        </div>

        <LatestLine />

        <svg viewBox="60 30 850 340" role="img" aria-label="William Lee's signature" className="mt-8 w-40 sm:w-48">
          <g fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
            {SIGNATURE_PATHS.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
        </svg>
      </div>
    </main>
  )
}
