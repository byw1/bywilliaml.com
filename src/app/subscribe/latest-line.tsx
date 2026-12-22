'use client'

import { useLatestPost } from '@/lib/latest-post'

/** The newest post, once it's known. The line keeps its height so nothing jumps. */
export function LatestLine() {
  const post = useLatestPost()
  return (
    <p className="mt-10 min-h-6 text-[15px] leading-6">
      {post && (
        <>
          <span className="opacity-70">Newest post: </span>
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline decoration-current/30 underline-offset-4 transition-colors hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            {post.title}
          </a>
        </>
      )}
    </p>
  )
}
