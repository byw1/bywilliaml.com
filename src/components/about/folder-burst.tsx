'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import Image from 'next/image'
import type { FolderItem } from '@/components/ui/animated-folder'
import { playSound } from '@/lib/sound'

interface FolderBurstProps {
  index: number
  label: string
  items: FolderItem[]
  /** Width / height of each cover. */
  shape: number
  /** False sends the covers home, then calls onGone. */
  active: boolean
  areaRef: RefObject<HTMLElement | null>
  getMouth: (index: number) => DOMRect | null
  onGone: (index: number) => void
}

/** One cover's physics. x and y are its center, relative to the section. */
interface Body {
  x: number
  y: number
  r: number
  s: number
  vx: number
  vy: number
  vr: number
  vs: number
  tx: number
  ty: number
  tr: number
  ts: number
  /** Seconds until it launches. */
  wait: number
  mode: 'spring' | 'free' | 'held'
}

/** Side of a square cover; other shapes keep the same area. */
const COVER = 118
const COVER_PHONE = 92
const STIFFNESS = 120
const DAMPING = 13.5
/** How far above the section covers may go. */
const HEADROOM = 40
const GATHER_MS = 520

/**
 * The covers thrown out of one folder. Positions live in plain objects and are
 * written straight to the nodes; the loop stops as soon as everything settles.
 */
