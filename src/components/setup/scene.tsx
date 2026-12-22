"use client"

import * as THREE from "three"
import { createContext, use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import { Environment, Lightformer, RoundedBox } from "@react-three/drei"
import type { GearId } from "@/app/setup/gear"
import type { Look } from "./la-sky"
import { DESK_Y, FOCUS } from "./poses"
import { editorScreen, glowTexture, laptopScreen, siteScreen, streamDeckScreen, windowView, woodTexture } from "./screens"

/*
 * William's room, modelled from primitives so the page downloads no assets:
 * every object is boxes, cylinders and spheres, and everything with a picture
 * on it is painted at runtime (see screens.ts). Units are roughly metres.
 *
 * Nothing here redraws on its own. Canvases run with frameloop="demand": the
 * heartbeat below ticks the room for a while after the visitor does something,
 * then stops, and with it all rendering.
 */

/* ---------- heartbeat ---------- */

const TICKS_PER_SECOND = 20
const AWAKE_MS = 14_000
/** A frame after a pause reports the whole pause as its delta; never step further than this. */
export const MAX_STEP = 1 / 24

export interface Life {
  /** Seconds the room has been awake. Starts at a moment that looks good frozen. */
  time: number
  tick: number
  /** When each item was last picked, in `time`. */
  poked: Partial<Record<GearId, number>>
  still: boolean
  wake: () => void
  poke: (id: GearId) => void
}

const LifeContext = createContext<RefObject<Life> | null>(null)
const useLife = () => use(LifeContext)!

export function Heartbeat({ visible, still, lifeRef, children }: { visible: boolean; still: boolean; lifeRef: RefObject<Life | null>; children: ReactNode }) {
  const invalidate = useThree((s) => s.invalidate)
  const life = useRef<Life>({ time: 6, tick: 0, poked: {}, still, wake: () => {}, poke: () => {} })

  useEffect(() => {
    const l = life.current
    let timer = 0
    let sleepAt = 0
    const stop = () => {
      clearInterval(timer)
      timer = 0
    }
    l.still = still
    l.wake = () => {
      invalidate()
      if (still || !visible) return
      sleepAt = performance.now() + AWAKE_MS
      if (timer) return
      timer = window.setInterval(() => {
        if (document.hidden) return
        if (performance.now() > sleepAt) return stop()
        l.time += 1 / TICKS_PER_SECOND
        l.tick++
        invalidate()
      }, 1000 / TICKS_PER_SECOND)
    }
    l.poke = (id) => {
      l.poked[id] = l.time
      l.wake()
    }
    lifeRef.current = l
    l.wake()
    return stop
  }, [visible, still, invalidate, lifeRef])

  return <LifeContext value={life as RefObject<Life>}>{children}</LifeContext>
}

/** Runs once per tick, not once per frame. */
function useTick(fn: (life: Life) => void) {
  const life = useLife()
  const last = useRef(-1)
  useFrame(() => {
    if (last.current === life.current.tick) return
    last.current = life.current.tick
    fn(life.current)
  })
}

/* ---------- light ---------- */

const WINDOW = { x: -1.5, y: 1.52, z: -1.4, w: 0.98, h: 1.0 }

/** Shadows only move when something does, so they are drawn on request. */
function useShadowRefresh() {
  const get = useThree((s) => s.get)
  return useCallback(() => {
    const { shadowMap } = get().gl
    shadowMap.autoUpdate = false
    shadowMap.needsUpdate = true
  }, [get])
}

function Lights({ look }: { look: Look }) {
  const sun = useRef<THREE.DirectionalLight>(null)
  const lamp = useRef<THREE.SpotLight>(null)
  const invalidate = useThree((s) => s.invalidate)
  const refresh = useShadowRefresh()

  useLayoutEffect(() => {
    for (const light of [sun.current, lamp.current]) light?.target.updateMatrixWorld()
    refresh()
    invalidate()
  }, [look, refresh, invalidate])

  return (
    <>
      <hemisphereLight args={[look.fill, "#5a4030", look.fillPower]} />
      {/* through the window and across the desk */}
      <directionalLight
        ref={sun}
        color={look.sun}
        intensity={look.sunPower}
        position={[WINDOW.x - 2.7, WINDOW.y + 1.2, WINDOW.z + 1.15]}
        target-position={[0.1, 0.8, -2.05]}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.012}
        shadow-camera-left={-2.2}
        shadow-camera-right={2.2}
        shadow-camera-top={2}
        shadow-camera-bottom={-2}
        shadow-camera-near={0.5}
        shadow-camera-far={9}
      />
      {/* the room's own lamp: high, warm, from over the viewer's shoulder */}
      <spotLight
        ref={lamp}
        color="#ffe2bd"
        intensity={look.lampPower}
        position={[1.5, 3.3, 1.5]}
        target-position={[-0.1, 0.6, -1.2]}
        angle={0.72}
        penumbra={0.9}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.015}
        shadow-radius={5}
        shadow-camera-near={1}
        shadow-camera-far={8}
      />
      {/* what the screens and the LED strip throw forward */}
      <pointLight position={[0, 1.2, -1.42]} intensity={0.5 + look.led * 0.7} distance={2.4} color="#a99bff" />
      {[-0.36, 0.36].map((x) => (
        <pointLight key={x} position={[x, 1.1, -1.9]} intensity={look.led * 0.45} distance={2.2} color="#8b5cf6" />
      ))}
      <Environment resolution={128} frames={1} environmentIntensity={look.env}>
        <Lightformer form="rect" intensity={2.2} position={[0, 3, 1]} scale={[4, 1.4, 1]} rotation={[Math.PI / 2, 0, 0]} />
        <Lightformer form="rect" intensity={1.6} color="#c4b5fd" position={[-3, 1.4, -1]} scale={[2, 2, 1]} rotation={[0, Math.PI / 2, 0]} />
        <Lightformer form="rect" intensity={1.2} position={[3, 1.6, 1]} scale={[2, 2, 1]} rotation={[0, -Math.PI / 2, 0]} />
        <Lightformer form="rect" intensity={0.7} position={[0, 1.4, 4]} scale={[4, 1.5, 1]} rotation={[0, Math.PI, 0]} />
      </Environment>
    </>
  )
}

