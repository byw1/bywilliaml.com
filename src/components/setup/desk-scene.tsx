"use client"

import * as THREE from "three"
import { SceneCanvas } from "@/components/three/scene-canvas"
import { useEffect, useRef, useState, type RefObject } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import { Html, OrbitControls } from "@react-three/drei"
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib"
import { GEAR, type GearId } from "@/app/setup/gear"
import { flightInProgress, landOverlay } from "./flight"
import type { Look } from "./la-sky"
import { FOCUS, FOV, HOME } from "./poses"
import { Heartbeat, MAX_STEP, Scene, type Life } from "./scene"

const home = { target: new THREE.Vector3(...HOME.target), camera: new THREE.Vector3(...HOME.camera) }

/** Turns and zooms the room from the keyboard. */
export type StageKey = "left" | "right" | "up" | "down" | "in" | "out"

function Hotspots({ active, onSelect }: { active: GearId | null; onSelect: (id: GearId) => void }) {
  return GEAR.map((item, i) => {
    const on = active === item.id
    return (
      <Html key={item.id} position={FOCUS[item.id].hotspot} center zIndexRange={[20, 0]}>
        {/* The list beside the room has the same nine buttons, so these stay out of the tab order. */}
        <button
          tabIndex={-1}
          aria-hidden
          onClick={() => onSelect(item.id)}
          className={`relative flex items-center gap-2 whitespace-nowrap rounded-full border text-[11px] font-medium backdrop-blur-md transition-all duration-300 before:absolute before:-inset-2 before:content-[''] motion-reduce:transition-none ${
            on ? "border-white/60 bg-white px-2.5 py-1 text-black" : "border-white/25 bg-black/60 p-0 text-white hover:bg-black/80"
          }`}
        >
          <span className={`grid place-items-center rounded-full text-[10px] tabular-nums ${on ? "size-4 bg-black text-white" : "size-6"}`}>
            {i + 1}
          </span>
          {on && <span className="pr-0.5">{item.name}</span>}
        </button>
      </Html>
    )
  })
}

/** Eases camera + orbit target toward the selected item (or home), then lets go. */
function CameraRig({ active, still, keysRef }: { active: GearId | null; still: boolean; keysRef: RefObject<((key: StageKey) => void) | null> }) {
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null
  const { camera, invalidate } = useThree()
  const goal = useRef({ target: home.target.clone(), camera: home.camera.clone(), moving: true, speed: 1.6 })
  const first = useRef(true)

  useEffect(() => {
    const f = active ? FOCUS[active] : null
    goal.current = {
      target: f ? new THREE.Vector3(...f.target) : home.target.clone(),
      camera: f ? new THREE.Vector3(...f.camera) : home.camera.clone(),
      moving: true,
      speed: first.current ? 1.6 : 3.2,
    }
    first.current = false
    invalidate()
  }, [active, invalidate])

  useEffect(() => {
    if (!controls) return
    const stop = () => (goal.current.moving = false)
    controls.addEventListener("start", stop)
    invalidate()
    return () => controls.removeEventListener("start", stop)
  }, [controls, invalidate])

  useEffect(() => {
    if (!controls) return
    keysRef.current = (key) => {
      const g = goal.current
      // Build on where the camera is heading, so quick presses add up.
      const from = g.moving ? g.camera : camera.position.clone()
      const target = g.moving ? g.target : controls.target.clone()
      const s = new THREE.Spherical().setFromVector3(from.clone().sub(target))
      if (key === "left") s.theta -= 0.25
      if (key === "right") s.theta += 0.25
      if (key === "up") s.phi -= 0.15
      if (key === "down") s.phi += 0.15
      if (key === "in") s.radius *= 0.85
      if (key === "out") s.radius /= 0.85
      s.theta = THREE.MathUtils.clamp(s.theta, controls.minAzimuthAngle, controls.maxAzimuthAngle)
      s.phi = THREE.MathUtils.clamp(s.phi, controls.minPolarAngle, controls.maxPolarAngle)
      s.radius = THREE.MathUtils.clamp(s.radius, controls.minDistance, controls.maxDistance)
      goal.current = { target, camera: new THREE.Vector3().setFromSpherical(s).add(target), moving: true, speed: 6 }
      invalidate()
    }
    return () => void (keysRef.current = null)
  }, [controls, camera, invalidate, keysRef])

  useFrame((state, delta) => {
    const c = state.controls as unknown as OrbitControlsImpl | null
    const g = goal.current
    if (!c || !g.moving) return
    const p = state.camera.position
    const k = still ? 1 : 1 - Math.exp(-g.speed * Math.min(delta, MAX_STEP))
    c.target.lerp(g.target, k)
    p.lerp(g.camera, k)
    if (p.distanceTo(g.camera) < 0.003) {
      p.copy(g.camera)
      c.target.copy(g.target)
      g.moving = false
    }
    c.update()
    state.invalidate()
  })
  return null
}

/** Once the room is really on screen, hand over from the About page's frozen frame. */
function Landing({ onReady }: { onReady: () => void }) {
  const frames = useRef(0)
  const { gl, invalidate } = useThree()
  useFrame(() => {
    if (frames.current > 3) return
    if (++frames.current < 4) return invalidate()
    onReady()
    const stage = gl.domElement.closest<HTMLElement>("[data-stage]")
    if (stage) landOverlay(stage)
  })
  return null
}

export default function DeskScene({
  active,
  onSelect,
  look,
  still,
  visible,
  keysRef,
  onReady,
}: {
  active: GearId | null
  onSelect: (id: GearId | null) => void
  look: Look
  still: boolean
  visible: boolean
  keysRef: RefObject<((key: StageKey) => void) | null>
  onReady: () => void
}) {
  // Arriving through the mini room, we are already standing at the desk.
  const [start] = useState<[number, number, number]>(() => (still || flightInProgress() ? HOME.camera : [3.6, 2.6, 2.6]))
  const life = useRef<Life | null>(null)
  const wake = () => life.current?.wake()

  return (
    <SceneCanvas
      frameloop="demand"
      shadows="percentage"
      maxDpr={1.75}
      camera={{ position: start, fov: FOV, near: 0.05, far: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onPointerMissed={() => onSelect(null)}
      onPointerMove={wake}
      onPointerDown={wake}
    >
      <Heartbeat visible={visible} still={still} lifeRef={life}>
        <Scene look={look} active={active} onSelect={onSelect} />
      </Heartbeat>
      <Hotspots active={active} onSelect={onSelect} />
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping={!still}
        dampingFactor={0.08}
        minDistance={0.6}
        maxDistance={4.8}
        minPolarAngle={0.35}
        maxPolarAngle={1.45}
        minAzimuthAngle={-0.6}
        maxAzimuthAngle={1.35}
        target={HOME.target}
      />
      <CameraRig active={active} still={still} keysRef={keysRef} />
      <Landing onReady={onReady} />
    </SceneCanvas>
  )
}
