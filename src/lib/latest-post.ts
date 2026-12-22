'use client'

import { useEffect, useState } from 'react'

export interface LatestPost {
  title: string
  url: string
}

let request: Promise<LatestPost | null> | undefined

/** The newest Substack post, or null until it's known. Stays null if Substack can't be reached. */
export function useLatestPost() {
  const [post, setPost] = useState<LatestPost | null>(null)
  useEffect(() => {
    let stale = false
    request ??= fetch('/api/latest-post')
      .then((res) => (res.ok ? (res.json() as Promise<LatestPost | null>) : null))
      .catch(() => null)
    request.then((found) => {
      // Ask again next time instead of remembering a failure all visit.
      if (!found) request = undefined
      if (!stale) setPost(found)
    })
    return () => {
      stale = true
    }
  }, [])
  return post
}