/* ---------- the shell ---------- */

/** The left wall, with a real hole for the window so sunlight comes through it. */
function windowWall() {
  const rect = (path: THREE.Path, z0: number, z1: number, y0: number, y1: number) =>
    path.moveTo(z0, y0).lineTo(z1, y0).lineTo(z1, y1).lineTo(z0, y1).closePath()
  const { z, y, w, h } = WINDOW
  const shape = new THREE.Shape()
  rect(shape, -0.55, 2.15, 0, 2.4) // drawn facing +x, where the shape's x runs along -z
  const hole = new THREE.Path()
  rect(hole, -z - w / 2, -z + w / 2, y - h / 2, y + h / 2)
  shape.holes.push(hole)
  return new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false })
}

function Window({ look }: { look: Look }) {
  const view = useMemo(() => windowView(look), [look])
  useEffect(() => () => view.dispose(), [view])
  const frame = <meshStandardMaterial color="#e9e4dc" roughness={0.55} />
  const { x, y, z, w, h } = WINDOW
  return (
    <group position={[x, y, z]}>
      <mesh position={[-0.12, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[w + 0.5, h + 0.5]} />
        <meshBasicMaterial map={view} toneMapped={false} />
      </mesh>
      {[-1, 0, 1].map((s) => (
        <mesh key={s} position={[-0.03, 0, (s * w) / 2]}>
          <boxGeometry args={[0.09, h + 0.04, s ? 0.045 : 0.022]} />
          {frame}
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[-0.015, (s * h) / 2, 0]}>
          <boxGeometry args={[s < 0 ? 0.16 : 0.12, 0.045, w + 0.1]} />
          {frame}
        </mesh>
      ))}
    </group>
  )
}

