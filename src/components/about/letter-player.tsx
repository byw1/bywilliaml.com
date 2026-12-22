'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { Pause, Play } from 'lucide-react'
import type { Recording } from '@/components/about/recordings'
import { claimPlayback, releasePlayback } from '@/lib/now-playing'

interface LetterPlayerProps {
  recording: Recording
  /** The element holding the letter's .ink-word spans. */
  textRef: RefObject<HTMLElement | null>
  /** Called with how many words have been read, so the pen keeps up with the voice. */
  onSpoken: (count: number) => void
}

/** Where each word starts, as a share of the whole: longer words take longer, and punctuation pauses. */
function estimate(words: HTMLElement[]) {
  let total = 0
  const starts = words.map((w) => {
    const at = total
    const text = w.textContent ?? ''
    total += text.length + 1.5
    if (/[.!?]$/.test(text)) total += 7
    else if (/[,—:;]$/.test(text)) total += 3.5
    return at
  })
  return starts.map((s) => s / total)
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** A wax-seal play button. The word being read glows, and the pen writes ahead to meet it. */
export function LetterPlayer({ recording, textRef, onSpoken }: LetterPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const ringRef = useRef<SVGCircleElement>(null)
  const [playing, setPlaying] = useState(false)
  const [left, setLeft] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  // Follow the voice, only while it's playing.
  useEffect(() => {
    const audio = audioRef.current
    const text = textRef.current
    if (!playing || !audio || !text) return

    const words = Array.from(text.querySelectorAll<HTMLElement>('.ink-word'))
    const cues = recording.cues?.length === words.length ? recording.cues : null
    const shares = estimate(words)
    let raf = 0
    let lit = -1

    const step = () => {
      raf = requestAnimationFrame(step)
      const length = audio.duration
      if (!Number.isFinite(length)) return
      const now = audio.currentTime
      let i = -1
      while (i + 1 < words.length && (cues ? cues[i + 1] : shares[i + 1] * length) <= now) i++
      if (i !== lit) {
        words[lit]?.classList.remove('ink-said')
        words[i]?.classList.add('ink-said')
        lit = i
        onSpoken(i + 1)
      }
      if (ringRef.current) ringRef.current.style.strokeDashoffset = `${1 - now / length}`
      setLeft(clock(Math.max(0, length - now)))
    }
    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      words[lit]?.classList.remove('ink-said')
    }
  }, [playing, recording, textRef, onSpoken])

  useEffect(() => () => releasePlayback('letter'), [])

  const toggle = () => {
    const audio = audioRef.current
    if (!audio) return
    if (!audio.paused) {
      audio.pause()
      return
    }
    setFailed(false)
    claimPlayback('letter', () => audio.pause())
    audio.play().catch((e: unknown) => {
      // Pausing before it starts also rejects, and that isn't a failure.
      if (e instanceof DOMException && e.name === 'AbortError') return
      releasePlayback('letter')
      setFailed(true)
    })
  }

  return (
    <div className="mb-5 flex items-center gap-3">
      <audio
        ref={audioRef}
        src={recording.src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => {
          setPlaying(false)
          releasePlayback('letter')
        }}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Pause the reading' : 'Hear William read the letter'}
        className="group flex items-center gap-3 rounded-full pr-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7a1f16] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f1e2bd]"
      >
        <span className="wax-seal relative grid size-13 shrink-0 place-items-center text-[#f6d9c9] transition-transform duration-300 group-hover:scale-105 group-active:scale-95">
          <svg viewBox="0 0 52 52" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle
              ref={ringRef}
              cx="26"
              cy="26"
              r="18"
              fill="none"
              stroke="#f6d9c9"
              strokeOpacity="0.8"
              strokeWidth="2"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset="1"
            />
          </svg>
          {playing ? <Pause size={18} fill="currentColor" aria-hidden="true" /> : <Play size={18} fill="currentColor" className="ml-0.5" aria-hidden="true" />}
        </span>
        <span className="text-[22px] leading-none sm:text-2xl" aria-hidden="true">
          {playing ? `reading… ${left ?? ''}` : 'hear me read it'}
        </span>
      </button>
      <span role="status" className="text-lg leading-none">
        {failed && "that didn't play, try again"}
      </span>
    </div>
  )
}