export function FolderBurst({ index, label, items, shape, active, areaRef, getMouth, onGone }: FolderBurstProps) {
  const nodes = useRef<(HTMLDivElement | null)[]>([])
  const bodies = useRef<Body[]>([])
  const wake = useRef<() => void>(() => {})
  const top = useRef(items.length)
  const reduced = useRef(false)

  // Only ever mounted by a tap, so there's a window to ask.
  const [side] = useState(() => (window.innerWidth < 640 ? COVER_PHONE : COVER))
  const h = side / Math.sqrt(shape)
  const w = h * shape

  const bounds = () => {
    const area = areaRef.current
    const width = area?.clientWidth ?? 0
    const height = area?.clientHeight ?? 0
    return { left: w / 2, right: width - w / 2, top: h / 2 - HEADROOM, bottom: height - h / 2 }
  }

  // The loop.
  useEffect(() => {
    let raf = 0
    let last = 0

    const draw = (b: Body, el: HTMLDivElement | null) => {
      if (el) el.style.transform = `translate3d(${b.x - w / 2}px, ${b.y - h / 2}px, 0) rotate(${b.r}deg) scale(${b.s})`
    }

    const step = (now: number) => {
      const dt = last ? Math.min(0.032, (now - last) / 1000) : 0.016
      last = now
      const box = bounds()
      let moving = false

      bodies.current.forEach((b, i) => {
        if (b.wait > 0) {
          b.wait -= dt
          moving = true
          draw(b, nodes.current[i])
          return
        }
        if (reduced.current && b.mode === 'spring') {
          Object.assign(b, { x: b.tx, y: b.ty, r: b.tr, s: b.ts, vx: 0, vy: 0, vr: 0, vs: 0 })
        } else if (b.mode !== 'held') {
          if (b.mode === 'spring') {
            b.vx += ((b.tx - b.x) * STIFFNESS - b.vx * DAMPING) * dt
            b.vy += ((b.ty - b.y) * STIFFNESS - b.vy * DAMPING) * dt
          } else {
            // Tossed: slide to a stop, bouncing off the section's edges.
            const drag = Math.exp(-3.2 * dt)
            b.vx *= drag
            b.vy *= drag
            if ((b.x < box.left && b.vx < 0) || (b.x > box.right && b.vx > 0)) b.vx *= -0.55
            if ((b.y < box.top && b.vy < 0) || (b.y > box.bottom && b.vy > 0)) b.vy *= -0.55
          }
          b.x += b.vx * dt
          b.y += b.vy * dt
          if (b.mode === 'free') {
            b.x = Math.min(box.right, Math.max(box.left, b.x))
            b.y = Math.min(box.bottom, Math.max(box.top, b.y))
          }
        }
        // Held or flying, a cover leans into its motion and grows when lifted.
        const lean = b.mode === 'spring' ? b.tr : b.tr + Math.max(-22, Math.min(22, b.vx * 0.02))
        if (!reduced.current) {
          b.vr += ((lean - b.r) * STIFFNESS - b.vr * DAMPING) * dt
          b.r += b.vr * dt
          b.vs += ((b.ts - b.s) * STIFFNESS * 1.5 - b.vs * DAMPING) * dt
          b.s += b.vs * dt
        }
        draw(b, nodes.current[i])

        const speed = Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vr) + Math.abs(b.vs) * 100
        const off =
          Math.abs(lean - b.r) + Math.abs(b.ts - b.s) * 100 + (b.mode === 'spring' ? Math.abs(b.tx - b.x) + Math.abs(b.ty - b.y) : 0)
        if (!reduced.current && speed + off > 1.5) moving = true
      })

      if (moving) raf = requestAnimationFrame(step)
      else {
        raf = 0
        last = 0
      }
    }

    wake.current = () => {
      if (!raf) raf = requestAnimationFrame(step)
    }
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reads live refs; the cover size never changes for a mounted burst
  }, [])

  // Burst out, or gather back in.
  useEffect(() => {
    const area = areaRef.current?.getBoundingClientRect()
    const mouth = getMouth(index)
    if (!area || !mouth) return
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const mx = mouth.left - area.left + mouth.width / 2
    const my = mouth.top - area.top + mouth.height * 0.25
    const n = items.length

    if (active) {
      const box = bounds()
      const outer = n > 5 ? n - 3 : n
      // Aim the fan so it fits the section, even from a folder at the edge.
      const reach = Math.min(outer > 3 ? 250 : 165, (box.right - box.left) / 2)
      const cx = Math.min(box.right - reach, Math.max(box.left + reach, mx))
      bodies.current = items.map((_, i) => {
        const inner = i >= outer
        const ring = inner ? n - outer : outer
        const at = inner ? i - outer : i
        const t = ring > 1 ? (at / (ring - 1)) * 2 - 1 : 0
        const spread = inner ? 0.62 : 1
        const lift = inner ? 62 : 178
        const from = bodies.current[i]
        return {
          x: from?.x ?? mx,
          y: from?.y ?? my,
          r: from?.r ?? 0,
          s: from?.s ?? 0.45,
          vx: t * 500,
          vy: -900,
          vr: t * 260,
          vs: 0,
          tx: Math.min(box.right, Math.max(box.left, cx + t * reach * spread)),
          ty: Math.min(box.bottom, Math.max(box.top, my - lift * (1 - t * t * 0.32))),
          tr: t * 13,
          ts: 1,
          wait: reduced.current ? 0 : i * 0.045,
          mode: 'spring',
        }
      })
      wake.current()
      return
    }

    bodies.current.forEach((b, i) => {
      Object.assign(b, { tx: mx, ty: my, tr: 0, ts: 0.3, mode: 'spring', wait: reduced.current ? 0 : i * 0.025 })
      const el = nodes.current[i]
      if (el) {
        el.style.pointerEvents = 'none'
        el.style.opacity = '0'
      }
    })
    wake.current()
    const timer = setTimeout(() => onGone(index), reduced.current ? 0 : GATHER_MS)
    const els = nodes.current
    return () => {
      clearTimeout(timer)
      // Reopened before the covers got home.
      els.forEach((el) => {
        if (!el) return
        el.style.pointerEvents = ''
        el.style.opacity = '1'
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs only when the folder opens or closes
  }, [active])

  const grab = (i: number) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const b = bodies.current[i]
    const area = areaRef.current
    if (!b || !area) return
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    el.style.zIndex = `${++top.current}`
    playSound('card')

    const origin = area.getBoundingClientRect()
    const dx = b.x - (e.clientX - origin.left)
    const dy = b.y - (e.clientY - origin.top)
    let lastT = performance.now()
    b.mode = 'held'
    b.wait = 0
    b.vx = 0
    b.vy = 0
    b.ts = 1.12
    wake.current()

    const move = (ev: PointerEvent) => {
      const box = bounds()
      const now = performance.now()
      const dt = Math.max(0.004, (now - lastT) / 1000)
      lastT = now
      const nx = Math.min(box.right, Math.max(box.left, ev.clientX - origin.left + dx))
      const ny = Math.min(box.bottom, Math.max(box.top, ev.clientY - origin.top + dy))
      b.vx = b.vx * 0.6 + ((nx - b.x) / dt) * 0.4
      b.vy = b.vy * 0.6 + ((ny - b.y) / dt) * 0.4
      b.x = nx
      b.y = ny
      wake.current()
    }
    const drop = () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', drop)
      el.removeEventListener('pointercancel', drop)
      // The folder closed mid-drag: the cover is already on its way home.
      if (b.mode !== 'held') return
      // A pause before letting go means "put it here", not "throw it".
      if (reduced.current || performance.now() - lastT > 80) {
        b.vx = 0
        b.vy = 0
      }
      b.mode = 'free'
      b.ts = 1
      wake.current()
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', drop)
    el.addEventListener('pointercancel', drop)
  }

  return (
    <div role="group" aria-label={label} className="pointer-events-none absolute inset-0 z-50">
      {items.map((item, i) => (
        <div
          key={item.id}
          ref={(el) => {
            nodes.current[i] = el
          }}
          className="burst-cover"
          style={{ width: w, height: h, zIndex: i, background: item.color, transition: 'opacity 0.25s ease 0.24s' }}
          onPointerDown={grab(i)}
        >
          {item.image && (
            <Image src={item.image} alt={item.title} fill sizes="140px" className="pointer-events-none object-cover" draggable={false} />
          )}
        </div>
      ))}
    </div>
  )
}