/** Lets the stand-in ceiling and corner block the sun (an orthographic light) but not the lamp. */
function sunOnly(this: THREE.Object3D, _gl: unknown, _o: unknown, _cam: unknown, light: THREE.Camera) {
  const { geometry } = this as THREE.Mesh
  geometry.setDrawRange(0, (light as THREE.OrthographicCamera).isOrthographicCamera ? Infinity : 0)
}

/** A cut-away of the room: a floor and two walls, open toward the viewer like a dollhouse. */
function Shell({ look }: { look: Look }) {
  const floor = useMemo(() => woodTexture("#8a5f3e", "#3d2412", 9, 5), [])
  const glow = useMemo(() => glowTexture(), [])
  const left = useMemo(() => windowWall(), [])
  useEffect(
    () => () => {
      floor.dispose()
      glow.dispose()
      left.dispose()
    },
    [floor, glow, left],
  )
  const wall = <meshStandardMaterial color="#6f687e" roughness={0.94} />
  return (
    <group>
      <mesh position={[0.1, -0.03, -0.8]}>
        <boxGeometry args={[3.4, 0.06, 2.7]} />
        <meshStandardMaterial map={floor} roughness={0.55} />
      </mesh>
      <mesh position={[0.1, -0.16, -0.8]}>
        <boxGeometry args={[3.48, 0.2, 2.78]} />
        <meshStandardMaterial color="#17151c" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0.1, 1.2, -2.1]}>
        <boxGeometry args={[3.4, 2.4, 0.1]} />
        {wall}
      </mesh>
      <mesh geometry={left} position={[WINDOW.x - 0.1, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        {wall}
      </mesh>
      <Window look={look} />
      {/* baseboards */}
      <mesh position={[0.15, 0.045, -2.04]}>
        <boxGeometry args={[3.3, 0.09, 0.02]} />
        <meshStandardMaterial color="#8d8799" roughness={0.6} />
      </mesh>
      <mesh position={[-1.49, 0.045, -0.75]}>
        <boxGeometry args={[0.02, 0.09, 2.6]} />
        <meshStandardMaterial color="#8d8799" roughness={0.6} />
      </mesh>
      {/* a ceiling and an outside corner: invisible, but they keep the sun to the window */}
      {[
        { at: [0.1, 2.45, -0.8], size: [3.4, 0.1, 2.9] },
        { at: [-1.75, 1.2, -2.3], size: [0.4, 2.6, 0.7] },
        // and a stray square that would slip under the right monitor onto the wall
        { at: [0.92, 0.64, -2.0], size: [0.24, 0.34, 0.06] },
      ].map(({ at, size }, i) => (
        <mesh key={i} position={at as [number, number, number]} userData={{ blocker: true }} onBeforeShadow={sunOnly}>
          <boxGeometry args={size as [number, number, number]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
      ))}
      {/* LED strip behind the monitors */}
      <mesh position={[0, 1.14, -2.045]}>
        <planeGeometry args={[2.9, 1.7]} />
        <meshBasicMaterial map={glow} color="#7c3aed" transparent opacity={look.led * 0.75} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* rug */}
      <mesh position={[0.1, 0.006, -0.62]}>
        <cylinderGeometry args={[1.0, 1.0, 0.012, 64]} />
        <meshStandardMaterial color="#6d6480" roughness={1} />
      </mesh>
      <mesh position={[0.1, 0.0125, -0.62]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.88, 0.92, 64]} />
        <meshStandardMaterial color="#a79fbd" roughness={1} />
      </mesh>
    </group>
  )
}

/* ---------- objects ---------- */

