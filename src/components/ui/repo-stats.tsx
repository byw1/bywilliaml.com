'use client'

import { useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'
import { repoStats, timeAgo, timeAgoShort, type RepoRef } from '@/lib/github'

/** Live stars and last update. Shows nothing until GitHub answers, and nothing if it doesn't. */
export function RepoStats({ repo, short = false, className }: { repo: RepoRef; short?: boolean; className?: string }) {
  const [shown, setShown] = useState<{ stars: number; updated: string } | null>(null)

  useEffect(() => {
    let gone = false
    repoStats(repo).then((stats) => {
      if (stats && !gone) setShown({ stars: stats.stars, updated: (short ? timeAgoShort : timeAgo)(stats.pushedAt, Date.now()) })
    })
    return () => {
      gone = true
    }
  }, [repo, short])

  return (
    <span className={cn('inline-flex min-h-[1lh] whitespace-nowrap items-center gap-2 transition-opacity duration-500', shown ? 'opacity-100' : 'opacity-0', className)}>
      {shown && (
        <>
          {shown.stars > 0 && (
            <span className="inline-flex items-center gap-1">
              <Star size={12} aria-hidden="true" className="fill-current" />
              {shown.stars}
              <span className="sr-only">{shown.stars === 1 ? 'star on GitHub' : 'stars on GitHub'}</span>
            </span>
          )}
          <span>
            {/* Two columns on a small tablet leave no room for the word. */}
            <span className={cn(short && 'sm:max-md:sr-only')}>updated </span>
            {shown.updated}
          </span>
        </>
      )}
    </span>
  )
}
