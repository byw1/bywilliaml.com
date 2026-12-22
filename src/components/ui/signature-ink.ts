/**
 * The ink between the signature and the books: every drop starts on the pen
 * line and lands on a cover's edge, its cloth, or the front book's title.
 */

type Point = { x: number; y: number }
type Target = Point & { color: string }

/** Every drop's own flight time, and how far apart the first and last leave. */
const FLIGHT_MS = 820
const STAGGER_MS = 380
/** The landed ink dries into the real books over this long. */
const DRY_MS = 320

/**
 * Maps 0..1 positions on a cover to the screen. The four corners (clockwise
 * from top left) fix the projection, foreshortening included.
 */
function projection([a, b, c, d]: Point[]) {
  const dx1 = b.x - c.x
  const dx2 = d.x - c.x
  const dy1 = b.y - c.y
  const dy2 = d.y - c.y
  const sx = a.x - b.x + c.x - d.x
  const sy = a.y - b.y + c.y - d.y
  const det = dx1 * dy2 - dx2 * dy1 || 1
  const g = (sx * dy2 - dx2 * sy) / det
  const h = (dx1 * sy - sx * dy1) / det
  return (u: number, v: number): Point => {
    const w = g * u + h * v + 1
    return {
      x: ((b.x - a.x + g * b.x) * u + (d.x - a.x + h * d.x) * v + a.x) / w,
      y: ((b.y - a.y + g * b.y) * u + (d.y - a.y + h * d.y) * v + a.y) / w,
    }
  }
}