function Selectable({ id, active, onSelect, children }: { id: GearId; active: GearId | null; onSelect?: (id: GearId) => void; children: ReactNode }) {
  const group = useRef<THREE.Group>(null)
  const [hover, setHover] = useState(false)
  const life = useLife()
  const invalidate = useThree((s) => s.invalidate)
  const [px, py, pz] = FOCUS[id].target
  const goal = hover || active === id ? 1.035 : 1

  useEffect(() => invalidate(), [goal, invalidate])
  useFrame((_, dt) => {
    const g = group.current
    if (!g || g.scale.x === goal) return
    let s = THREE.MathUtils.damp(g.scale.x, goal, 10, Math.min(dt, MAX_STEP))
    if (life.current.still || Math.abs(s - goal) < 0.0005) s = goal
    g.scale.setScalar(s)
    // Grow around the item itself, not the middle of the room.
    g.position.set(px * (1 - s), py * (1 - s), pz * (1 - s))
    invalidate()
  })
  useEffect(() => () => void (document.body.style.cursor = ""), [])

  if (!onSelect) return <group ref={group}>{children}</group>
  return (
    <group
      ref={group}
      onClick={(e) => {
        e.stopPropagation()
        // Picking the same thing twice should still get a reaction out of it.
        if (active === id) life.current.poke(id)
        onSelect(id)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHover(true)
        document.body.style.cursor = "pointer"
      }}
      onPointerOut={() => {
        setHover(false)
        document.body.style.cursor = ""
      }}
    >
      {children}
    </group>
  )
}

const metal = <meshStandardMaterial color="#5a5a63" metalness={0.75} roughness={0.35} />
const black = <meshStandardMaterial color="#232327" metalness={0.35} roughness={0.42} />
const alu = <meshStandardMaterial color="#a9abb3" metalness={0.8} roughness={0.32} />
const silver = <meshStandardMaterial color="#c9ccd3" metalness={0.8} roughness={0.3} />

function Monitor({ x, rotY, screen }: { x: number; rotY: number; screen: THREE.Texture }) {
  return (
    <group position={[x, 0, -1.78]} rotation={[0, rotY, 0]}>
      <RoundedBox args={[0.72, 0.42, 0.03]} radius={0.008} position={[0, 1.12, 0]}>
        {black}
      </RoundedBox>
      <mesh position={[0, 1.12, 0.0161]}>
        <planeGeometry args={[0.702, 0.395]} />
        <meshBasicMaterial map={screen} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.94, -0.04]}>
        <boxGeometry args={[0.05, 0.36, 0.03]} />
        {metal}
      </mesh>
      <RoundedBox args={[0.24, 0.015, 0.18]} radius={0.006} position={[0, DESK_Y + 0.01, -0.02]}>
        {metal}
      </RoundedBox>
    </group>
  )
}

