"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import type { RootState } from "@react-three/fiber"
import { ArrowUpRight } from "lucide-react"
import { playSound } from "@/lib/sound"
import { RoomBoundary } from "./error-boundary"
import { openOverlay, STAGE_BACKGROUND } from "./flight"
import type { Phase } from "./la-sky"
import type { Flight } from "./room-diorama"
import { useLaLook, useMinute } from "./use-la-time"
import { hasWebGL } from "./use-webgl"
import { useReducedMotion } from "./use-reduced-motion"

// three.js is most of this page's weight and the card can be on screen from the
// start, so it waits until the page has finished loading and gone quiet, or
// until the visitor reaches for the card.
const RoomDiorama = dynamic(() => import("./room-diorama"), { ssr: false })

const QUIET_MS = 2500

function whenQuiet(run: () => void) {
  let timer = 0
  let idle = 0
  const start = () => {
    timer = window.setTimeout(() => {
      // Safari has no requestIdleCallback; the wait alone will do there.
      if (typeof requestIdleCallback === "function") idle = requestIdleCallback(run, { timeout: 3000 })
      else run()
    }, QUIET_MS)
  }
  if (document.readyState === "complete") start()
  else window.addEventListener("load", start, { once: true })
  return () => {
    window.removeEventListener("load", start)
    clearTimeout(timer)
    if (idle) cancelIdleCallback(idle)
  }
}

/** A picture of the model, matching the frame the live one starts on. */
function Still({ phase, hidden }: { phase: Phase; hidden: boolean }) {
  return (
    <picture>
      <source media="(min-width: 640px)" srcSet={`/setup/mini-${phase}-wide.webp`} />
      <img
        src={`/setup/mini-${phase}-tall.webp`}
        alt=""
        loading="lazy"
        decoding="async"
        className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ${hidden ? "opacity-0" : "opacity-100"}`}
      />
    </picture>
  )
}

/**
 * The About page's doorway into /setup: a miniature of the room that sways and
 * leans toward the pointer. Clicking it flies the camera inside while the card
 * grows to fill the window, and /setup takes over from the last frame.
 */
export function RoomPortal() {
  const ref = useRef<HTMLAnchorElement>(null)
  const slot = useRef<HTMLDivElement>(null)
  const pointer = useRef({ x: 0, y: 0 })
  const store = useRef<RootState | null>(null)
  const flight = useRef<Flight | null>(null)
  const router = useRouter()
  const reduced = useReducedMotion()
  const clock = useMinute()
  const { look, phase } = useLaLook()

  const [host, setHost] = useState<HTMLDivElement | null>(null)
  const [visible, setVisible] = useState(false)
  const [wanted, setWanted] = useState(false)
  const [ready, setReady] = useState(false)
  const [hover, setHover] = useState(false)
  const [flying, setFlying] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!visible || wanted || reduced) return
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
    if (connection?.saveData || !hasWebGL()) return
    return whenQuiet(() => setWanted(true))
  }, [visible, wanted, reduced])

  // The live room sits in an element of its own, so the flight can lift it out
  // of the card without restarting it.
  useEffect(() => {
    if (!wanted || !slot.current) return
    const el = document.createElement("div")
    el.style.cssText = "position:absolute;inset:0"
    slot.current.append(el)
    setHost(el)
    return () => el.remove()
  }, [wanted])

  const onReady = useCallback(() => setReady(true), [])

  const onMove = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    pointer.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 }
  }

  /** Only runs for plain clicks; new-tab clicks keep their normal behaviour. */
  const onNavigate = (e: { preventDefault: () => void }) => {
    const root = store.current
    if (flying) return e.preventDefault()
    if (!ready || !host || !root || reduced) return
    e.preventDefault()
    void import("./desk-scene")
    playSound("whoosh")

    const card = ref.current!.getBoundingClientRect()
    const overlay = openOverlay(card, () => router.push("/setup"))
    overlay.append(host)
    flight.current = { card, onLanded: () => router.push("/setup") }
    setFlying(true)
    root.get().setSize(window.innerWidth, window.innerHeight)
    root.get().invalidate()
  }

  return (
    <Link
      ref={ref}
      href="/setup"
      data-no-turn={ready && !reduced ? "" : undefined}
      aria-label="Explore my setup in 3D"
      onNavigate={onNavigate}
      onPointerEnter={(e) => {
        if (reduced || !hasWebGL()) return
        setWanted(true)
        if (e.pointerType === "mouse") setHover(true)
      }}
      onPointerLeave={() => setHover(false)}
      onPointerMove={onMove}
      onFocus={(e) => {
        if (reduced || !hasWebGL() || !e.currentTarget.matches(":focus-visible")) return
        setWanted(true)
        setHover(true)
      }}
      onBlur={() => setHover(false)}
      className="group relative block w-full overflow-hidden rounded-[28px] border border-white/[0.08] outline-none transition-colors duration-500 hover:border-violet-400/30 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-4 focus-visible:ring-offset-black"
      style={{ background: STAGE_BACKGROUND }}
    >
      <div
        aria-hidden
        className="absolute left-1/2 top-[45%] size-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-600/20 opacity-60 blur-3xl transition-opacity duration-700 group-hover:opacity-100"
      />
      <div ref={slot} className="relative aspect-[4/5] w-full sm:aspect-[16/11]">
        {/* the page is static, so which picture to show is only known in the browser */}
        {clock !== null && <Still phase={phase} hidden={ready} />}
        {host &&
          createPortal(
            <RoomBoundary fallback={null}>
              <div className={`absolute inset-0 transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}>
                <RoomDiorama look={look} hover={hover} visible={visible || flying} pointer={pointer} flightRef={flight} storeRef={store} onReady={onReady} />
              </div>
            </RoomBoundary>,
            host,
          )}
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-5 pt-16 sm:p-7 sm:pt-20"
      >
        <div>
          <p className="text-[11px] uppercase tracking-[0.25em] text-violet-300/80">explore in 3D</p>
          <h3 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">My Setup</h3>
          <p className="mt-1 text-sm text-white/55">step inside — the desk, the gear, and what i&apos;d tell you to buy.</p>
        </div>
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-black transition-transform duration-500 group-hover:-rotate-45 group-hover:scale-110 motion-reduce:transform-none motion-reduce:transition-none">
          <ArrowUpRight className="size-5" aria-hidden />
        </span>
      </div>
    </Link>
  )
}
