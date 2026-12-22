'use client'

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { SceneCanvas } from '@/components/three/scene-canvas'
import { canvasTexture, clamp01, damp, easeInOut, easeOutCubic, toonGradient } from '@/components/games/three-utils'
import { eyeParts, headParts, mouthParts, SHADE, type MascotMood, type Part } from './shade-face'

/**
 * Shade in 3D, and Shade does not want to be caught. The face is the app's own
 * drawing (shade-face.ts) painted onto the head, so every mood matches the
 * sticker. Position, jumps and rolls live in refs; React only hears about moods.
 */

export interface ShadeHandle {
  dodge: () => void
  poke: () => void
}

/** How close, in world units, the pointer gets before Shade bolts. */
const NERVE = 1.55
/** Dodges in a row before Shade runs out of breath and can be caught. */
const STAMINA = 5
const FACE = 1024

function paint(ctx: CanvasRenderingContext2D, part: Part) {
  ctx.beginPath()
  ctx.globalAlpha = part.tag === 'ellipse' ? (part.opacity ?? 1) : 1
  let path: Path2D | null = null
  if (part.tag === 'path') path = new Path2D(part.d)
  else if (part.tag === 'circle') ctx.arc(part.cx, part.cy, part.r, 0, Math.PI * 2)
  else ctx.ellipse(part.cx, part.cy, part.rx, part.ry, 0, 0, Math.PI * 2)
  if (part.fill !== 'none') {
    ctx.fillStyle = part.fill
    if (path) ctx.fill(path)
    else ctx.fill()
  }
  if (part.stroke) {
    ctx.strokeStyle = part.stroke
    ctx.lineWidth = part.strokeWidth ?? 1
    if (path) ctx.stroke(path)
    else ctx.stroke()
  }
  ctx.globalAlpha = 1
}

/** The face art, in head coordinates: the head's ellipse fills the canvas. */
function paintFace(ctx: CanvasRenderingContext2D, mood: MascotMood, look: number, blinking: boolean) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, FACE, FACE)
  ctx.setTransform(FACE / 84, 0, 0, FACE / 78, (-18 * FACE) / 84, (-34 * FACE) / 78)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  // Skip the head's own fill and belly light: the 3D head does both. The cheeks
  // move in a touch, since at the art's edge they would wrap out of sight.
  for (const cheek of headParts().slice(2)) {
    if (cheek.tag === 'ellipse') paint(ctx, { ...cheek, cx: 60 + (cheek.cx - 60) * 0.88, cy: cheek.cy - 1.5 })
  }
  for (const part of [...eyeParts(mood, look, blinking), ...mouthParts(mood)]) paint(ctx, part)
  ctx.save()
  ctx.translate(34, 60)
  ctx.rotate((20 * Math.PI) / 180)
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  ctx.beginPath()
  ctx.ellipse(0, 0, 5, 9, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** The front of the head, with the face projected straight onto it. */
function faceGeometry() {
  const geometry = new THREE.SphereGeometry(1.004, 64, 48, 0, Math.PI, 0.05, Math.PI - 0.1)
  const pos = geometry.attributes.position
  const uv = geometry.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 2 + 0.5, pos.getY(i) / 2 + 0.5)
  return geometry
}

