"use client"

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react"
import { useRouter } from "next/navigation"
import { playSound } from "@/lib/sound"
import type { IntroStage } from "@/components/ui/signature-intro"
import { cn } from "@/lib/utils"
import { Book, LEAVES, Shelf, type BookNote, type HomeBook } from "./book"
import styles from "./books.module.css"

/** Vertical distance between neighbouring books, in px. Wide enough that the
    books behind never touch the front one, even halfway through a move. */
const SPACING = 322
/** How far behind the front book its neighbours sit, in px. */
const DEPTH = 300
/** Wheel travel that counts as one push, in px. */
const WHEEL_STEP = 24
/** A pause this long, in ms, means the next wheel event is a new push. */
const WHEEL_REST = 160
/** The soonest a continued push can turn another book, in ms. */
const WHEEL_REPEAT = 420
/** Matches `perspective` on .scene and --w/--h/--t in books.module.css. */
const PERSPECTIVE = 1100
const BOOK = { w: 196, h: 240, t: 36 }
/** How far the light floats in front of the books, in px. */
const LIGHT_Z = 420
/** Height of the tile in panel.webp, so the wall can loop without a seam. */
const WALL_TILE = 512

const OPEN_MS = 1300
const CLOSE_MS = 1050

/** Which book the visitor left through, so coming back can close it. */
const LEFT_THROUGH = "home:left-through"

/** Signed distance from `index` to `position` on a loop of length n, in [-n/2, n/2). */
function loopDistance(index: number, position: number, n: number) {
  let d = (index - position) % n
  if (d < -n / 2) d += n
  if (d >= n / 2) d -= n
  return d
}

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Progress of a sub-animation that runs from `from` for `span` of the whole. */
const part = (p: number, from: number, span: number) => clamp((p - from) / span)
const rad = (deg: number) => (deg * Math.PI) / 180
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const easeOut = (t: number) => 1 - (1 - t) ** 3
/** Frame-rate independent approach of `a` towards `b`. */
const damp = (a: number, b: number, rate: number, dt: number) => mix(a, b, 1 - Math.exp(-rate * dt))

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

interface BookParts {
  el: HTMLElement
  shelf: HTMLElement
  cover: HTMLElement
  shadow: HTMLElement
  leaves: HTMLElement[]
}

function partsOf(el: HTMLElement, shelf: HTMLElement): BookParts {
  const one = (name: string) => el.querySelector<HTMLElement>(`[data-part=${name}]`)!
  return {
    el,
    shelf,
    cover: one("cover"),
    shadow: one("shadow"),
    leaves: Array.from(el.querySelectorAll<HTMLElement>("[data-part=leaf]")),
  }
}

interface Flight {
  index: number
  dir: 1 | -1
  ms: number
  /** Set on the flight's first frame, so a hidden tab doesn't eat the animation. */
  t0: number | null
  done?: () => void
}

export interface BookStackHandle {
  /** iOS only hands over tilt after a tap; call this from one. */
  startTilt: () => void
}

interface BookStackProps {
  books: HomeBook[]
  /** Labels stuck on covers, by book id. */
  notes?: Partial<Record<string, BookNote>>
  /** Where the intro is: the books fade in under the landing ink. */
  intro: IntroStage
  onFlying: (flying: boolean) => void
  ref?: Ref<BookStackHandle>
}

/** Specks adrift in the light. Fixed numbers, so server and browser agree. */
const SPECKS = Array.from({ length: 16 }, (_, i) => {
  const spread = (k: number) => (i * k) % 1
  return {
    left: `${(8 + spread(0.618) * 84).toFixed(1)}%`,
    top: `${(18 + spread(0.381) * 70).toFixed(1)}%`,
    "--size": `${(1.5 + spread(0.27) * 2.2).toFixed(1)}px`,
    "--sway": `${(spread(0.53) * 140 - 70).toFixed(0)}px`,
    "--rise": `${(-90 - spread(0.71) * 150).toFixed(0)}px`,
    animationDuration: `${(13 + spread(0.43) * 13).toFixed(1)}s`,
    animationDelay: `${(-spread(0.87) * 26).toFixed(1)}s`,
  } as React.CSSProperties
})
const Dust = () => SPECKS.map((style, i) => <span key={i} className={styles.speck} style={style} />)

