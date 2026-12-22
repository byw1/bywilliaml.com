import * as THREE from "three"
import type { Look } from "./la-sky"

/*
 * Everything in the room that shows a picture, painted onto canvases at
 * runtime so the page downloads no assets. The animated ones take a time in
 * seconds and repaint in place.
 */

type G = CanvasRenderingContext2D
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
const SANS = "Poppins, system-ui, sans-serif"

export interface Screen {
  texture: THREE.CanvasTexture
  draw: (time: number) => void
}

export function makeScreen(w: number, h: number, paint: (g: G, time: number) => void): Screen {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const g = canvas.getContext("2d")!
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return {
    texture,
    draw(time) {
      paint(g, time)
      texture.needsUpdate = true
    },
  }
}

function box(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  g.fill()
}

/** Repeatable random numbers, so every visit paints the same room. */
function seeded(seed: number) {
  return () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
}

/* ---------- left monitor: an editor, typing ---------- */

const CODE = `export function Room({ time }: Props) {
  const sun = sunOverLA(time)
  const look = lookFor(sun)

  return (
    <Canvas frameloop="demand" shadows>
      <Window sky={look.skyTop} />
      <Desk material="walnut">
        <Monitor size={32} resolution="4k" />
        <Monitor size={32} resolution="4k" />
        <Keyboard backlight ripple />
        <StreamDeck keys={15} />
      </Desk>
      <Chair spin={onClick} />
    </Canvas>
  )
}

// only draw when something moves
useFrame((state, delta) => {
  if (!awake.current) return
  chair.rotation.y += velocity * delta
  velocity = damp(velocity, 0, 1.2, delta)
  state.invalidate()
})`.split("\n")

const CODE_LENGTH = CODE.reduce((n, l) => n + l.length + 1, 0)
const TOKEN = /(\/\/.*$)|("[^"]*")|(\b(?:export|function|const|return|if|import|from)\b)|(<\/?[A-Z]\w*|\/?>)|(\b\d+(?:\.\d+)?\b)|(\w+(?=\())|(\s+|\w+|[^\s\w])/g
const TOKEN_COLORS = ["#8b949e", "#a5d6ff", "#ff7b72", "#7ee787", "#ffa657", "#d2a8ff", "#e6edf3"]

export const editorScreen = () =>
  makeScreen(1280, 720, (g, time) => {
    g.fillStyle = "#0d1117"
    g.fillRect(0, 0, 1280, 720)
    g.fillStyle = "#161b22"
    g.fillRect(0, 0, 230, 720)
    g.fillRect(0, 0, 1280, 40)
    g.fillStyle = "#0d1117"
    g.fillRect(230, 0, 170, 40)
    g.font = `15px ${MONO}`
    g.fillStyle = "#e6edf3"
    g.fillText("room.tsx", 266, 26)
    const files = ["src", "  app", "    about", "    setup", "    projects", "  components", "    room.tsx", "    desk.tsx", "    chair.tsx", "    la-sky.ts", "public", "package.json"]
    files.forEach((f, i) => {
      if (i === 6) {
        g.fillStyle = "#21283a"
        g.fillRect(0, 62 + i * 27 - 18, 230, 26)
      }
      g.fillStyle = i === 6 ? "#e6edf3" : "#7d8590"
      g.fillText(f, 20, 62 + i * 27)
    })

    // Start most of the way through the file, type to the end, hold, repeat.
    const typed = Math.min(CODE_LENGTH, 520 + ((time * 14) % (CODE_LENGTH - 520 + 60)))
    let left = typed
    const cw = g.measureText("m").width
    for (let i = 0; i < CODE.length && left > 0; i++) {
      const y = 70 + i * 25
      g.fillStyle = "#484f58"
      g.fillText(String(i + 1).padStart(2), 246, y)
      const line = CODE[i].slice(0, Math.floor(left))
      let x = 290
      for (const m of line.matchAll(TOKEN)) {
        g.fillStyle = TOKEN_COLORS[m.slice(1).findIndex((v) => v !== undefined)]
        g.fillText(m[0], x, y)
        x += m[0].length * cw
      }
      left -= CODE[i].length + 1
      if (left <= 0 && time % 1 < 0.6) {
        g.fillStyle = "#58a6ff"
        g.fillRect(x + 1, y - 14, 2, 18)
      }
    }
    g.fillStyle = "#1f6feb"
    g.fillRect(0, 696, 1280, 24)
    g.fillStyle = "#fff"
    g.font = `13px ${MONO}`
    g.fillText("main   0 errors", 14, 713)
  })