function Shade({
  family,
  mood,
  trackerRef,
  handleRef,
  onDodge,
  onTired,
}: {
  family: string
  mood: MascotMood
  /** The DOM button that sits over Shade, moved every frame. */
  trackerRef: RefObject<HTMLElement | null>
  handleRef: RefObject<ShadeHandle | null>
  onDodge: () => void
  onTired: (tired: boolean) => void
}) {
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const card = useRef<THREE.Group>(null)
  const gl = useThree((s) => s.gl)
  const gradient = useMemo(() => toonGradient(), [])
  const [face, faceShape] = useMemo(() => [canvasTexture(FACE, FACE, () => {}), faceGeometry()], [])
  const question = useMemo(
    () =>
      canvasTexture(256, 320, (ctx) => {
        ctx.fillStyle = SHADE.ink
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = `800 240px ${family}`
        ctx.fillText('?', 128, 178)
      }),
    [family],
  )
  const drawn = useRef('')
  const skin = useRef<THREE.MeshBasicMaterial>(null)

  const s = useRef({
    x: 0,
    goal: 0,
    /** The current jump: 1 when landed. */
    hop: 1,
    height: 0,
    flip: 0,
    away: 0,
    cooldown: 0,
    dodges: 0,
    tired: 0,
    calm: 0,
    boing: 0,
    pointer: null as { x: number; y: number } | null,
    look: 0,
    blinkAt: 2,
  })

  useEffect(() => {
    const move = (e: PointerEvent) => {
      s.current.pointer = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY }
    }
    const gone = () => (s.current.pointer = null)
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', gone)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', gone)
    }
  }, [])

  const bolt = (from: number, limit: number) => {
    const m = s.current
    const side = m.x === from ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(m.x - from)
    let goal = m.x + side * (1.7 + Math.random() * 0.8)
    // Cornered: leap over the cursor to the far side instead.
    const leap = Math.abs(goal) > limit
    if (leap) goal = from - side * (NERVE + 0.7 + Math.random() * 0.6)
    m.goal = THREE.MathUtils.clamp(goal, -limit, limit)
    m.hop = 0
    m.height = leap ? 1.25 : 0.5
    m.flip = leap ? -Math.sign(m.goal - m.x) : 0
    m.cooldown = 0.5
    m.calm = 0
    m.dodges++
    onDodge()
    if (m.dodges >= STAMINA) {
      m.tired = 2.6
      m.dodges = 0
      onTired(true)
    }
  }

  const limitRef = useRef(2)
  useEffect(() => {
    handleRef.current = {
      dodge: () => bolt(s.current.x + (Math.random() - 0.5) * 0.4, limitRef.current),
      poke: () => {
        s.current.boing = 1
      },
    }
    return () => {
      handleRef.current = null
    }
  })

  useFrame((state, rawDelta) => {
    const m = s.current
    const delta = Math.min(rawDelta, 1 / 20)
    const t = state.clock.elapsedTime
    if (!root.current || !body.current || !card.current) return

    const { width, height } = state.viewport.getCurrentViewport(state.camera, [0, 0, 0])
    const size = THREE.MathUtils.clamp(width / 4.6, 0.72, 1)
    const limit = Math.max(0, Math.min(4.2, width / 2 - 1.35 * size))
    limitRef.current = limit
    const rect = gl.domElement.getBoundingClientRect()

    // Where the pointer is on Shade's plane.
    let near = false
    let px = 0
    let py = 0
    if (m.pointer) {
      px = ((m.pointer.x - rect.left) / rect.width - 0.5) * width
      py = -((m.pointer.y - rect.top) / rect.height - 0.5) * height + state.camera.position.y
      near = Math.abs(px - m.x) < NERVE * size && Math.abs(py - 0.2) < 1.5 * size
    }

    m.cooldown -= delta
    if (m.tired > 0) {
      m.tired -= delta
      if (m.tired <= 0) onTired(false)
    } else if (near && m.cooldown <= 0) bolt(px, limit)
    // Left alone for a while, Shade gets its breath back and wanders home.
    m.calm += delta
    if (m.calm > 2.4 && !near) {
      m.dodges = 0
      if (!m.pointer || Math.abs(px) > NERVE * size + 0.3) m.goal = 0
    }

    const before = m.x
    m.x = damp(m.x, m.goal, 6.5, delta)
    const speed = (m.x - before) / Math.max(delta, 0.001)
    m.hop = Math.min(1, m.hop + delta / (m.height > 1 ? 0.62 : 0.42))
    const air = Math.sin(m.hop * Math.PI) * m.height
    m.boing = Math.max(0, m.boing - delta * 1.8)
    const b = Math.sin(m.boing * Math.PI * 3) * m.boing

    const phase = (Math.sin(t * (m.tired > 0 ? 9 : 2.6)) + 1) / 2
    root.current.position.set(m.x, air + phase * 0.08, 0)
    root.current.scale.setScalar(size)
    const squash = 0.035 * (1 - phase) + (m.hop < 1 ? -0.06 : 0)
    body.current.scale.set(1 + squash + b * 0.12, 1 - squash + b * 0.12, 1 + squash + b * 0.12)
    body.current.rotation.z = m.flip * easeInOut(m.hop) * Math.PI * 2 * (m.hop < 1 ? 1 : 0) - THREE.MathUtils.clamp(speed * 0.05, -0.4, 0.4) - b * 0.25

    // Glance at the pointer, or shiftily side to side when there isn't one.
    const idle = Math.sin(t * 0.7) > 0.5 ? 1 : Math.sin(t * 0.7) < -0.5 ? -1 : 0
    const turn = m.pointer ? THREE.MathUtils.clamp((px - m.x) / 3, -1, 1) : idle
    const nod = m.pointer ? THREE.MathUtils.clamp((py - 0.2) / 3, -1, 1) : 0
    root.current.rotation.y = damp(root.current.rotation.y, turn * 0.55, 6, delta)
    root.current.rotation.x = damp(root.current.rotation.x, -nod * 0.3, 6, delta)

    const wobble = t % 4.6
    card.current.rotation.z = -0.16 + (wobble < 0.6 ? Math.sin(wobble * 22) * (0.6 - wobble) * 0.3 : 0) + speed * 0.02
    card.current.rotation.y = m.boing > 0 ? easeOutCubic(1 - m.boing) * Math.PI * 2 : 0

    // Repaint the face only when the expression changes.
    if (t > m.blinkAt + 0.13) m.blinkAt = t + 2.2 + Math.random() * 2.8
    const blinking = t > m.blinkAt
    const look = turn > 0.25 ? 1 : turn < -0.25 ? -1 : 0
    const key = `${mood}${look}${blinking}`
    if (key !== drawn.current) {
      drawn.current = key
      paintFace((face.image as HTMLCanvasElement).getContext('2d')!, mood, look, blinking)
      if (skin.current?.map) skin.current.map.needsUpdate = true
    }

    // Keep the real button on top of the drawn one.
    if (trackerRef.current) {
      const unit = rect.height / height
      const sx = clamp01(0.5 + m.x / width) * rect.width
      const sy = rect.height / 2 - (root.current.position.y + 0.25 * size - state.camera.position.y) * unit
      trackerRef.current.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%) scale(${(unit * size * 2.6) / 100})`
    }
  })

  return (
    <group ref={root}>
      <group ref={body}>
        <group scale={[1, 0.93, 0.95]}>
          <mesh>
            <sphereGeometry args={[1, 64, 48]} />
            <meshToonMaterial color={SHADE.head} gradientMap={gradient} />
          </mesh>
          <mesh geometry={faceShape}>
            <meshBasicMaterial ref={skin} map={face} transparent />
          </mesh>
          <mesh scale={1.055}>
            <sphereGeometry args={[1, 48, 32]} />
            <meshBasicMaterial color={SHADE.ink} side={THREE.BackSide} />
          </mesh>
          <mesh scale={1.16}>
            <sphereGeometry args={[1, 48, 32]} />
            <meshBasicMaterial color="#FFFFFF" side={THREE.BackSide} />
          </mesh>
        </group>

        <group ref={card} position={[0.06, 0.74, 0.42]} rotation={[-0.16, 0, -0.16]}>
          <group position={[0, 0.5, 0]}>
            <RoundedBox args={[0.84, 1.04, 0.07]} radius={0.12} smoothness={4}>
              <meshToonMaterial color={SHADE.card} gradientMap={gradient} />
            </RoundedBox>
            <RoundedBox args={[0.84, 1.04, 0.07]} radius={0.12} smoothness={4} scale={[1.09, 1.07, 1.6]}>
              <meshBasicMaterial color={SHADE.ink} side={THREE.BackSide} />
            </RoundedBox>
            <RoundedBox args={[0.84, 1.04, 0.07]} radius={0.12} smoothness={4} scale={[1.24, 1.19, 2.4]}>
              <meshBasicMaterial color="#FFFFFF" side={THREE.BackSide} />
            </RoundedBox>
            {[0, 1].map((side) => (
              <mesh key={side} position={[0, 0, side ? -0.037 : 0.037]} rotation={[0, side * Math.PI, 0]}>
                <planeGeometry args={[0.64, 0.8]} />
                <meshBasicMaterial map={question} transparent />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </group>
  )
}

export default function ShadeScene({
  active,
  onReady,
  ...shade
}: {
  active: boolean
  onReady: () => void
  family: string
  mood: MascotMood
  trackerRef: RefObject<HTMLElement | null>
  handleRef: RefObject<ShadeHandle | null>
  onDodge: () => void
  onTired: (tired: boolean) => void
}) {
  const [camera] = useState(() => ({ position: [0, 0.75, 8.6] as [number, number, number], fov: 38 }))
  return (
    <SceneCanvas
      aria-hidden
      flat
      frameloop={active ? 'always' : 'never'}
      camera={camera}
      onCreated={({ camera: c }) => {
        c.rotation.set(0, 0, 0)
        onReady()
      }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[-3, 5, 4]} intensity={2.3} />
      <Shade {...shade} />
      <ContactShadows position={[0, -1.2, 0]} opacity={0.6} scale={12} blur={2.4} far={3} color="#000000" />
    </SceneCanvas>
  )
}
