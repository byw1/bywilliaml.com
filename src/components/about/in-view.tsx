'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/**
 * Marks its element with `data-seen` the first time it scrolls into view. The
 * entrance animations in about.css sit paused until then. The attribute is
 * written straight to the node, so nothing inside re-renders.
 */
export function InView({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        el.dataset.seen = ''
        io.disconnect()
      },
      { threshold: 0.35 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={ref} className={className} data-play="">
      {children}
    </div>
  )
}
