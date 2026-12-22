'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowUpRight, Pause, Play } from 'lucide-react'
import type { Track } from '@/components/about/recordings'
import { claimPlayback, releasePlayback } from '@/lib/now-playing'
import { playSound } from '@/lib/sound'

/** Tonearm angles on the board in about.css: parked, first groove, last groove. */
const ARM_REST = 4
const ARM_START = 35
const ARM_END = 54
/** One turn at 33⅓ rpm. */
const TURN_MS = 1800
/** How long the platter takes to reach speed, or stop. */
const SPIN_UP_MS = 900

function ToneArm({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 16 62" className={className} aria-hidden="true">
      <rect x="4.6" y="1" width="6.8" height="6" rx="1.4" fill="#2c2d31" />
      <circle cx="8" cy="10" r="4.6" fill="#8e9097" />
      <circle cx="8" cy="10" r="2.6" fill="#e4e6eb" />
      <path d="M8 10 V50" stroke="#d9dbe1" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M7.6 12 V49" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.35" />
      <rect x="6" y="49" width="4" height="9" rx="0.8" fill="#26272b" />
      <rect x="7.4" y="57" width="1.2" height="1.6" fill="#ff6a3d" />
    </svg>
  )
}

/**
 * A turntable that plays William's songs. Picking one lands the record, swings
 * the arm over and spins up; the arm then crosses the record as the song plays.
 */
export function RecordPlayer({ tracks }: { tracks: Track[] }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const spinRef = useRef<HTMLDivElement>(null)
  const angle = useRef(0)
  const speed = useRef(0)
  const armRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const track = tracks[index]

  // Turn the record, easing in and out of speed. The loop stops with it.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    let last = 0
    const step = (now: number) => {
      const dt = last ? Math.min(50, now - last) : 16
      last = now
      const change = dt / SPIN_UP_MS
      speed.current = Math.min(1, Math.max(0, speed.current + (playing ? change : -change)))
      angle.current = (angle.current + (dt / TURN_MS) * 360 * speed.current) % 360
      if (spinRef.current) spinRef.current.style.transform = `rotate(${angle.current}deg)`
      if (playing || speed.current > 0) raf = requestAnimationFrame(step)
    }
    if (playing || speed.current > 0) raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing])

  useEffect(() => () => releasePlayback('record'), [])

  const setArm = (deg: number) => armRef.current?.style.setProperty('--arm', `${deg}deg`)

  const start = (audio: HTMLAudioElement) => {
    setFailed(false)
    claimPlayback('record', () => audio.pause())
    audio.play().catch((e: unknown) => {
      // Changing songs before one starts also rejects, and that isn't a failure.
      if (e instanceof DOMException && e.name === 'AbortError') return
      releasePlayback('record')
      setFailed(true)
    })
  }

  const pick = (i: number) => {
    const audio = audioRef.current
    if (!audio) return
    if (i === index && !audio.paused) {
      audio.pause()
      return
    }
    playSound('card')
    if (i !== index || !audio.src) {
      setIndex(i)
      audio.src = tracks[i].src
    }
    start(audio)
  }

  return (
    <div className="mx-auto grid w-full max-w-5xl items-center gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12">
      <audio
        ref={audioRef}
        preload="none"
        onPlay={(e) => {
          setPlaying(true)
          const { currentTime, duration } = e.currentTarget
          setArm(ARM_START + (duration ? currentTime / duration : 0) * (ARM_END - ARM_START))
        }}
        onTimeUpdate={(e) => {
          const { currentTime, duration, paused } = e.currentTarget
          if (!paused && duration) setArm(ARM_START + (currentTime / duration) * (ARM_END - ARM_START))
        }}
        onPause={() => {
          setPlaying(false)
          setArm(ARM_REST)
          releasePlayback('record')
        }}
        onEnded={() => {
          if (index < tracks.length - 1) pick(index + 1)
        }}
      />

      <div className="deck w-full">
        <div className="deck-view">
          <div className="deck-board">
            <div className="deck-top" />
            <div className="deck-front" />
            <div className="deck-platter" />
            <div key={index} className="deck-disc">
              <div ref={spinRef} className="deck-spin">
                <div className="deck-label">
                  {/* eslint-disable-next-line @next/next/no-img-element -- remote art, already the right size */}
                  <img src={track.art} alt="" loading="lazy" className="size-full object-cover" />
                </div>
              </div>
              <div className="deck-shine" />
            </div>
            <div ref={armRef} className="deck-pivot" style={{ '--arm': `${ARM_REST}deg` } as CSSProperties}>
              <ToneArm className="deck-arm-shadow" />
              <ToneArm className="deck-arm" />
            </div>
          </div>
        </div>
      </div>

      <div className="min-w-0">
        <div className="mb-4 flex items-center gap-4">
          <button
            type="button"
            onClick={() => pick(index)}
            aria-label={playing ? `Pause ${track.title}` : `Play ${track.title}`}
            className="grid size-13 shrink-0 place-items-center rounded-full bg-white text-black transition-transform duration-300 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-4 focus-visible:ring-offset-black"
          >
            {playing ? <Pause size={20} fill="currentColor" aria-hidden="true" /> : <Play size={20} fill="currentColor" className="ml-0.5" aria-hidden="true" />}
          </button>
          <div className="min-w-0" aria-live="polite">
            <p className="truncate text-lg font-semibold tracking-tight text-white">{track.title}</p>
            <p className="truncate text-sm text-white/55">{failed ? "Couldn't play this one here. Try it on Apple Music." : track.artist}</p>
          </div>
        </div>

        <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.03]">
          {tracks.map((t, i) => {
            const current = i === index
            return (
              <li key={t.href} className={`flex items-center transition-colors ${current ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'}`}>
                <button
                  type="button"
                  aria-pressed={current && playing}
                  aria-label={`${t.title} by ${t.artist}`}
                  onClick={() => pick(i)}
                  className="flex min-w-0 flex-1 items-center gap-3 p-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- remote art, already the right size */}
                  <img src={t.art} alt="" loading="lazy" className="size-11 shrink-0 rounded-md object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-white">{t.title}</span>
                    <span className="block truncate text-xs text-white/50">{t.artist}</span>
                  </span>
                  {current && playing && (
                    <span className="deck-bars flex h-4 items-end gap-0.5" aria-hidden="true">
                      {[0, 260, 120].map((d) => (
                        <span key={d} className="h-full w-0.5 rounded-full bg-white" style={{ animationDelay: `-${d}ms` }} />
                      ))}
                    </span>
                  )}
                </button>
                <a
                  href={t.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${t.title} on Apple Music, opens in a new tab`}
                  className="grid size-11 shrink-0 place-items-center text-white/45 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60"
                >
                  <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
