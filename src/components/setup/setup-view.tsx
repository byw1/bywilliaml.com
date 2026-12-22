"use client"

import dynamic from "next/dynamic"
import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowUpRight, Hand, Moon, Sun, Sunrise, Sunset } from "lucide-react"
import { GEAR, type GearId } from "@/app/setup/gear"
import { playSound } from "@/lib/sound"
import type { StageKey } from "./desk-scene"
import { RoomBoundary } from "./error-boundary"
import { STAGE_BACKGROUND } from "./flight"
import { laClock, PHASES, type Phase } from "./la-sky"
import { useLaLook, useMinute } from "./use-la-time"
import { useWebGL } from "./use-webgl"
import { useReducedMotion } from "./use-reduced-motion"

// The 3-D room is the only heavy thing on the page; it loads after first paint
// and never on the server.
const DeskScene = dynamic(() => import("./desk-scene"), { ssr: false })

const TIMES: (Phase | null)[] = [null, ...PHASES]
const TIME_ICON = { morning: Sunrise, day: Sun, sunset: Sunset, night: Moon }

const STAGE_KEYS: Record<string, StageKey> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  "+": "in",
  "=": "in",
  "-": "out",
  _: "out",
}

/** What visitors without WebGL see: the same room, as a picture. */
function RoomPicture({ phase }: { phase: Phase }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already compressed, and only a fallback
    <img src={`/setup/mini-${phase}-wide.webp`} alt="My desk: two monitors, a laptop, keyboard, mic, speakers and chair" className="absolute inset-0 size-full object-contain" />
  )
}

/**
 * What the 3D room opens on, until it has drawn itself. The camera sees the
 * same height at every width, so the middle of one picture fits them all. Take
 * new pictures if the room, its light or the camera's start changes.
 */
