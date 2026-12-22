'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { previewOf, videoOf, type Project } from '@/lib/projects'

/**
 * The product in use, in a browser frame. Loops silently while it's on screen.
 * The still is the video's first frame, so nothing jumps when it starts. With
 * reduced motion it waits for the play button.
 *
 * The file is fetched whole and played from memory. Cloudflare's static files
 * ignore Range requests, and Safari won't play a video served without them.
 */
export function ProjectVideo({ project, host }: { project: Project; host: string }) {
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  /** Set once someone presses the button, so scrolling doesn't undo their choice. */
  const paused = useRef(false)
  const visible = useRef(false)
  const file = useRef<Promise<string> | null>(null)
  const src = videoOf(project)

  const play = useCallback(async () => {
    file.current ??= fetch(src)
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(`${src}: ${res.status}`))))
      .then((blob) => URL.createObjectURL(blob))
    try {
      const url = await file.current
      const el = video.current
      // Paused, scrolled away or closed while it was loading.
      if (!el || paused.current || !visible.current) return
      if (!el.src) el.src = url
      await el.play()
    } catch {
      // Offline, or the browser refused to autoplay (low power mode). The still stays, with its play button.
      if (!video.current?.src) file.current = null
    }
  }, [src])

  useEffect(
    () => () => {
      file.current?.then(URL.revokeObjectURL, () => {})
      file.current = null
    },
    [],
  )

  useEffect(() => {
    const el = video.current
    if (!el) return
    paused.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const io = new IntersectionObserver(
      ([entry]) => {
        visible.current = entry.isIntersecting
        if (entry.isIntersecting && !paused.current) play()
        else el.pause()
      },
      { threshold: 0.35 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [play])

  const toggle = () => {
    const el = video.current
    if (!el) return
    paused.current = !el.paused
    if (el.paused) {
      visible.current = true
      play()
    } else el.pause()
  }

  return (
    <div className="overflow-hidden rounded-xl border border-white/15 bg-[#17171b] shadow-[0_50px_100px_-30px_rgba(0,0,0,0.9)] sm:rounded-2xl">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-1 sm:px-4 sm:py-1.5">
        {[0, 1, 2].map((dot) => (
          <span key={dot} aria-hidden className="size-2 rounded-full bg-white/20 sm:size-2.5" />
        ))}
        <span className="mx-auto truncate rounded-full bg-black/40 px-4 py-0.5 text-[11px] text-white/60">{host}</span>
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? 'Pause video' : 'Play video'}
          className="-my-1 -mr-2 grid size-9 place-items-center rounded-full text-white/60 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
        </button>
      </div>
      <video
        ref={video}
        poster={previewOf(project)}
        width={1280}
        height={620}
        muted
        loop
        playsInline
        preload="none"
        aria-label={project.videoAlt}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="block h-auto w-full"
      />
    </div>
  )
}