/* ---------- right monitor: this site, scrolling through its books ---------- */

const COVERS: [string, string, string][] = [
  ["About Me", "#24244a", "#16213e"],
  ["Projects", "#143a2c", "#0b1f18"],
  ["My Setup", "#4c1d95", "#22104a"],
  ["Blog", "#5a2410", "#2a1008"],
]

export const siteScreen = () =>
  makeScreen(1280, 720, (g, time) => {
    g.fillStyle = "#060608"
    g.fillRect(0, 0, 1280, 720)
    const halo = g.createRadialGradient(640, 380, 20, 640, 380, 420)
    halo.addColorStop(0, "rgba(124,58,237,0.35)")
    halo.addColorStop(1, "rgba(124,58,237,0)")
    g.fillStyle = halo
    g.fillRect(0, 0, 1280, 720)

    // Each cover holds for a beat, then slides on to the next.
    const beat = time / 3.2
    const p = Math.min(1, (beat % 1) * 3.2)
    const pos = Math.floor(beat) + p * p * (3 - 2 * p)
    const slots = [-2, -1, 0, 1, 2, 3].map((o) => Math.floor(pos) + o)
    slots.sort((a, b) => Math.abs(b - pos) - Math.abs(a - pos))
    for (const i of slots) {
      const d = i - pos
      const s = 1 - Math.min(0.55, Math.abs(d) * 0.28)
      const [title, a, b] = COVERS[((i % COVERS.length) + COVERS.length) % COVERS.length]
      const [w, h] = [260 * s, 350 * s]
      const x = 640 + d * 250 - w / 2
      const y = 370 - h / 2
      g.globalAlpha = Math.max(0, 1 - Math.abs(d) * 0.38)
      const paint = g.createLinearGradient(x, y, x + w, y + h)
      paint.addColorStop(0, a)
      paint.addColorStop(1, b)
      g.fillStyle = paint
      box(g, x, y, w, h, 10 * s)
      g.fillStyle = "rgba(255,255,255,0.14)"
      g.fillRect(x + 14 * s, y, 3 * s, h)
      g.fillStyle = "#fff"
      g.font = `600 ${Math.round(30 * s)}px ${SANS}`
      g.fillText(title, x + 34 * s, y + h - 34 * s)
    }
    g.globalAlpha = 1

    g.fillStyle = "#1c1c1f"
    g.fillRect(0, 0, 1280, 50)
    ;["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
      g.fillStyle = c
      g.beginPath()
      g.arc(30 + i * 26, 25, 8, 0, Math.PI * 2)
      g.fill()
    })
    g.fillStyle = "#2c2c30"
    box(g, 420, 11, 440, 28, 14)
    g.fillStyle = "#d4d4d8"
    g.font = `16px ${SANS}`
    g.textAlign = "center"
    g.fillText("bywilliaml.com", 640, 31)
    g.textAlign = "left"
    g.fillStyle = "rgba(255,255,255,0.1)"
    box(g, 490, 630, 300, 54, 18)
    ;["#3b82f6", "#ec4899", "#e4e4e7", "#f59e0b", "#22c55e"].forEach((c, i) => {
      g.fillStyle = c
      box(g, 508 + i * 54, 638, 38, 38, 10)
    })
  })

/* ---------- MacBook: something playing ---------- */

