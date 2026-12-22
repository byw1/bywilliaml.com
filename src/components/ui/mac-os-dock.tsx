'use client'

import { useCallback, useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/sound'

export interface DockApp {
  id: string
  name: string
  icon: ReactNode
  /** Renders the icon as a real link that opens in a new tab. */
  href?: string
}

interface MacOSDockProps {
  apps: DockApp[]
  /** Called for apps without an href. */
  onAppClick?: (appId: string) => void
  className?: string
}

const ICON = 50
const GAP = 4
const PADDING = 8
const MAX_SCALE = 1.7
/** Width of the magnified area around the pointer, in px. */
const REACH = 240
/** Higher settles faster. Applied against real elapsed time, so 60 and 120 Hz screens match. */
const SPEED = 16

const restX = (index: number) => index * (ICON + GAP)
const restWidth = (count: number) => count * (ICON + GAP) - GAP

/** Cosine falloff: full size under the pointer, resting size at the edge of its reach. */
function magnify(distance: number) {
  const d = Math.abs(distance)
  if (d >= REACH / 2) return 1
  return 1 + ((1 + Math.cos((d / (REACH / 2)) * Math.PI)) / 2) * (MAX_SCALE - 1)
}

/**
 * A macOS-style dock. The magnification is written straight to the DOM from one
 * animation frame loop, so moving the pointer never re-renders React, and the
 * loop stops as soon as the icons settle. Focusing an icon with the keyboard
 * magnifies it the same way. Touch and reduced motion keep the dock still.
 */
export default function MacOSDock({ apps, onAppClick, className }: MacOSDockProps) {
  const dockRef = useRef<HTMLElement>(null)
  const itemRefs = useRef<(HTMLElement | null)[]>([])
  const scales = useRef<number[]>([])
  /** Pointer position along the resting dock, or null when nothing is hovered. */
  const pointer = useRef<number | null>(null)
  const frame = useRef<number | null>(null)
  const last = useRef(0)
  const count = apps.length

  const start = useCallback(() => {
    if (frame.current !== null) return
    last.current = performance.now()

    const tick = (now: number) => {
      const blend = 1 - Math.exp((-SPEED * Math.min(50, now - last.current)) / 1000)
      last.current = now
      let settled = true
      let x = 0
      for (let i = 0; i < count; i++) {
        const target = pointer.current === null ? 1 : magnify(restX(i) + ICON / 2 - pointer.current)
        const current = scales.current[i] ?? 1
        let next = current + (target - current) * blend
        if (Math.abs(target - next) < 0.002) next = target
        else settled = false
        scales.current[i] = next

        const el = itemRefs.current[i]
        if (el) {
          el.style.transform = `translateX(${x.toFixed(2)}px) scale(${next.toFixed(4)})`
          el.style.setProperty('--scale', next.toFixed(4))
          el.style.zIndex = String(Math.round(next * 10))
        }
        x += ICON * next + GAP
      }
      if (dockRef.current) dockRef.current.style.width = `${(x - GAP + PADDING * 2 + 2).toFixed(2)}px`
      frame.current = settled ? null : requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }, [count])

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      frame.current = null
    },
    [],
  )

  const aim = (position: number | null) => {
    if (position !== null && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    pointer.current = position
    start()
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return
    const r = e.currentTarget.getBoundingClientRect()
    // The dock grows from its middle, so measure from there: that point never moves.
    aim(e.clientX - (r.left + r.width / 2) + restWidth(count) / 2)
  }

  const press = (e: React.MouseEvent<HTMLElement>, app: DockApp) => {
    playSound('click')
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      e.currentTarget.firstElementChild?.animate(
        [{ transform: 'none' }, { transform: 'translateY(-9px)' }, { transform: 'none' }],
        { duration: 380, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)' },
      )
    }
    if (!app.href) onAppClick?.(app.id)
  }

  return (
    <nav
      ref={dockRef}
      aria-label="Social links"
      onPointerMove={onPointerMove}
      onPointerLeave={() => aim(null)}
      className={cn('rounded-[20px] border border-white/15 bg-[rgba(45,45,45,0.75)] backdrop-blur-md', className)}
      style={{
        width: restWidth(count) + PADDING * 2 + 2,
        padding: PADDING,
        boxShadow:
          '0 5px 20px rgba(0,0,0,0.4), 0 2px 10px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.15), inset 0 -1px 0 rgba(0,0,0,0.2)',
      }}
    >
      <div className="relative" style={{ height: ICON }}>
        {apps.map((app, i) => {
          const shared = {
            className:
              'group/dock absolute bottom-0 left-0 block origin-bottom-left cursor-pointer rounded-[22%] outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black',
            style: { width: ICON, height: ICON, transform: `translateX(${restX(i)}px)` },
            onClick: (e: React.MouseEvent<HTMLElement>) => press(e, app),
            onFocus: (e: React.FocusEvent<HTMLElement>) => {
              if (e.currentTarget.matches(':focus-visible')) aim(restX(i) + ICON / 2)
            },
            onBlur: () => aim(null),
          }
          const inner = (
            <>
              <span className="block size-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)]">{app.icon}</span>
              <span
                aria-hidden
                className="pointer-events-none absolute bottom-full left-1/2 mb-2 origin-bottom whitespace-nowrap rounded-md border border-white/10 bg-[#1c1c1f] px-2 py-1 text-xs text-white opacity-0 transition-opacity duration-200 group-focus-visible/dock:opacity-100 [@media(hover:hover)]:group-hover/dock:opacity-100"
                style={{ transform: 'translateX(-50%) scale(calc(1 / var(--scale, 1)))' }}
              >
                {app.name}
              </span>
            </>
          )
          return app.href ? (
            <a
              key={app.id}
              ref={(el) => {
                itemRefs.current[i] = el
              }}
              href={app.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${app.name} (opens in a new tab)`}
              {...shared}
            >
              {inner}
            </a>
          ) : (
            <button
              key={app.id}
              ref={(el) => {
                itemRefs.current[i] = el
              }}
              type="button"
              aria-label={app.name}
              {...shared}
            >
              {inner}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
