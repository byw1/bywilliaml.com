/*
 * Carries the picture from the About page's mini room to the /setup page, so
 * the zoom has no page cut. The mini room flies its camera to the exact view
 * /setup opens on, freezes that frame in an overlay above the page, and
 * navigates underneath it. Once the real room has drawn, the overlay shrinks
 * onto it and fades.
 */

export const STAGE_BACKGROUND = "radial-gradient(ellipse at 50% 40%, #1a1030 0%, #08070c 60%, #050506 100%)"
const RADIUS = 28
const LANDING_MS = 750
/** If the room never arrives (offline, WebGL blocked), get out of the way. */
const GIVE_UP_MS = 7000

let overlay: HTMLDivElement | null = null
let frozen: HTMLCanvasElement | null = null
let giveUp = 0

/**
 * Covers the screen with a layer that only shows through a window the size of
 * the card. `onGiveUp` runs if the flight itself never finishes.
 */
export function openOverlay(card: DOMRect, onGiveUp: () => void) {
  removeOverlay()
  const el = document.createElement("div")
  el.setAttribute("aria-hidden", "true")
  Object.assign(el.style, {
    position: "fixed",
    inset: "0",
    zIndex: "9999",
    background: STAGE_BACKGROUND,
    clipPath: clip(card),
  })
  document.body.append(el)
  overlay = el
  giveUp = window.setTimeout(() => {
    removeOverlay()
    onGiveUp()
  }, GIVE_UP_MS)
  return el
}

function clip(r: { top: number; left: number; right: number; bottom: number }) {
  return `inset(${r.top}px ${window.innerWidth - r.right}px ${window.innerHeight - r.bottom}px ${r.left}px round ${RADIUS}px)`
}

/** Opens the window from the card to the whole screen; `t` runs 0 to 1. */
export function growOverlay(card: DOMRect, t: number) {
  if (!overlay) return
  const k = 1 - t
  overlay.style.clipPath = `inset(${card.top * k}px ${(window.innerWidth - card.right) * k}px ${(window.innerHeight - card.bottom) * k}px ${card.left * k}px round ${RADIUS * k}px)`
}

/** Swaps the live canvas for a still copy. Call right after a render, in the same task. */
export function freezeOverlay(source: HTMLCanvasElement) {
  if (!overlay) return
  const still = document.createElement("canvas")
  still.width = source.width
  still.height = source.height
  still.getContext("2d")!.drawImage(source, 0, 0)
  Object.assign(still.style, { position: "absolute", inset: "0", width: "100%", height: "100%" })
  overlay.replaceChildren(still)
  frozen = still
  clearTimeout(giveUp)
  giveUp = window.setTimeout(removeOverlay, GIVE_UP_MS)
}

export function flightInProgress() {
  return frozen !== null
}

/** Lands the frozen frame on the stage, then reveals the live room under it. */
export function landOverlay(stage: HTMLElement) {
  const el = overlay
  const still = frozen
  if (!el || !still) return
  overlay = frozen = null
  clearTimeout(giveUp)

  const r = stage.getBoundingClientRect()
  const [w, h] = [window.innerWidth, window.innerHeight]
  const scale = Math.max(r.width / w, r.height / h)
  const x = r.left + r.width / 2 - w / 2
  const y = r.top + r.height / 2 - h / 2
  // Both are set in the same frame. As two CSS animations the picture can run
  // ahead of its mask on a busy page and show its bare edges.
  const started = performance.now()
  const step = () => {
    const t = Math.min(1, Math.max(0, (performance.now() - started) / LANDING_MS))
    const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
    still.style.transform = `translate(${x * e}px, ${y * e}px) scale(${1 + (scale - 1) * e})`
    el.style.clipPath = `inset(${r.top * e}px ${(w - r.right) * e}px ${(h - r.bottom) * e}px ${r.left * e}px round ${RADIUS * e}px)`
    if (t < 1) requestAnimationFrame(step)
    else el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" }).onfinish = () => el.remove()
  }
  step()
  // Animations pause in a hidden tab; never leave the page covered.
  window.setTimeout(() => el.remove(), 3000)
}

export function removeOverlay() {
  clearTimeout(giveUp)
  overlay?.remove()
  overlay = frozen = null
}

/**
 * The lens the flight ends on. The frozen frame is scaled to cover the stage,
 * so on screens where the stage is proportionally wider than the window it has
 * to be shot wider for the two pictures to line up.
 */
export function landingFov(fov: number) {
  const [w, h] = [window.innerWidth, window.innerHeight]
  const wide = w >= 1024
  const stageW = wide ? Math.min(1280, w) - 48 - 380 - 32 : w - (w >= 640 ? 48 : 32)
  const stageH = wide ? h - 48 : Math.max(360, h * 0.56)
  const widen = Math.max(1, stageW / stageH / (w / h))
  return (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * widen) * 180) / Math.PI
}