/** Where the title's letters are, as 0..1 positions on its cover. */
function titlePoints(title: HTMLElement, cover: HTMLElement): Point[] {
  const w = cover.offsetWidth
  const h = cover.offsetHeight
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx || !w || !h) return []
  let x = 0
  let y = 0
  for (let el: HTMLElement | null = title; el && el !== cover; el = el.offsetParent as HTMLElement | null) {
    x += el.offsetLeft
    y += el.offsetTop
  }
  const font = getComputedStyle(title)
  ctx.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`
  const text = title.textContent ?? ''
  // Same baseline the browser picks: the font's box centred in the line.
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText(text)
  ctx.letterSpacing = font.letterSpacing === 'normal' ? '0px' : font.letterSpacing
  ctx.fillText(text, x, y + (title.offsetHeight + up - down) / 2)
  const { data } = ctx.getImageData(0, 0, w, h)
  const points: Point[] = []
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) if (data[(py * w + px) * 4 + 3] > 120) points.push({ x: px / w, y: py / h })
  }
  return points
}

function inside(p: Point, quad: Point[]) {
  return quad.every((a, i) => {
    const b = quad[(i + 1) % quad.length]
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > 0
  })
}

/** Landing spots on every visible book, shared out by how close it is. */
export function inkTargets(): Target[] {
  const targets: Target[] = []
  const covers = Array.from(document.querySelectorAll<HTMLElement>('[data-part=front]'))
    .map((el) => {
      const quad = Array.from(el.querySelectorAll('[data-part=corner]'), (c) => c.getBoundingClientRect())
      const style = getComputedStyle(el)
      return {
        el,
        quad,
        light: parseFloat(style.getPropertyValue('--b-front')) || 0,
        foil: style.getPropertyValue('--foil-hi').trim() || '#fff',
        cloth: style.getPropertyValue('--dye-hi').trim() || '#444',
      }
    })
    .filter((c) => c.quad.length === 4 && c.light > 0.05 && getComputedStyle(c.el).visibility !== 'hidden')
  const brightest = Math.max(...covers.map((c) => c.light), 0.01)
  const front = covers.find((c) => c.light === brightest)

  for (const { el, quad, light, foil, cloth } of covers) {
    const share = light / brightest
    const project = projection(quad)
    const add = (u: number, v: number, color: string) => {
      const p = project(u, v)
      // The front book hides parts of its neighbours; don't draw through it.
      if (front && front.el !== el && inside(p, front.quad)) return
      targets.push({ ...p, color })
    }
    const edge = Math.round(420 * share)
    for (let i = 0; i < edge; i++) {
      const t = (i / edge) * 4
      const side = Math.floor(t)
      const f = t - side
      const [u, v] = [
        [f, 0],
        [1, f],
        [1 - f, 1],
        [0, 1 - f],
      ][side]
      add(u, v, foil)
    }
    for (let i = 0; i < 520 * share; i++) add(Math.random(), Math.random(), cloth)
    const title = el.querySelector<HTMLElement>('[data-part=title]')
    if (title && share > 0.9) {
      const letters = titlePoints(title, el)
      const step = Math.max(1, letters.length / 700)
      for (let i = 0; i < letters.length; i += step) {
        const p = letters[Math.floor(i)]
        add(p.x, p.y, foil)
      }
    }
  }
  return targets
}

/** Flies the ink from `paths` to `targets`. Returns a cancel function. */
export function runInk(canvas: HTMLCanvasElement, paths: SVGPathElement[], targets: Target[], onDone: () => void) {
  const ctx = canvas.getContext('2d')
  const matrix = paths[0]?.getScreenCTM()
  if (!ctx || !matrix || !targets.length) {
    onDone()
    return () => {}
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const width = window.innerWidth
  const height = window.innerHeight
  canvas.width = width * dpr
  canvas.height = height * dpr
  ctx.scale(dpr, dpr)

  // Walk the pen line once and keep a table; getPointAtLength is slow.
  const line: Point[] = []
  for (const path of paths) {
    const length = path.getTotalLength()
    for (let at = 0; at < length; at += 9) {
      const p = path.getPointAtLength(at)
      line.push({ x: p.x * matrix.a + matrix.e, y: p.y * matrix.d + matrix.f })
    }
  }
  const left = Math.min(...line.map((p) => p.x))
  const span = Math.max(...line.map((p) => p.x)) - left || 1

  const drops = targets.map((to, i) => {
    const at = (i * 0.618034) % 1
    const from = line[Math.floor(at * line.length)]
    const angle = Math.random() * Math.PI * 2
    const kick = 30 + Math.random() * 120
    return {
      from,
      to,
      // Ink lifts off in the order it was written, more or less.
      delay: (((from.x - left) / span) * 0.8 + Math.random() * 0.2) * STAGGER_MS,
      // Control points: burst outwards, then sweep in to the landing spot.
      c1: { x: from.x + Math.cos(angle) * kick, y: from.y + Math.sin(angle) * kick - 40 },
      c2: { x: to.x + (Math.random() - 0.5) * 160, y: to.y - Math.random() * 120 },
      size: 0.9 + Math.random() * 1.1,
    }
  })

  const end = FLIGHT_MS + STAGGER_MS
  let raf = 0
  let start = 0
  const draw = (now: number) => {
    start ||= now
    const t = now - start
    ctx.clearRect(0, 0, width, height)
    const dry = Math.min(1, Math.max(0, (t - end) / DRY_MS))
    for (const { from, to, delay, c1, c2, size } of drops) {
      const raw = Math.min(1, Math.max(0, (t - delay) / FLIGHT_MS))
      const k = raw < 0.5 ? 2 * raw * raw : 1 - (-2 * raw + 2) ** 2 / 2
      const m = 1 - k
      const x = m * m * m * from.x + 3 * m * m * k * c1.x + 3 * m * k * k * c2.x + k * k * k * to.x
      const y = m * m * m * from.y + 3 * m * m * k * c1.y + 3 * m * k * k * c2.y + k * k * k * to.y
      const s = size * (raw === 0 ? 1.7 : 1)
      ctx.globalAlpha = (1 - dry) * (0.55 + 0.45 * (1 - k))
      ctx.fillStyle = k < 0.55 ? '#fff' : to.color
      ctx.fillRect(x - s / 2, y - s / 2, s, s)
    }
    if (dry < 1) raf = requestAnimationFrame(draw)
    else onDone()
  }
  // Paint the first frame now, so there is no gap after the signature hides.
  draw(performance.now())
  return () => cancelAnimationFrame(raf)
}