export const laptopScreen = () =>
  makeScreen(768, 512, (g, time) => {
    const bg = g.createLinearGradient(0, 0, 768, 512)
    bg.addColorStop(0, "#1e1b4b")
    bg.addColorStop(0.5, "#6d28d9")
    bg.addColorStop(1, "#f472b6")
    g.fillStyle = bg
    g.fillRect(0, 0, 768, 512)
    for (let i = 0; i < 3; i++) {
      const x = 384 + Math.sin(time * 0.3 + i * 2.1) * 260
      const y = 256 + Math.cos(time * 0.24 + i * 1.7) * 150
      const blob = g.createRadialGradient(x, y, 0, x, y, 230)
      blob.addColorStop(0, ["rgba(236,72,153,.55)", "rgba(59,130,246,.5)", "rgba(251,146,60,.4)"][i])
      blob.addColorStop(1, "rgba(0,0,0,0)")
      g.fillStyle = blob
      g.fillRect(0, 0, 768, 512)
    }
    g.fillStyle = "rgba(10,8,20,0.5)"
    box(g, 134, 150, 500, 230, 26)
    g.fillStyle = "#fff"
    for (let i = 0; i < 28; i++) {
      const v = Math.abs(Math.sin(time * 3.1 + i * 0.9) * Math.sin(time * 1.7 + i * 0.37))
      const h = 14 + v * 110
      box(g, 162 + i * 16, 262 - h / 2, 8, h, 4)
    }
    g.fillStyle = "rgba(255,255,255,0.25)"
    box(g, 162, 346, 444, 6, 3)
    g.fillStyle = "#fff"
    box(g, 162, 346, 444 * ((time / 60) % 1), 6, 3)
    g.fillStyle = "rgba(0,0,0,0.35)"
    g.fillRect(0, 0, 768, 24)
    g.fillStyle = "rgba(255,255,255,0.2)"
    box(g, 204, 450, 360, 46, 14)
  })

/* ---------- Stream Deck: fifteen keys ---------- */

const KEY_COLORS = ["#8b5cf6", "#22c55e", "#ef4444", "#3b82f6", "#f59e0b", "#ec4899", "#14b8a6", "#e4e4e7"]

/** Simple glyphs in a 24-unit box: enough shape to read as icons. */
const GLYPHS = [
  "M8 5l11 7-11 7z",
  "M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  "M3 7h12v10H3zM15 11l6-3v8l-6-3",
  "M4 12l8-8 8 8M6 10v10h12V10",
  "M5 12h14M13 6l6 6-6 6",
  "M12 5v14M5 12h14",
  "M7 5v14M17 5v14",
  "M4 6h16v12H4zM4 7l8 6 8-6",
]

/** Drawn with the index of the key being pushed right now, or -1, in place of a time. */
export function streamDeckScreen() {
  const paths = GLYPHS.map((d) => new Path2D(d))
  return makeScreen(500, 300, (g, pressed) => {
    g.fillStyle = "#08080a"
    g.fillRect(0, 0, 500, 300)
    for (let i = 0; i < 15; i++) {
      const on = i === pressed
      const x = 12 + (i % 5) * 97
      const y = 8 + Math.floor(i / 5) * 97
      const inset = on ? 7 : 0
      const color = KEY_COLORS[(i * 3) % KEY_COLORS.length]
      g.fillStyle = on ? color : "#1c1c21"
      box(g, x + inset, y + inset, 88 - inset * 2, 88 - inset * 2, 14)
      g.save()
      g.translate(x + 44, y + 44)
      const s = on ? 1.9 : 2.2
      g.scale(s, s)
      g.translate(-12, -12)
      g.strokeStyle = on ? "#fff" : color
      g.lineWidth = 2.4
      g.lineCap = g.lineJoin = "round"
      g.stroke(paths[i % paths.length])
      g.restore()
    }
  })
}

/* ---------- the window: LA outside ---------- */