/**
 * The homepage books as a bookcase that loops. `target`, measured in books, is where the
 * stack is headed: wheel, drag, keys and the dots all just move it, and one
 * spring chases it. A single frame loop turns that, the light and any opening
 * book into transforms and custom properties, then goes to sleep as soon as
 * nothing is moving.
 */
export function BookStack({ books, notes, intro, onFlying, ref }: BookStackProps) {
  const n = books.length
  const router = useRouter()
  const [active, setActive] = useState(0)

  const scene = useRef<HTMLDivElement>(null)
  const wall = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const dark = useRef<HTMLDivElement>(null)
  const veil = useRef<HTMLDivElement>(null)
  const covers = useRef<(HTMLDivElement | null)[]>([])
  const shelves = useRef<(HTMLDivElement | null)[]>([])
  const parts = useRef<BookParts[]>([])

  const sim = useRef({
    target: 0,
    pos: 0,
    vel: 0,
    flutter: 0,
    // Light position, -1..1 across the window. Rests up and to the left.
    lx: -0.45,
    ly: -0.55,
    toLx: -0.45,
    toLy: -0.55,
    // How far the phone is tipped, -1..1. The front book leans with it.
    tx: 0,
    ty: 0,
    toTx: 0,
    toTy: 0,
    hovered: -1,
    lift: books.map(() => 0),
    flight: null as Flight | null,
    active: 0,
    /** The scene's current scale, from the stylesheet's breakpoints. */
    fit: 1,
    raf: 0,
    last: 0,
  })

  const render = useCallback(
    (now: number, p: number) => {
      const s = sim.current
      const vw = window.innerWidth
      const vh = window.innerHeight
      const lightX = (s.lx * vw) / 2
      const lightY = (s.ly * vh) / 2
      const flying = s.flight?.index ?? -1

      if (dark.current) dark.current.style.transform = `translate3d(${lightX * 0.4}px, ${lightY * 0.4}px, 0)`
      if (panel.current) {
        // The wall is further away than the shelves, so it passes more slowly.
        const climb = -s.pos * SPACING * s.fit * 0.66
        panel.current.style.transform = `translate3d(0, ${(((climb % WALL_TILE) + WALL_TILE) % WALL_TILE).toFixed(2)}px, 0)`
      }
      if (wall.current) wall.current.style.opacity = flying >= 0 ? (1 - part(p, 0.3, 0.4)).toFixed(3) : ""

      // How big the page must get to cover the whole window.
      const cover = 1.12 * Math.max(vw / ((BOOK.w - 6) * s.fit), vh / ((BOOK.h - 12) * s.fit), 1.5)

      parts.current.forEach((b, i) => {
        const mine = i === flying
        const turn = mine ? easeInOut(part(p, 0, 0.42)) : 0
        const open = mine ? easeInOut(part(p, 0.04, 0.5)) : 0
        const fly = mine ? easeInOut(part(p, 0.42, 0.58)) : 0
        const away = !mine && flying >= 0 ? easeOut(part(p, 0, 0.4)) : 0

        const d = loopDistance(i, s.pos, n)
        const dist = Math.abs(d)
        const lift = s.lift[i]

        const scale = Math.exp(Math.log(cover) * fly)
        // Under perspective a plane at z looks P/(P-z) times bigger.
        const flyZ = PERSPECTIVE * (1 - 1 / scale)
        // An open book is twice as wide, so it slides over while it opens.
        const slide = turn * (1 - fly) * 52
        const slotY = d * SPACING * (1 + away * 0.7)
        // Eased, so a book glides out of the front spot instead of jerking.
        const back = Math.sin((Math.min(dist, 1) * Math.PI) / 2) ** 2
        const slotZ = -back * DEPTH - away * 260
        const near = (1 - back) * (1 - turn)
        const rx = (s.ly * 4 + s.ty * 10) * near
        const ry = mix(-22 + s.lx * 8 - lift * 9 - s.tx * 18 * near, 0, turn)
        const rz = s.tx * 3.5 * near

        // It tips on the edge it stands on, so its feet never sink into the
        // shelf: turn about the bottom, then raise it by what would dip under.
        const half = BOOK.h / 2
        const a = rad(rx)
        const e = rad(ry)
        const r = rad(rz)
        const depth = (Math.abs(Math.sin(e)) * BOOK.w + Math.cos(e) * BOOK.t) / 2
        const width = (Math.cos(e) * BOOK.w + Math.abs(Math.sin(e)) * BOOK.t) / 2
        const dip = depth * Math.abs(Math.sin(a)) + width * Math.abs(Math.sin(r))
        const x = slide + half * Math.cos(a) * Math.sin(r)
        const y = slotY + half * (1 - Math.cos(a) * Math.cos(r)) - dip - lift * 6
        const z = slotZ - half * Math.sin(a) + lift * 18 + flyZ

        b.el.style.setProperty(
          "--pose",
          `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateZ(${rz.toFixed(3)}deg) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`,
        )

        // Books fall into darkness as they leave the middle, and are fully dark
        // by the time the loop carries them from one end to the other.
        const fade = (dist < 1 ? 1 - back * 0.5 : clamp(0.5 - (dist - 1) * 1.1)) * (1 - away)
        // Not `visibility`: that would drop the book from the tab order.
        b.el.style.opacity = fade < 0.01 ? "0" : ""
        b.el.toggleAttribute("data-inside", fly > 0.12)

        // Lambert, per face: a face is as bright as it is turned to the light.
        const vx = lightX - x
        const vy = lightY - y
        const len = Math.hypot(vx, vy, LIGHT_Z)
        const lit = (nx: number, ny: number, nz: number, ambient: number, gain: number) =>
          ((ambient + gain * Math.max(0, (nx * vx + ny * vy + nz * LIGHT_Z) / len)) * fade).toFixed(3)
        const css = b.el.style
        css.setProperty("--fade", fade.toFixed(3))
        css.setProperty("--b-front", lit(Math.sin(e), -Math.cos(e) * Math.sin(a), Math.cos(e) * Math.cos(a), 0.6, 0.82))
        css.setProperty("--b-side", lit(Math.cos(e), Math.sin(e) * Math.sin(a), -Math.sin(e) * Math.cos(a), 0.55, 0.75))
        css.setProperty("--b-top", lit(0, -Math.cos(a), -Math.sin(a), 0.5, 0.75))
        css.setProperty("--b-bottom", lit(0, Math.cos(a), Math.sin(a), 0.5, 0.75))

        // Where the light's reflection sits on this cover, and how far the foil
        // has turned under it.
        css.setProperty("--hx", `${(50 + (vx * 0.42 * 100) / BOOK.w + ry * 0.8).toFixed(1)}%`)
        css.setProperty("--hy", `${(50 + (vy * 0.42 * 100) / BOOK.h - rx * 0.8).toFixed(1)}%`)
        css.setProperty("--fp", `${(50 + s.lx * 34 + s.ly * 14 + d * 55 + (ry + 22) * 1.4).toFixed(1)}%`)
        css.setProperty("--label", (easeOut(part(p, 0.3, 0.2)) * (mine ? 1 - part(p, 0.62, 0.2) : 0)).toFixed(3))

        // The plank stays in the slot while its book lifts, leans or leaves.
        // Seen from below, its front edge hides the book's feet; from above, the
        // book stands in front of it. At eye level neither overlaps.
        const shelf = b.shelf.style
        shelf.zIndex = slotY + half < 0 ? "2" : "0"
        shelf.setProperty("--at", `translate3d(0, ${(slotY + half + 1).toFixed(2)}px, ${slotZ.toFixed(2)}px)`)
        shelf.setProperty("--fade", fade.toFixed(3))
        shelf.setProperty("--shelf", (clamp(fade * 4) * (mine ? 1 - part(p, 0, 0.3) : 1)).toFixed(3))
        shelf.setProperty(
          "--contact",
          `translate3d(${(-vx * 0.05).toFixed(1)}px, 0, ${(-10 - Math.max(0, -vy) * 0.02).toFixed(1)}px) scale3d(${(1 + lift * 0.12).toFixed(3)}, 1, 1)`,
        )
        shelf.setProperty("--grounded", (clamp(fade * 4) * (1 - lift * 0.35) * (1 - open)).toFixed(3))
        shelf.setProperty("--swing", `rotateX(${(6 + clamp(s.vel * 5, -22, 22) * near).toFixed(2)}deg) rotateZ(${(-s.tx * 12 * near).toFixed(2)}deg)`)

        // The shadow is thrown away from the light, onto the dark behind.
        b.shadow.style.transform = `translate3d(${(-vx * 0.07).toFixed(1)}px, ${(-vy * 0.07 + 10).toFixed(1)}px, -40px)`
        b.shadow.style.opacity = (0.6 * (1 - fly)).toFixed(3)

        // Turning the stack lifts the cover and loose leaves of the front book
        // only; the ones behind stay shut.
        const gust = s.flutter * (1 - back) ** 2
        const air = gust * (1 - turn) + lift * 0.16
        const coverDeg = mix(air * 15, 176, open)
        b.cover.style.transform = `translateZ(${BOOK.t / 2}px) rotateY(${(-coverDeg).toFixed(2)}deg)`

        b.leaves.forEach((leaf, k) => {
          const flip = mine ? easeInOut(part(p, 0.12 + k * 0.035, 0.42)) : 0
          const wave = Math.sin(now / 42 - k * 0.85) * gust
          const closed = (air * 15 * (LEAVES - k)) / (LEAVES + 1) + wave * 2.6
          const deg = mix(Math.max(0, closed), 173 - k * 1.7, flip)
          const showing = fade >= 0.01 && deg > 0.25
          leaf.style.visibility = showing ? "visible" : "hidden"
          if (!showing) return
          // Paper trails behind the hand that turns it.
          const curl = Math.sin(flip * Math.PI) * 42 + wave * 7 + air * 5
          // Under the cover while closed, on top of its endpaper once turned.
          const sheet = mix(BOOK.t / 2 - 3 - k * 0.06, BOOK.t / 2 + 4 + k * 0.06, flip)
          leaf.style.transform = `translateZ(${sheet.toFixed(2)}px) rotateY(${(-deg).toFixed(2)}deg)`
          ;(leaf.children[1] as HTMLElement).style.transform = `rotateY(${curl.toFixed(2)}deg)`
          leaf.style.setProperty("--b-leaf", ((0.62 + 0.38 * Math.abs(Math.cos((deg * Math.PI) / 180))) * fade).toFixed(3))
        })
      })

      if (veil.current) veil.current.style.opacity = flying >= 0 ? part(p, 0.84, 0.14).toFixed(3) : "0"
    },
    [n],
  )

  const measure = useCallback(() => {
    if (scene.current) sim.current.fit = parseFloat(getComputedStyle(scene.current).getPropertyValue("--fit")) || 1
  }, [])

  // The frame loop. `wake` is safe to call from anywhere, any number of times.
  const frame = useRef<(now: number) => void>(() => {})
  const wake = useCallback(() => {
    const s = sim.current
    if (s.raf) return
    s.last = 0
    s.raf = requestAnimationFrame((t) => frame.current(t))
  }, [])

  // A layout effect, so the loop exists before the first frame is asked for.
  // Were that frame to run the empty placeholder, the stack would never wake.
  useLayoutEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)")
    frame.current = (now) => {
      const s = sim.current
      const dt = s.last ? Math.min(0.034, (now - s.last) / 1000) : 1 / 60
      s.last = now

      if (still.matches) {
        s.pos = s.target
        s.vel = s.flutter = 0
        s.lx = s.toLx
        s.ly = s.toLy
        s.tx = s.ty = s.toTx = s.toTy = 0
        s.lift.fill(0)
      } else {
        // Two half steps keep the spring stable on slow frames.
        for (let k = 0; k < 2; k++) {
          s.vel += ((s.target - s.pos) * 120 - s.vel * 21.5) * (dt / 2)
          s.pos += s.vel * (dt / 2)
        }
        const gust = clamp(Math.abs(s.vel) * 0.28)
        s.flutter = damp(s.flutter, gust, gust > s.flutter ? 16 : 3.6, dt)
        s.lx = damp(s.lx, s.toLx, 5, dt)
        s.ly = damp(s.ly, s.toLy, 5, dt)
        s.tx = damp(s.tx, s.toTx, 7, dt)
        s.ty = damp(s.ty, s.toTy, 7, dt)
        s.lift.forEach((v, i) => (s.lift[i] = damp(v, i === s.hovered && !s.flight ? 1 : 0, 9, dt)))
      }

      let p = 0
      const f = s.flight
      if (f) {
        f.t0 ??= now
        const t = clamp((now - f.t0) / f.ms)
        p = f.dir === 1 ? t : 1 - t
      }
      render(now, p)

      const front = ((Math.round(s.pos) % n) + n) % n
      if (front !== s.active) {
        s.active = front
        setActive(front)
      }

      // Forward flights stay on their last frame until the next page takes over.
      const landed = f && (f.dir === 1 ? p === 1 : p === 0)
      if (landed) {
        const { done } = f
        f.done = undefined
        if (f.dir === -1) {
          s.flight = null
          parts.current[f.index]?.el.removeAttribute("data-opening")
          onFlying(false)
        }
        done?.()
      }

      const moving =
        (s.flight && !landed) ||
        Math.abs(s.vel) > 0.002 ||
        Math.abs(s.target - s.pos) > 0.0005 ||
        s.flutter > 0.004 ||
        Math.abs(s.toLx - s.lx) + Math.abs(s.toLy - s.ly) > 0.002 ||
        Math.abs(s.toTx - s.tx) + Math.abs(s.toTy - s.ty) > 0.002 ||
        s.lift.some((v, i) => Math.abs(v - (i === s.hovered && !s.flight ? 1 : 0)) > 0.004)
      s.raf = moving ? requestAnimationFrame((t) => frame.current(t)) : 0
    }
  }, [n, onFlying, render])

  const fly = useCallback(
    (index: number, dir: 1 | -1, ms: number, done?: () => void) => {
      sim.current.flight = { index, dir, ms, t0: null, done }
      parts.current[index]?.el.setAttribute("data-opening", "")
      if (veil.current) veil.current.style.background = books[index].page?.[0] ?? ""
      onFlying(true)
      wake()
    },
    [books, onFlying, wake],
  )

  // Pose the books before the first paint; if the visitor is on their way back
  // from a page, start inside that page's book and close it behind them.
  useLayoutEffect(() => {
    const s = sim.current
    parts.current = books.flatMap((_, i) => {
      const [el, shelf] = [covers.current[i], shelves.current[i]]
      return el && shelf ? partsOf(el, shelf) : []
    })
    measure()
    let back = -1
    try {
      const id = sessionStorage.getItem(LEFT_THROUGH)
      sessionStorage.removeItem(LEFT_THROUGH)
      if (id && !reducedMotion()) back = books.findIndex((b) => b.id === id)
    } catch {}
    if (back >= 0) {
      s.target = s.pos = back
      s.flight = { index: back, dir: -1, ms: CLOSE_MS, t0: null }
      parts.current[back].el.setAttribute("data-opening", "")
      if (veil.current) veil.current.style.background = books[back].page?.[0] ?? ""
      onFlying(true)
    }
    render(0, s.flight?.dir === -1 ? 1 : 0)
    wake()
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [books, measure, onFlying, render, wake])

  const moveTo = useCallback(
    (target: number) => {
      const s = sim.current
      if (s.flight) return
      if (Math.round(target) !== Math.round(s.target)) playSound("page")
      s.target = target
      wake()
    },
    [wake],
  )
  const bringToFront = useCallback(
    (index: number) => moveTo(Math.round(sim.current.target + loopDistance(index, sim.current.target, n))),
    [moveTo, n],
  )

  // Wheel: one push turns one book. Trackpads keep sending events long after
  // the fingers lift, so after a turn we wait for a pause, or for a push that
  // isn't fading, before turning another.
  useEffect(() => {
    let travel = 0
    let last = -Infinity
    let turned = -Infinity
    let strength = 0
    let spent = false
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return
      const now = performance.now()
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
      const fresh = now - last > WHEEL_REST
      const steady = now - turned > WHEEL_REPEAT && Math.abs(dy) >= 40 && Math.abs(dy) >= strength
      last = now
      strength = Math.abs(dy)
      if (fresh || (spent && steady)) {
        spent = false
        travel = 0
      }
      if (spent) return
      travel += dy
      if (Math.abs(travel) < WHEEL_STEP) return
      spent = true
      turned = now
      moveTo(Math.round(sim.current.target) + Math.sign(travel))
    }
    window.addEventListener("wheel", onWheel, { passive: true })
    return () => window.removeEventListener("wheel", onWheel)
  }, [moveTo])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || sim.current.flight) return
      const here = Math.round(sim.current.target)
      let next: number
      if (e.key === "ArrowDown" || e.key === "PageDown") next = here + 1
      else if (e.key === "ArrowUp" || e.key === "PageUp") next = here - 1
      else if (e.key === "Home") next = here + loopDistance(0, here, n)
      else if (e.key === "End") next = here + loopDistance(n - 1, here, n)
      else return
      e.preventDefault()
      moveTo(next)
      // Keep keyboard focus on the book that is now in front.
      if (scene.current?.contains(document.activeElement)) {
        covers.current[((next % n) + n) % n]?.querySelector("a")?.focus({ preventScroll: true })
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [moveTo, n])

  // Light: the cursor carries it, and on touch screens the finger does until
  // tilt takes over.
  const light = useCallback(
    (x: number, y: number) => {
      if (reducedMotion()) return
      sim.current.toLx = clamp(x, -1, 1)
      sim.current.toLy = clamp(y, -1, 1)
      wake()
    },
    [wake],
  )
  useEffect(() => {
    const onMove = (e: PointerEvent) =>
      light((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
    const onResize = () => {
      measure()
      wake()
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("resize", onResize)
    return () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("resize", onResize)
    }
  }, [light, measure, wake])

  const stopTilt = useRef<(() => void) | null>(null)
  const startTilt = useCallback(() => {
    if (stopTilt.current) return
    let rest: { beta: number; gamma: number } | null = null
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null || document.hidden) return
      // However the phone is being held is neutral; drift back to it slowly so
      // the light recentres when someone settles into a new position.
      rest ??= { beta: e.beta, gamma: e.gamma }
      rest.beta = mix(rest.beta, e.beta, 0.004)
      rest.gamma = mix(rest.gamma, e.gamma, 0.004)
      const x = clamp((e.gamma - rest.gamma) / 22, -1, 1)
      const y = clamp((e.beta - rest.beta) / 22, -1, 1)
      const s = sim.current
      // Ignore sensor noise, or a phone on a table would never let us sleep.
      if (Math.abs(x - s.toTx) + Math.abs(y - s.toTy) < 0.03 || reducedMotion()) return
      s.toTx = x
      s.toTy = y
      light(x, y - 0.35)
    }
    window.addEventListener("deviceorientation", onTilt)
    stopTilt.current = () => window.removeEventListener("deviceorientation", onTilt)
  }, [light])
  useEffect(
    () => () => {
      stopTilt.current?.()
      stopTilt.current = null
    },
    [],
  )
  useImperativeHandle(ref, () => ({ startTilt }), [startTilt])

  // Drag: the stack follows the finger 1:1, then a flick carries it on.
  const drag = useRef<{ y: number; start: number; t: number; v: number; moved: boolean } | null>(null)
  const dragged = useRef(false)

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return
    drag.current = { y: e.clientY, start: sim.current.target, t: performance.now(), v: 0, moved: false }
    dragged.current = false
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const g = drag.current
    if (!g) return
    const dy = e.clientY - g.y
    if (!g.moved && Math.abs(dy) > 6) {
      g.moved = true
      dragged.current = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    if (!g.moved) return
    const now = performance.now()
    const next = g.start - dy / SPACING
    g.v = (next - sim.current.target) / Math.max(1, now - g.t)
    g.t = now
    moveTo(next)
  }
  const onPointerUp = () => {
    const g = drag.current
    drag.current = null
    // Project the flick ~150ms forward, then land on a whole book.
    if (g?.moved) moveTo(Math.round(sim.current.target + g.v * 150))
  }

  const openBook = (index: number, e: React.MouseEvent) => {
    const s = sim.current
    if (dragged.current || s.flight) {
      e.preventDefault()
      return
    }
    // Leave "open in a new tab" and friends to the browser.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    // Tapping a neighbour brings it to the front instead of following it.
    if (Math.abs(loopDistance(index, s.target, n)) > 0.5) {
      e.preventDefault()
      bringToFront(index)
      return
    }
    // The label on the cover is an ordinary link.
    if ((e.target as Element).closest("[data-note]")) return

    e.preventDefault()
    const { id, href } = books[index]
    if (reducedMotion()) {
      router.push(href)
      return
    }
    s.target = Math.round(s.target)
    playSound("whoosh")
    fly(index, 1, OPEN_MS, () => {
      try {
        sessionStorage.setItem(LEFT_THROUGH, id)
      } catch {}
      router.push(href)
    })
  }

  // Have the pages ready before a book finishes opening.
  useEffect(() => {
    for (const b of books) router.prefetch(b.href)
  }, [books, router])

  // If the browser restores this page mid-flight, close the book.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      const f = sim.current.flight
      if (e.persisted && f?.dir === 1) fly(f.index, -1, CLOSE_MS)
    }
    window.addEventListener("pageshow", onShow)
    return () => window.removeEventListener("pageshow", onShow)
  }, [fly])

  const hover = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return
    const cover = (e.target as Element).closest<HTMLDivElement>("[data-book]")
    const index = cover ? covers.current.indexOf(cover) : -1
    if (index === sim.current.hovered) return
    sim.current.hovered = index
    wake()
  }

  return (
    <nav
      aria-label="Pages"
      className="relative flex h-[100dvh] w-full touch-none items-center justify-center overflow-hidden bg-black"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerOver={hover}
      onPointerLeave={hover}
    >
      <div
        className={cn(
          "pointer-events-none absolute inset-0 transition-opacity duration-1000",
          intro !== "drawing" ? "opacity-100" : "opacity-0",
        )}
      >
        <div ref={wall} className={styles.wall}>
          <div ref={panel} className={styles.panel} />
          <div ref={dark} className={styles.dark} />
        </div>
        <div className={styles.grain} />
        <Dust />
      </div>

      {/* Opacity lives out here: on anything inside the scene it would flatten
          the books back to pictures. */}
      <div
        className={cn(
          "flex w-full items-center justify-center transition-opacity duration-500 motion-reduce:transition-none",
          intro === "drawing" ? "opacity-0" : "opacity-100",
          intro === "forming" && "delay-[850ms]",
        )}
      >
        <div ref={scene} className={styles.scene}>
          {books.map((book, index) => (
            <Shelf
              key={book.id}
              ref={(el) => {
                shelves.current[index] = el
              }}
              book={book}
            />
          ))}
          {books.map((book, index) => (
            <Book
              key={book.id}
              ref={(el) => {
                covers.current[index] = el
              }}
              book={book}
              note={notes?.[book.id]}
              onClick={(e) => openBook(index, e)}
              onFocus={(e) => {
                if (e.target.matches(":focus-visible")) bringToFront(index)
              }}
            />
          ))}
        </div>
      </div>

      <div className="absolute right-4 top-1/2 hidden -translate-y-1/2 flex-col sm:right-6 sm:flex">
        {books.map((book, index) => (
          <button
            key={book.id}
            type="button"
            // The books themselves are the keyboard stops.
            tabIndex={-1}
            onClick={() => bringToFront(index)}
            className="group grid w-6 place-items-center py-1"
            aria-label={`Show ${book.label}`}
            aria-current={index === active || undefined}
          >
            <span
              className={cn(
                "w-2 rounded-full transition-all duration-500 motion-reduce:transition-none",
                index === active ? "h-6 bg-white" : "h-2 bg-white/30 group-hover:bg-white/50",
              )}
            />
          </button>
        ))}
      </div>

      <div ref={veil} aria-hidden="true" className={styles.veil} />
    </nav>
  )
}
