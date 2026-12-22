"use client"

import * as THREE from "three"
import { SceneCanvas } from "@/components/three/scene-canvas"
import { useEffect, useMemo, useRef, type RefObject } from "react"
import { useFrame, useThree, type RootState } from "@react-three/fiber"
import { freezeOverlay, growOverlay, landingFov } from "./flight"
import type { Look } from "./la-sky"
import { FOV, HOME } from "./poses"
import { Heartbeat, MAX_STEP, Scene, type Life } from "./scene"

const LENS = 32
const FLIGHT_MS = 1500
/** How long the model keeps swaying after it appears or is touched. */
const SWAY_MS = 14_000

/** The three-quarter view of the model, in the room's own coordinates. */
const VIEW = { offset: new THREE.Vector3(3.9, 3.0, 3.9), look: new THREE.Vector3(0, 0.45, 0), pivot: new THREE.Vector3(0, 0, -0.85) }
const UP = new THREE.Vector3(0, 1, 0)

export interface Flight {
  card: DOMRect
  onLanded: () => void
}

/**
 * Sways around the model, leans toward the pointer, and flies inside when
 * asked. The room stays put and the camera moves, so its shadows can be drawn
 * once and reused.
 */
function Rig({ hover, visible, pointer, flightRef, lifeRef }: DioramaProps & { lifeRef: RefObject<Life | null> }) {
  const invalidate = useThree((s) => s.invalidate)
  const state = useRef({ yaw: -0.05, pitch: 0, zoom: 1, clock: 0, energy: 0, until: 0, started: 0 })
  const v = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3() }), [])

  useEffect(() => {
    if (!visible) return
    state.current.until = performance.now() + SWAY_MS
    lifeRef.current?.wake()
    if (hover) lifeRef.current?.poke("chair")
    invalidate()
  }, [hover, visible, invalidate, lifeRef])

  useFrame(({ camera, size, gl, scene }, delta) => {
    const s = state.current
    const cam = camera as THREE.PerspectiveCamera
    const dt = Math.min(delta, MAX_STEP)
    const now = performance.now()
    const f = flightRef.current

    if (!f) {
      s.clock += dt
      const resting = !hover && now > s.until
      s.energy = THREE.MathUtils.damp(s.energy, resting ? 0 : 1, resting ? 0.8 : 2, dt)
      const p = pointer.current
      const yaw = -0.05 + (hover ? p.x * 0.5 : Math.sin(s.clock * 0.35) * 0.32 * s.energy)
      const pitch = hover ? p.y * 0.12 : 0
      const before = s.yaw + s.pitch + s.zoom
      s.yaw = THREE.MathUtils.damp(s.yaw, yaw, 3, dt)
      s.pitch = THREE.MathUtils.damp(s.pitch, pitch, 3, dt)
      s.zoom = THREE.MathUtils.damp(s.zoom, hover ? 1.07 : 1, 4, dt)
      // Keep drawing only while something is still travelling.
      if (visible && (!resting || Math.abs(s.yaw + s.pitch + s.zoom - before) > 0.00002)) invalidate()
    }

    // Step back on narrow cards so the whole model fits, and leave room for the caption.
    const cardW = f ? f.card.width : size.width
    const cardH = f ? f.card.height : size.height
    const fit = Math.min(1, cardW / cardH / 1.45)
    const scale = fit * 0.72 * s.zoom
    const lift = (1 - fit) * 0.55 + 0.06
    const place = (from: THREE.Vector3, out: THREE.Vector3) => {
      out.set(from.x, from.y - lift, from.z).divideScalar(scale)
      const flat = Math.hypot(out.x, out.z)
      const a = s.pitch
      const [y, r] = [out.y * Math.cos(a) + flat * Math.sin(a), flat * Math.cos(a) - out.y * Math.sin(a)]
      if (flat > 0) out.set((out.x / flat) * r, y, (out.z / flat) * r)
      return out.applyAxisAngle(UP, -s.yaw).add(VIEW.pivot)
    }
    place(VIEW.offset, v.pos)
    place(VIEW.look, v.look)

    if (!f) {
      cam.position.copy(v.pos)
      cam.lookAt(v.look)
      return
    }

    /*
     * In flight the canvas already covers the window, and only a card-sized
     * hole in the overlay shows it. The view offset lines the picture up with
     * where the card was, then both open out together.
     */
    if (!s.started) s.started = now
    const t = Math.min(1, (now - s.started) / FLIGHT_MS)
    const open = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
    const lerp = THREE.MathUtils.lerp
    cam.position.lerpVectors(v.pos, v.a.fromArray(HOME.camera), open)
    cam.lookAt(v.look.lerp(v.b.fromArray(HOME.target), open))
    cam.fov = lerp(LENS, landingFov(FOV), open)
    const [fullW, fullH] = [lerp(f.card.width, size.width, open), lerp(f.card.height, size.height, open)]
    cam.aspect = fullW / fullH
    cam.setViewOffset(fullW, fullH, lerp(-f.card.left, 0, open), lerp(-f.card.top, 0, open), size.width, size.height)
    growOverlay(f.card, open)

    if (t < 1) return invalidate()
    // Copy the last frame before the browser clears it, then change pages underneath.
    gl.render(scene, cam)
    freezeOverlay(gl.domElement)
    flightRef.current = null
    f.onLanded()
  })
  return null
}

/** Reports once the room has really been drawn, so the still image can go. */
function FirstFrame({ onReady }: { onReady: () => void }) {
  const frames = useRef(0)
  const invalidate = useThree((s) => s.invalidate)
  useFrame(() => {
    if (frames.current > 2) return
    if (++frames.current === 3) onReady()
    else invalidate()
  })
  return null
}

export interface DioramaProps {
  hover: boolean
  visible: boolean
  pointer: RefObject<{ x: number; y: number }>
  flightRef: RefObject<Flight | null>
}

export default function RoomDiorama({ look, onReady, storeRef, ...rig }: DioramaProps & { look: Look; onReady: () => void; storeRef: RefObject<RootState | null> }) {
  const life = useRef<Life | null>(null)
  return (
    <SceneCanvas
      frameloop="demand"
      shadows="percentage"
      maxDpr={1.75}
      camera={{ position: [3.9, 3.0, 3.9], fov: LENS, near: 0.1, far: 40 }}
      onCreated={(s) => void (storeRef.current = s)}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ pointerEvents: "none" }}
    >
      <Heartbeat visible={rig.visible} still={false} lifeRef={life}>
        <Rig {...rig} lifeRef={life} />
        <Scene look={look} />
        <FirstFrame onReady={onReady} />
      </Heartbeat>
    </SceneCanvas>
  )
}