export function windowView(look: Look) {
  const view = makeScreen(640, 640, (g) => {
    const rand = seeded(11)
    const sky = g.createLinearGradient(0, 0, 0, 470)
    sky.addColorStop(0, look.skyTop)
    sky.addColorStop(0.6, look.skyMid)
    sky.addColorStop(1, look.skyLow)
    g.fillStyle = sky
    g.fillRect(0, 0, 640, 640)

    g.fillStyle = "#fff"
    for (let i = 0; i < 70; i++) {
      const [x, y, r] = [rand() * 640, rand() * 320, rand()]
      g.globalAlpha = Math.max(0, look.city - 0.5) * 2 * (0.3 + r * 0.7)
      g.fillRect(x, y, 1 + r * 1.6, 1 + r * 1.6)
    }
    g.globalAlpha = 1

    // Hills, then downtown, then palms, each darker than the last.
    const layer = (amount: number) => new THREE.Color(look.skyLow).lerp(new THREE.Color("#0b0a16"), amount).getStyle()
    g.fillStyle = layer(0.35)
    g.beginPath()
    g.moveTo(0, 640)
    for (let x = 0; x <= 640; x += 16) g.lineTo(x, 420 - Math.sin(x / 95) * 26 - Math.sin(x / 37 + 1) * 9)
    g.lineTo(640, 640)
    g.fill()

    const towers = Array.from({ length: 17 }, (_, i) => {
      const middle = 1 - Math.abs(i - 9) / 10
      return { x: i * 40 - 14, w: 26 + rand() * 22, h: 60 + middle * middle * 190 * (0.55 + rand() * 0.5) }
    })
    for (const t of towers) {
      const top = 520 - t.h
      g.fillStyle = layer(0.62)
      g.fillRect(t.x, top, t.w, 640)
      for (let y = top + 8; y < 540; y += 11)
        for (let x = t.x + 4; x < t.x + t.w - 5; x += 8) {
          const r = rand()
          if (r < 0.45) continue
          g.globalAlpha = look.city * (0.35 + r * 0.6)
          g.fillStyle = r > 0.8 ? "#ffd9a0" : "#ffb86b"
          g.fillRect(x, y, 3.5, 5)
        }
      g.globalAlpha = 1
    }

    g.fillStyle = layer(0.84)
    g.fillRect(0, 548, 640, 92)
    g.strokeStyle = g.fillStyle
    g.lineCap = "round"
    for (const [x, top] of [[96, 300], [182, 392], [548, 340]]) {
      g.lineWidth = 7
      g.beginPath()
      g.moveTo(x, 640)
      g.quadraticCurveTo(x - 8, 480, x + 6, top)
      g.stroke()
      g.lineWidth = 6
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (i / 8) * 1.3 - Math.PI * 1.15
        const [dx, dy] = [Math.cos(a) * 56, Math.sin(a) * 34]
        g.beginPath()
        g.moveTo(x + 6, top)
        g.quadraticCurveTo(x + 6 + dx * 0.6, top + dy - 10, x + 6 + dx, top + dy + 26)
        g.stroke()
      }
    }
  })
  view.draw(0)
  return view.texture
}

/* ---------- surfaces ---------- */

/** Wood grain. `planks` splits it into floorboards; 0 leaves one solid slab. */
export function woodTexture(base: string, dark: string, planks: number, seed: number) {
  const s = makeScreen(1024, 1024, (g) => {
    const rand = seeded(seed)
    const strips = planks || 1
    const h = 1024 / strips
    for (let p = 0; p < strips; p++) {
      g.save()
      g.beginPath()
      g.rect(0, p * h, 1024, h)
      g.clip()
      g.fillStyle = base
      g.fillRect(0, p * h, 1024, h)
      if (planks) {
        g.globalAlpha = rand() * 0.28
        g.fillStyle = dark
        g.fillRect(0, p * h, 1024, h)
      }
      g.strokeStyle = dark
      const lines = planks ? 14 : 130
      for (let i = 0; i < lines; i++) {
        const y = p * h + rand() * h
        g.globalAlpha = 0.05 + rand() * 0.2
        g.lineWidth = 0.6 + rand() * 2.4
        g.beginPath()
        g.moveTo(0, y)
        g.bezierCurveTo(340, y + (rand() - 0.5) * 26, 680, y + (rand() - 0.5) * 26, 1024, y)
        g.stroke()
      }
      if (planks) {
        g.globalAlpha = 0.75
        g.fillStyle = "#120b06"
        g.fillRect(0, p * h, 1024, 3)
        g.fillRect(Math.floor(rand() * 1000), p * h, 3, h)
      }
      g.restore()
    }
  })
  s.draw(0)
  s.texture.wrapS = s.texture.wrapT = THREE.RepeatWrapping
  return s.texture
}

/** A soft round glow, white in the middle, for additive light on the wall. */
export function glowTexture() {
  const s = makeScreen(256, 128, (g) => {
    g.scale(1, 0.5)
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    r.addColorStop(0, "#fff")
    r.addColorStop(0.35, "#777")
    r.addColorStop(1, "#000")
    g.fillStyle = r
    g.fillRect(0, 0, 256, 256)
  })
  s.draw(0)
  return s.texture
}