function Desk() {
  const wood = useMemo(() => woodTexture("#7b4f30", "#371d0d", 0, 23), [])
  useEffect(() => () => wood.dispose(), [wood])
  return (
    <group>
      <RoundedBox args={[1.9, 0.045, 0.82]} radius={0.012} position={[0, DESK_Y - 0.02, -1.45]}>
        <meshStandardMaterial map={wood} roughness={0.42} />
      </RoundedBox>
      <RoundedBox args={[0.98, 0.005, 0.38]} radius={0.002} position={[0.02, DESK_Y + 0.005, -1.25]}>
        <meshStandardMaterial color="#2b2a31" roughness={0.95} />
      </RoundedBox>
      {[-0.8, 0.8].map((x) => (
        <group key={x}>
          <mesh position={[x, DESK_Y / 2, -1.45]}>
            <boxGeometry args={[0.07, DESK_Y - 0.04, 0.07]} />
            {metal}
          </mesh>
          <mesh position={[x, 0.015, -1.45]}>
            <boxGeometry args={[0.08, 0.03, 0.7]} />
            {metal}
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Key positions for a full-size board: x, z, width, depth, in metres from its centre. */
const KEYS: [number, number, number, number][] = (() => {
  const out: [number, number, number, number][] = []
  const gap = 0.0028
  const row = (widths: number[], left: number, width: number, z: number, d: number) => {
    const unit = (width - gap * (widths.length - 1)) / widths.reduce((a, b) => a + b, 0)
    let x = left
    for (const w of widths) {
      out.push([x + (w * unit) / 2, z, w * unit, d])
      x += w * unit + gap
    }
  }
  const main = [
    Array(14).fill(1),
    [...Array(13).fill(1), 1.8],
    [1.5, ...Array(12).fill(1), 1.3],
    [1.8, ...Array(11).fill(1), 2],
    [2.3, ...Array(10).fill(1), 2.6],
    [1.2, 1.2, 1.2, 1.4, 5.6, 1.4, 1.2, 1.2],
  ]
  const depths = [0.011, 0.0165, 0.0165, 0.0165, 0.0165, 0.0165]
  let z = -0.0565
  main.forEach((widths, r) => {
    const d = depths[r]
    row(widths, -0.206, 0.272, z + d / 2, d)
    if (r !== 3) row([1, 1, 1], 0.074, 0.05, z + d / 2, d)
    row([1, 1, 1, 1], 0.132, 0.074, z + d / 2, d)
    z += d + gap
  })
  return out
})()

/** MX Keys, with its white backlight and a wave of colour that crosses the board. */
function Keyboard() {
  const caps = useRef<THREE.InstancedMesh>(null)
  const lights = useRef<THREE.InstancedMesh>(null)
  const scratch = useMemo(() => ({ m: new THREE.Matrix4(), c: new THREE.Color(), q: new THREE.Quaternion() }), [])

  const paint = (life: Life) => {
    const [a, b] = [caps.current, lights.current]
    if (!a || !b) return
    const { m, c, q } = scratch
    // A new wave every few seconds, or right away when the keyboard is picked.
    const beat = Math.floor(life.time / 3) * 3
    const poked = life.poked.keyboard ?? -1
    const wave = (life.time - Math.max(beat, poked)) * 0.15
    KEYS.forEach(([x, z, w, d], i) => {
      const near = Math.exp(-(((Math.hypot(x, z * 1.6) - wave) / 0.05) ** 2))
      const y = 0.0128 - near * 0.0022
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, 0.004, d))
      a.setMatrixAt(i, m)
      m.compose(new THREE.Vector3(x, y + 0.0022, z), q, new THREE.Vector3(Math.min(w * 0.34, 0.009), 0.0003, d * 0.3))
      b.setMatrixAt(i, m)
      c.setHSL((0.72 + x * 1.1 + 1) % 1, near, 0.62 + near * 0.05).multiplyScalar(0.8 + near * 1.4)
      b.setColorAt(i, c)
      c.setHSL((0.72 + x * 1.1 + 1) % 1, near * 0.75, 0.055 + near * 0.32)
      a.setColorAt(i, c)
    })
    for (const mesh of [a, b]) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
  useTick(paint)

  return (
    <group position={[-0.05, DESK_Y + 0.016, -1.25]} rotation={[0.05, 0, 0]}>
      <RoundedBox args={[0.43, 0.02, 0.13]} radius={0.006}>
        <meshStandardMaterial color="#4a4a50" metalness={0.5} roughness={0.42} />
      </RoundedBox>
      <instancedMesh ref={caps} args={[undefined, undefined, KEYS.length]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={lights} args={[undefined, undefined, KEYS.length]} frustumCulled={false}>
        <boxGeometry />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

function Mouse() {
  return (
    <group position={[0.34, DESK_Y + 0.008, -1.22]} rotation={[0, -0.15, 0]}>
      <mesh scale={[0.037, 0.036, 0.062]}>
        <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#3d3d44" roughness={0.5} />
      </mesh>
      {/* thumb rest, the Master's giveaway */}
      <mesh position={[-0.028, 0, 0.008]} scale={[0.024, 0.014, 0.042]}>
        <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#333339" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.03, -0.032]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0085, 0.0085, 0.008, 20]} />
        {silver}
      </mesh>
    </group>
  )
}

function Speakers() {
  const cones = useRef<(THREE.Mesh | null)[]>([])
  useTick((life) => {
    // A four-on-the-floor thump, harder for a few seconds after being picked.
    const loud = life.time - (life.poked.speakers ?? -99) < 5 ? 1 : 0.3
    const kick = life.still ? 0 : Math.exp(-((life.time * 2) % 1) * 5) * loud
    cones.current.forEach((c, i) => c?.scale.setScalar(1 + kick * (i === 2 ? 0.16 : 0.12)))
  })
  const cone = (i: number, r: number) => (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[r * 1.16, r * 1.16, 0.004, 32]} />
        {metal}
      </mesh>
      <mesh ref={(m) => void (cones.current[i] = m)} position={[0, 0, 0.003]}>
        <circleGeometry args={[r, 32]} />
        <meshStandardMaterial color="#34343a" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0, 0.004]}>
        <sphereGeometry args={[r * 0.32, 20, 10]} />
        {black}
      </mesh>
    </group>
  )
  return (
    <>
      {[-0.88, 0.88].map((x, i) => (
        <group key={x} position={[x, DESK_Y + 0.105, -1.78]} rotation={[0, -Math.sign(x) * 0.3, 0]}>
          <RoundedBox args={[0.085, 0.2, 0.09]} radius={0.01}>
            {black}
          </RoundedBox>
          <group position={[0, 0.02, 0.046]}>{cone(i, 0.028)}</group>
        </group>
      ))}
      <group position={[0.5, 0.155, -1.72]}>
        <RoundedBox args={[0.26, 0.3, 0.28]} radius={0.015}>
          {black}
        </RoundedBox>
        <group position={[0, 0, 0.141]}>{cone(2, 0.082)}</group>
      </group>
    </>
  )
}

const CHAIR_REST = -0.35

/** The Leap. Pick it and it spins, then settles facing the desk again. */
function Chair() {
  const seat = useRef<THREE.Group>(null)
  const speed = useRef(0)
  const lastPoke = useRef<number | undefined>(undefined)
  const life = useLife()
  const invalidate = useThree((s) => s.invalidate)
  const refresh = useShadowRefresh()

  useFrame((_, delta) => {
    const g = seat.current
    if (!g || life.current.still) return
    if (life.current.poked.chair !== lastPoke.current) {
      lastPoke.current = life.current.poked.chair
      speed.current = 11
    }
    if (!speed.current) return
    const dt = Math.min(delta, MAX_STEP)
    speed.current = THREE.MathUtils.damp(speed.current, 0, 0.9, dt)
    if (speed.current > 1.4) {
      g.rotation.y += speed.current * dt
    } else {
      // Coast forward to the next time it faces the desk.
      const goal = Math.ceil((g.rotation.y - CHAIR_REST) / (Math.PI * 2) - 0.02) * Math.PI * 2 + CHAIR_REST
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, goal, 1.5, dt)
      speed.current = 1.4
      if (Math.abs(goal - g.rotation.y) < 0.004) {
        g.rotation.y = CHAIR_REST
        speed.current = 0
      }
    }
    refresh()
    invalidate()
  })

  const fabric = <meshStandardMaterial color="#454350" roughness={0.92} />
  return (
    <group position={[0.05, 0.012, -0.62]}>
      <group rotation={[0, CHAIR_REST, 0]}>
        {Array.from({ length: 5 }, (_, i) => (
          <group key={i} rotation={[0, (i / 5) * Math.PI * 2, 0]}>
            <RoundedBox args={[0.34, 0.03, 0.05]} radius={0.01} position={[0.17, 0.075, 0]} rotation={[0, 0, -0.08]}>
              {black}
            </RoundedBox>
            <mesh position={[0.33, 0.03, 0]}>
              <sphereGeometry args={[0.03, 16, 12]} />
              {black}
            </mesh>
          </group>
        ))}
      </group>
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.025, 0.03, 0.4, 20]} />
        {metal}
      </mesh>
      <group ref={seat} rotation={[0, CHAIR_REST, 0]}>
        <RoundedBox args={[0.2, 0.05, 0.24]} radius={0.015} position={[0, 0.44, 0]}>
          {black}
        </RoundedBox>
        <RoundedBox args={[0.52, 0.08, 0.5]} radius={0.035} position={[0, 0.5, 0]}>
          {fabric}
        </RoundedBox>
        {/* the Leap's flexing back */}
        <RoundedBox args={[0.47, 0.62, 0.06]} radius={0.028} position={[0, 0.94, 0.25]} rotation={[0.12, 0, 0]}>
          {fabric}
        </RoundedBox>
        <RoundedBox args={[0.4, 0.5, 0.03]} radius={0.012} position={[0, 0.92, 0.287]} rotation={[0.12, 0, 0]}>
          {black}
        </RoundedBox>
        <RoundedBox args={[0.07, 0.3, 0.04]} radius={0.012} position={[0, 0.58, 0.26]} rotation={[0.12, 0, 0]}>
          {black}
        </RoundedBox>
        {[-0.29, 0.29].map((x) => (
          <group key={x}>
            <mesh position={[x * 0.8, 0.46, 0.02]}>
              <boxGeometry args={[0.14, 0.02, 0.05]} />
              {black}
            </mesh>
            <mesh position={[x, 0.59, 0.02]}>
              <boxGeometry args={[0.03, 0.27, 0.04]} />
              {black}
            </mesh>
            <RoundedBox args={[0.08, 0.028, 0.25]} radius={0.012} position={[x, 0.73, 0]}>
              {black}
            </RoundedBox>
          </group>
        ))}
      </group>
    </group>
  )
}

/** Which Stream Deck key is down at a given moment: one every so often, or a run after it's picked. */
function pressedKey(life: Life) {
  if (life.still) return -1
  const since = life.time - (life.poked.streamdeck ?? -99)
  if (since < 1.5) return Math.floor(since * 10)
  const beat = Math.floor(life.time / 1.3)
  return life.time % 1.3 < 0.25 ? (beat * 7) % 15 : -1
}

/** The room and everything in it. Without `onSelect` it is a picture rather than a control. */
export function Scene({ look, active = null, onSelect }: { look: Look; active?: GearId | null; onSelect?: (id: GearId) => void }) {
  const root = useRef<THREE.Group>(null)
  const life = useLife()
  const pressed = useRef(-2)
  const screens = useMemo(
    () => ({ editor: editorScreen(), site: siteScreen(), laptop: laptopScreen(), deck: streamDeckScreen() }),
    [],
  )
  useEffect(() => () => Object.values(screens).forEach((s) => s.texture.dispose()), [screens])

  useTick((l) => {
    // The screens take turns, so no single frame uploads more than one of them.
    const turn = l.tick % 3
    if (l.tick === 0 || turn === 0) screens.editor.draw(l.time)
    if (l.tick === 0 || turn === 1) screens.site.draw(l.time)
    if (l.tick === 0 || turn === 2) screens.laptop.draw(l.time)
    const key = pressedKey(l)
    if (key !== pressed.current) {
      pressed.current = key
      screens.deck.draw(key)
    }
  })

  useEffect(() => {
    if (active) life.current.poke(active)
  }, [active, life])

  useLayoutEffect(() => {
    root.current?.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const lit = !(mesh.material as THREE.MeshBasicMaterial).isMeshBasicMaterial
      mesh.receiveShadow = lit
      mesh.castShadow = lit || mesh.userData.blocker === true
    })
  }, [])

  return (
    <>
      <Lights look={look} />
      <group ref={root}>
        <Shell look={look} />
        <Desk />

        <Selectable id="monitors" active={active} onSelect={onSelect}>
          <Monitor x={-0.37} rotY={0.16} screen={screens.editor.texture} />
          <Monitor x={0.37} rotY={-0.16} screen={screens.site.texture} />
        </Selectable>

        <Selectable id="macbook" active={active} onSelect={onSelect}>
          {/* open on the desk to the right of the keyboard, angled toward the chair */}
          <group position={[0.72, DESK_Y + 0.008, -1.38]} rotation={[0, -0.42, 0]}>
            <RoundedBox args={[0.31, 0.012, 0.22]} radius={0.004}>
              {alu}
            </RoundedBox>
            {/* keyboard well and trackpad */}
            <mesh position={[0, 0.0065, -0.03]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.27, 0.1]} />
              <meshStandardMaterial color="#1b1b1e" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.0065, 0.068]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.12, 0.07]} />
              <meshStandardMaterial color="#8f9198" metalness={0.6} roughness={0.35} />
            </mesh>
            {/* lid, hinged at the back edge and tipped back a little past upright */}
            <group position={[0, 0.006, -0.108]} rotation={[-0.3, 0, 0]}>
              <RoundedBox args={[0.31, 0.21, 0.008]} radius={0.004} position={[0, 0.105, -0.004]}>
                {alu}
              </RoundedBox>
              <mesh position={[0, 0.105, 0.0005]}>
                <planeGeometry args={[0.296, 0.197]} />
                <meshBasicMaterial map={screens.laptop.texture} toneMapped={false} />
              </mesh>
            </group>
          </group>
        </Selectable>

        <Selectable id="keyboard" active={active} onSelect={onSelect}>
          <Keyboard />
        </Selectable>

        <Selectable id="mouse" active={active} onSelect={onSelect}>
          <Mouse />
        </Selectable>

        <Selectable id="streamdeck" active={active} onSelect={onSelect}>
          <group position={[-0.48, DESK_Y + 0.04, -1.3]} rotation={[-0.6, 0.2, 0]}>
            <RoundedBox args={[0.125, 0.085, 0.022]} radius={0.006}>
              {black}
            </RoundedBox>
            <mesh position={[0, 0, 0.0115]}>
              <planeGeometry args={[0.112, 0.067]} />
              <meshBasicMaterial map={screens.deck.texture} toneMapped={false} />
            </mesh>
            <mesh position={[0, -0.022, -0.026]} rotation={[0.95, 0, 0]}>
              <boxGeometry args={[0.09, 0.05, 0.01]} />
              {black}
            </mesh>
          </group>
        </Selectable>

        <Selectable id="mic" active={active} onSelect={onSelect}>
          <group position={[-0.8, DESK_Y, -1.45]} rotation={[0, 0.5, 0]}>
            <mesh position={[0, 0.014, 0]}>
              <cylinderGeometry args={[0.066, 0.075, 0.024, 40]} />
              {silver}
            </mesh>
            {[-0.052, 0.052].map((x) => (
              <mesh key={x} position={[x, 0.095, 0]}>
                <boxGeometry args={[0.008, 0.15, 0.024]} />
                {silver}
              </mesh>
            ))}
            <mesh position={[0, 0.19, 0]}>
              <capsuleGeometry args={[0.045, 0.13, 10, 32]} />
              {silver}
            </mesh>
            {/* grille */}
            <mesh position={[0, 0.255, 0]}>
              <sphereGeometry args={[0.0465, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#5d6068" metalness={0.6} roughness={0.5} wireframe />
            </mesh>
            <mesh position={[0, 0.235, 0]}>
              <cylinderGeometry args={[0.0465, 0.0465, 0.04, 28, 5, true]} />
              <meshStandardMaterial color="#5d6068" metalness={0.6} roughness={0.5} wireframe />
            </mesh>
            {/* live light */}
            <mesh position={[0, 0.17, 0.0455]}>
              <sphereGeometry args={[0.005, 12, 8]} />
              <meshBasicMaterial color="#ff3b3b" toneMapped={false} />
            </mesh>
          </group>
        </Selectable>

        <Selectable id="speakers" active={active} onSelect={onSelect}>
          <Speakers />
        </Selectable>

        <Selectable id="airpods" active={active} onSelect={onSelect}>
          {[0, 1].map((i) => (
            <group key={i} position={[0.48 + i * 0.075, DESK_Y + 0.015, -1.08 - i * 0.03]} rotation={[0, 0.3 + i * 0.4, 0]}>
              <RoundedBox args={[0.06, 0.024, 0.048]} radius={0.0115}>
                <meshStandardMaterial color="#f7f7f8" roughness={0.22} />
              </RoundedBox>
              {/* the seam of the lid, and the charge light */}
              <RoundedBox args={[0.0604, 0.0008, 0.0484]} radius={0.0003} position={[0, 0.004, 0]}>
                <meshStandardMaterial color="#b9bac0" roughness={0.5} />
              </RoundedBox>
              <mesh position={[0, -0.002, 0.0241]}>
                <sphereGeometry args={[0.0012, 8, 8]} />
                <meshBasicMaterial color="#4ade80" toneMapped={false} />
              </mesh>
            </group>
          ))}
        </Selectable>

        <Selectable id="chair" active={active} onSelect={onSelect}>
          <Chair />
        </Selectable>
      </group>
    </>
  )
}