function RoomStill({ phase, hidden }: { phase: Phase; hidden: boolean }) {
  return (
    <picture>
      <source media="(min-width: 640px)" srcSet={`/setup/room-${phase}-wide.webp`} />
      <img
        src={`/setup/room-${phase}-tall.webp`}
        alt=""
        fetchPriority="high"
        className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${hidden ? "opacity-0 delay-500" : ""}`}
      />
    </picture>
  )
}

/** Shows LA's time, and steps through the other times of day when pressed. */
function TimeOfDay({ preview, phase, onChange }: { preview: Phase | null; phase: Phase; onChange: (p: Phase | null) => void }) {
  const minute = useMinute()
  if (minute === null) return null
  const Icon = TIME_ICON[phase]
  const next = TIMES[(TIMES.indexOf(preview) + 1) % TIMES.length]
  const label = preview ? `${preview} in LA` : `${laClock(new Date(minute * 60_000))} in LA`
  return (
    <button
      type="button"
      onClick={() => {
        playSound("click")
        onChange(next)
      }}
      title="change the time of day"
      aria-label={`Room lighting: ${label}. Switch to ${next ?? "live LA time"}.`}
      className="absolute right-4 top-4 z-30 flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3 py-2 text-[11px] tabular-nums text-white/80 outline-none backdrop-blur-md transition-colors hover:bg-black/75 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70"
    >
      <Icon className="size-3.5" aria-hidden />
      {label}
    </button>
  )
}

export function SetupView() {
  const [active, setActive] = useState<GearId | null>(null)
  const [preview, setPreview] = useState<Phase | null>(null)
  const [ready, setReady] = useState(false)
  const [visible, setVisible] = useState(true)
  const cardRefs = useRef<Partial<Record<GearId, HTMLLIElement | null>>>({})
  const stage = useRef<HTMLDivElement>(null)
  const keysRef = useRef<((key: StageKey) => void) | null>(null)
  const still = useReducedMotion()
  const webgl = useWebGL()
  const { look, phase } = useLaLook(preview)
  // The page is static, so which picture to show is only known in the browser.
  const inBrowser = useMinute() !== null

  // Picking something in the room scrolls its card into view, but only on wide
  // screens where the list sits beside the room rather than under it.
  useEffect(() => {
    if (!active || window.innerWidth < 1024) return
    cardRefs.current[active]?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "nearest" })
  }, [active, still])

  // Nothing in the room moves while it's scrolled away.
  useEffect(() => {
    if (!stage.current) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
    io.observe(stage.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setActive(null)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const pick = useCallback((id: GearId | null) => {
    if (id) playSound(id === "keyboard" || id === "streamdeck" ? "key" : id === "chair" ? "whoosh" : "click")
    setActive(id)
  }, [])
  const onReady = useCallback(() => setReady(true), [])

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
      <div
        ref={stage}
        data-stage
        className="relative h-[56vh] min-h-[360px] overflow-hidden rounded-[28px] border border-white/[0.08] lg:sticky lg:top-6 lg:h-[calc(100dvh-3rem)] lg:self-start"
        style={{ background: STAGE_BACKGROUND }}
      >
        <div
          role="application"
          tabIndex={0}
          aria-label="My desk in 3D. Arrow keys look around, plus and minus zoom, Escape goes back to the whole room."
          onKeyDown={(e) => {
            const key = STAGE_KEYS[e.key]
            if (!key || e.metaKey || e.ctrlKey || e.altKey) return
            e.preventDefault()
            keysRef.current?.(key)
          }}
          className="absolute inset-0 rounded-[28px] outline-none after:pointer-events-none after:absolute after:inset-0 after:z-30 after:rounded-[28px] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-white/70"
        >
          {webgl ? (
            <RoomBoundary fallback={<RoomPicture phase={phase} />}>
              {inBrowser && <RoomStill phase={phase} hidden={ready} />}
              <div className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${ready ? "opacity-100" : "opacity-0"}`}>
                <DeskScene active={active} onSelect={pick} look={look} still={still} visible={visible} keysRef={keysRef} onReady={onReady} />
              </div>
            </RoomBoundary>
          ) : (
            <RoomPicture phase={phase} />
          )}
        </div>
        <TimeOfDay preview={preview} phase={phase} onChange={setPreview} />
        <div className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/50 px-3 py-1.5 text-[11px] text-white/70 backdrop-blur-md">
          <Hand className="size-3.5" aria-hidden />
          drag to look around · tap a number
        </div>
      </div>

      <ol className="flex flex-col gap-3">
        {GEAR.map((item, i) => {
          const on = active === item.id
          return (
            <li
              key={item.id}
              ref={(el) => {
                cardRefs.current[item.id] = el
              }}
              className="reveal reveal-in"
              style={{ animation: `project-card-in 600ms cubic-bezier(0.22, 1, 0.36, 1) ${i * 60}ms both` }}
            >
              <div
                className={`group relative cursor-pointer overflow-hidden rounded-2xl border p-4 transition-all duration-500 focus-within:has-[:focus-visible]:ring-2 focus-within:has-[:focus-visible]:ring-white/60 motion-reduce:transition-none ${
                  on
                    ? "border-violet-400/40 bg-violet-500/[0.08] shadow-[0_0_40px_rgba(139,92,246,0.15)]"
                    : "border-white/[0.07] bg-white/[0.03] hover:border-white/15 hover:bg-white/[0.05]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-semibold tabular-nums transition-colors duration-300 ${
                      on ? "bg-white text-black" : "bg-white/[0.07] text-white/60"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="min-w-0 font-medium text-white">
                        {/* the button's hit area is stretched over the whole card */}
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => pick(on ? null : item.id)}
                          className="block w-full cursor-pointer truncate text-left outline-none after:absolute after:inset-0"
                        >
                          {item.name}
                        </button>
                      </h3>
                      <span className="shrink-0 text-[10px] uppercase tracking-widest text-white/35">{item.category}</span>
                    </div>
                    <p className="text-xs text-white/45">{item.maker}</p>
                    <div
                      className={`grid transition-all duration-500 motion-reduce:transition-none ${on ? "mt-3 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 lg:mt-2 lg:grid-rows-[1fr] lg:opacity-100"}`}
                    >
                      <div className="overflow-hidden">
                        <p className="text-[11px] uppercase tracking-wider text-white/40">{item.spec}</p>
                        <p className="mt-1.5 text-sm leading-relaxed text-white/70">{item.note}</p>
                        {item.buyUrl && (
                          <a
                            href={item.buyUrl}
                            target="_blank"
                            rel="sponsored noopener noreferrer"
                            className="relative z-10 mt-3 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-black transition-transform hover:scale-105"
                          >
                            Buy <ArrowUpRight className="size-3.5" aria-hidden />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
