'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { canvasTexture, clamp01, damp, easeInOut, roundedRect } from '@/components/games/three-utils'
import { playSound } from '@/lib/sound'
import { STOPS } from '@/lib/slots/game'
import { coinTexture, marqueeTexture, stripTexture } from './art'

/**
 * The 404 slot machine. The page owns the rules and says which stops to land
 * on; this turns the drums, swings the lever and pours the coins. Frames are
 * rendered only while something moves.
 */

const W = 3.4
const H = 5
const DEPTH = 3.9
const WINDOW = { y: 2.62, w: 2.78, h: 1.62 }
const TRAY = { y: 0.78, w: 2.3, h: 0.62 }
const CELL = 0.72
const DRUM_R = (CELL * STOPS) / (Math.PI * 2)
const DRUM_W = 0.84
const STEP = (Math.PI * 2) / STOPS

/** When each reel stops, in seconds. The page waits for the last one. */
export const REEL_TIMES = [1.15, 1.6, 2.1]

const GOLD = { color: '#d9a548', metalness: 1, roughness: 0.24 } as const

/** Fast out of the gate, a long glide, then a small overshoot as it locks. */
function reelEase(t: number) {
  if (t >= 1) return 1
  const c = 1.1
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2
}

function Drum({ reel, stop, spinId, reduced }: { reel: number; stop: number; spinId: number; reduced: boolean }) {
  const drum = useRef<THREE.Group>(null)
  const invalidate = useThree((s) => s.invalidate)
  const run = useRef({ from: (stop + 0.5) * STEP, to: (stop + 0.5) * STEP, age: Infinity, tick: 0 })

  useEffect(() => {
    if (!spinId) return
    const r = run.current
    r.from = r.to % (Math.PI * 2)
    let to = (stop + 0.5) * STEP + Math.PI * 2 * (3 + reel)
    while (to < r.from + Math.PI * 4) to += Math.PI * 2
    r.to = to
    r.age = reduced ? Infinity : 0
    invalidate()
    // Only a new spin moves the reel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinId])

  useFrame((_, delta) => {
    const r = run.current
    if (!drum.current) return
    const length = REEL_TIMES[reel]
    if (r.age < length) {
      r.age += Math.min(delta, 0.1)
      if (r.age >= length) playSound('thud')
      invalidate()
    }
    const angle = r.age >= length ? r.to : THREE.MathUtils.lerp(r.from, r.to, reelEase(r.age / length))
    drum.current.rotation.x = angle
    const tick = Math.floor(angle / STEP)
    if (tick !== r.tick) {
      r.tick = tick
      if (r.age < length && reel === 2) playSound('tick')
    }
  })

  return (
    <group ref={drum} position={[(reel - 1) * 0.91, WINDOW.y, -DRUM_R - 0.16]}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[DRUM_R, DRUM_R, DRUM_W, 96, 1, true]} />
        <meshStandardMaterial map={stripTexture(reel)} roughness={0.55} />
      </mesh>
    </group>
  )
}

function Cabinet() {
  const { body, bezel, shade, marquee } = useMemo(() => {
    const front = roundedRect(new THREE.Shape(), W, H, 0.38)
    const hole = (w: number, h: number, y: number, r: number) => {
      const path = roundedRect(new THREE.Path(), w, h, r)
      const points = path.getPoints(8).map((p) => new THREE.Vector2(p.x, p.y + y - H / 2))
      return new THREE.Path(points.reverse())
    }
    front.holes.push(hole(WINDOW.w, WINDOW.h, WINDOW.y, 0.14), hole(TRAY.w, TRAY.h, TRAY.y, 0.12))
    const geometry = new THREE.ExtrudeGeometry(front, {
      depth: DEPTH,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 4,
      curveSegments: 16,
    })
    geometry.translate(0, H / 2, -DEPTH - 0.05)

    const ring = (w: number, h: number, r: number, thick: number) => {
      const shape = roundedRect(new THREE.Shape(), w + thick * 2, h + thick * 2, r + thick)
      shape.holes.push(new THREE.Path(roundedRect(new THREE.Path(), w, h, r).getPoints(8).reverse()))
      return new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3, curveSegments: 10 })
    }
    return {
      body: geometry,
      bezel: { window: ring(WINDOW.w - 0.04, WINDOW.h - 0.04, 0.12, 0.08), tray: ring(TRAY.w - 0.04, TRAY.h - 0.04, 0.1, 0.05) },
      // Darkens the drums toward the top and bottom of the glass.
      shade: canvasTexture(4, 128, (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 0, 128)
        g.addColorStop(0, 'rgba(0,0,0,0.88)')
        g.addColorStop(0.3, 'rgba(0,0,0,0.08)')
        g.addColorStop(0.7, 'rgba(0,0,0,0.08)')
        g.addColorStop(1, 'rgba(0,0,0,0.88)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, 4, 128)
      }),
      marquee: marqueeTexture(),
    }
  }, [])

  return (
    <>
      <mesh geometry={body} castShadow receiveShadow>
        <meshPhysicalMaterial color="#8a121d" roughness={0.3} clearcoat={1} clearcoatRoughness={0.12} />
      </mesh>
      <mesh geometry={bezel.window} position={[0, WINDOW.y, 0]} castShadow>
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh geometry={bezel.tray} position={[0, TRAY.y, 0]}>
        <meshStandardMaterial {...GOLD} />
      </mesh>

      {/* Posts between the drums, the payline, and shading under the glass. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.455, WINDOW.y, -0.12]}>
          <boxGeometry args={[0.055, WINDOW.h, 0.06]} />
          <meshStandardMaterial {...GOLD} />
        </mesh>
      ))}
      <mesh position={[0, WINDOW.y, -0.05]}>
        <planeGeometry args={[WINDOW.w, WINDOW.h]} />
        <meshBasicMaterial map={shade} transparent depthWrite={false} />
      </mesh>
      <mesh position={[0, WINDOW.y, -0.04]}>
        <planeGeometry args={[WINDOW.w, 0.014]} />
        <meshBasicMaterial color="#ff3b46" transparent opacity={0.75} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (WINDOW.w / 2 + 0.03), WINDOW.y, 0.1]} rotation={[0, 0, (side * Math.PI) / 2]}>
          <coneGeometry args={[0.085, 0.17, 3]} />
          <meshStandardMaterial color="#ff3b46" emissive="#ff1f2d" emissiveIntensity={0.9} />
        </mesh>
      ))}

      {/* Marquee */}
      <RoundedBox args={[2.95, 0.98, 0.2]} radius={0.09} position={[0, 4.24, 0.06]} castShadow>
        <meshStandardMaterial {...GOLD} />
      </RoundedBox>
      <mesh position={[0, 4.24, 0.165]}>
        <planeGeometry args={[2.62, 0.72]} />
        <meshBasicMaterial map={marquee} toneMapped={false} />
      </mesh>

      {/* Chute behind the tray, and the tray that sticks out in front. */}
      <mesh position={[0, TRAY.y, -0.75]}>
        <planeGeometry args={[TRAY.w, TRAY.h + 0.4]} />
        <meshStandardMaterial color="#120608" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.42, 0.02]} receiveShadow castShadow>
        <boxGeometry args={[2.36, 0.08, 1.5]} />
        <meshStandardMaterial {...GOLD} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.5, 0.78]} castShadow receiveShadow>
        <boxGeometry args={[2.36, 0.24, 0.06]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 1.18, 0.5, 0.4]} castShadow>
          <boxGeometry args={[0.06, 0.24, 0.8]} />
          <meshStandardMaterial {...GOLD} />
        </mesh>
      ))}
    </>
  )
}

const BULBS = 34

/** Bulbs round the marquee. They chase while the reels turn and on a win. */
function Bulbs({ spinId, win }: { spinId: number; win: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const invalidate = useThree((s) => s.invalidate)
  const left = useRef(0)
  const step = useRef(-1)
  const age = useRef(0)

  useLayoutEffect(() => {
    if (!mesh.current) return
    const path = roundedRect(new THREE.Path(), 2.8, 0.85, 0.1).getSpacedPoints(BULBS)
    const o = new THREE.Object3D()
    for (let i = 0; i < BULBS; i++) {
      o.position.set(path[i].x, path[i].y + 4.24, 0.18)
      o.updateMatrix()
      mesh.current.setMatrixAt(i, o.matrix)
      mesh.current.setColorAt(i, new THREE.Color('#ffe9b8'))
    }
    mesh.current.instanceMatrix.needsUpdate = true
  }, [])

  useEffect(() => {
    if (spinId) left.current = REEL_TIMES[2]
    invalidate()
  }, [spinId, invalidate])
  useEffect(() => {
    if (win) left.current = 3
    invalidate()
  }, [win, invalidate])

  useFrame((_, delta) => {
    if (!mesh.current || left.current <= 0) return
    left.current -= Math.min(delta, 0.1)
    age.current += delta
    const now = left.current <= 0 ? -1 : Math.floor(age.current * 12)
    if (now !== step.current) {
      step.current = now
      const on = new THREE.Color('#fff1c4')
      const off = new THREE.Color('#7a3d10')
      for (let i = 0; i < BULBS; i++) mesh.current.setColorAt(i, now < 0 || (i + now) % 3 === 0 ? on : off)
      if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
    }
    invalidate()
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, BULBS]}>
      <sphereGeometry args={[0.042, 14, 10]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

const LEVER_TRAVEL = 1.75

function Lever({ spinId, disabled, onPull, reduced }: { spinId: number; disabled: boolean; onPull: () => void; reduced: boolean }) {
  const arm = useRef<THREE.Group>(null)
  const invalidate = useThree((s) => s.invalidate)
  const [hot, setHot] = useState(false)
  const pull = useRef({ at: 0, dragFrom: null as number | null, auto: Infinity })

  useEffect(() => {
    document.body.style.cursor = hot && !disabled ? 'grab' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [hot, disabled])

  // The Spin button and keyboard swing the lever too, unless a hand just did.
  useEffect(() => {
    if (!spinId || reduced) return
    if (pull.current.at < 0.5) pull.current.auto = 0
    invalidate()
  }, [spinId, reduced, invalidate])

  useFrame((_, rawDelta) => {
    const p = pull.current
    const delta = Math.min(rawDelta, 1 / 20)
    if (p.auto < 0.7) {
      p.auto += delta
      p.at = p.auto < 0.25 ? easeInOut(p.auto / 0.25) : 1 - easeInOut(clamp01((p.auto - 0.25) / 0.45))
      invalidate()
    } else if (p.dragFrom === null && p.at > 0) {
      p.at = p.at < 0.002 ? 0 : damp(p.at, 0, 9, delta)
      invalidate()
    }
    if (arm.current) arm.current.rotation.x = p.at * LEVER_TRAVEL
  })

  const start = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (disabled) return
    ;(e.target as Element).setPointerCapture(e.pointerId)
    pull.current.dragFrom = e.clientY
  }
  const drag = (e: ThreeEvent<PointerEvent>) => {
    const p = pull.current
    if (p.dragFrom === null) return
    p.at = clamp01((e.clientY - p.dragFrom) / 150)
    invalidate()
  }
  const release = (e: ThreeEvent<PointerEvent>) => {
    const p = pull.current
    if (p.dragFrom === null) return
    const moved = Math.abs(e.clientY - p.dragFrom)
    p.dragFrom = null
    // A tap counts as a pull; a half-hearted drag just springs back.
    if (moved < 6 || p.at > 0.55) onPull()
    invalidate()
  }

  return (
    <group position={[W / 2 + 0.2, 2.15, -0.5]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.24, 0.27, 0.3, 32]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <group ref={arm} position={[0.16, 0, 0]}>
        <mesh position={[0, 0.72, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.06, 1.44, 20]} />
          <meshStandardMaterial color="#dfe3ea" metalness={1} roughness={0.18} />
        </mesh>
        <mesh position={[0, 1.52, 0]} castShadow>
          <sphereGeometry args={[0.2, 40, 28]} />
          <meshPhysicalMaterial color="#d3131f" roughness={0.2} clearcoat={1} />
        </mesh>
        {/* A generous invisible grip, so thumbs can find it. */}
        <mesh
          position={[0, 1.2, 0]}
          onPointerDown={start}
          onPointerMove={drag}
          onPointerUp={release}
          onPointerCancel={() => {
            pull.current.dragFrom = null
            invalidate()
          }}
          onPointerOver={() => setHot(true)}
          onPointerOut={() => setHot(false)}
        >
          <boxGeometry args={[0.75, 1.5, 0.75]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  )
}

const COINS = 160
const COIN_R = 0.13
const COIN_H = 0.03

interface Coin {
  p: THREE.Vector3
  v: THREE.Vector3
  spin: THREE.Vector3
  rot: THREE.Euler
  state: 'idle' | 'falling' | 'resting'
}

/** Coins drop out of the chute, bounce, and pile up where they land. */
function Coins({ win, amount, reduced }: { win: number; amount: number; reduced: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const invalidate = useThree((s) => s.invalidate)
  const materials = useMemo(() => {
    const face = new THREE.MeshStandardMaterial({ map: coinTexture(), metalness: 0.75, roughness: 0.3 })
    return [new THREE.MeshStandardMaterial({ ...GOLD, color: '#f0b93f' }), face, face]
  }, [])
  const sim = useRef<{ coins: Coin[]; owed: number; clock: number; next: number; heap: Map<string, number> } | null>(null)
  const o = useMemo(() => new THREE.Object3D(), [])

  useEffect(() => {
    sim.current ??= {
      coins: Array.from({ length: COINS }, () => ({
        p: new THREE.Vector3(0, -5, 0),
        v: new THREE.Vector3(),
        spin: new THREE.Vector3(),
        rot: new THREE.Euler(),
        state: 'idle',
      })),
      owed: 0,
      clock: 0,
      next: 0,
      heap: new Map(),
    }
    if (win && !reduced) {
      const s = sim.current
      // Big wins restart the pile, so it can't grow through the tray for ever.
      if (s.next + Math.min(110, amount * 2) > COINS) {
        s.heap.clear()
        s.next = 0
        s.coins.forEach((c) => (c.state = 'idle'))
      }
      s.owed = Math.min(110, Math.max(6, amount * 2))
    }
    invalidate()
    // amount belongs to the win that just happened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win])

  useFrame((_, rawDelta) => {
    const s = sim.current
    if (!s || !mesh.current) return
    const delta = Math.min(rawDelta, 1 / 30)
    let moving = s.owed > 0
    s.clock += delta
    while (s.owed > 0 && s.clock > 0.022) {
      s.clock -= 0.022
      s.owed--
      const c = s.coins[s.next++ % COINS]
      const r = Math.random
      c.state = 'falling'
      c.p.set((r() - 0.5) * 1.3, 1.02, -0.35)
      c.v.set((r() - 0.5) * 1.5, r() * 0.8, 0.9 + r() * 1.9)
      c.spin.set(r() * 14 - 7, r() * 8 - 4, r() * 14 - 7)
      c.rot.set(r() * 6, r() * 6, r() * 6)
      if (s.owed % 4 === 0) playSound('chip')
    }
    if (s.owed === 0) s.clock = 0

    s.coins.forEach((c, i) => {
      if (c.state === 'falling') {
        moving = true
        c.v.y -= 9.5 * delta
        c.p.addScaledVector(c.v, delta)
        c.rot.x += c.spin.x * delta
        c.rot.y += c.spin.y * delta
        c.rot.z += c.spin.z * delta
        const inTray = Math.abs(c.p.x) < 1.14 && c.p.z < 0.75
        // The lip stops slow coins; fast ones clear it onto the floor.
        if (inTray && c.p.z > 0.62 && c.p.y < 0.66 && c.v.z > 0) c.v.z *= -0.3
        if (Math.abs(c.p.x) > 1.02 && Math.abs(c.p.x) < 1.2 && c.p.z < 0.75 && c.p.y < 0.66) c.v.x *= -0.4
        const cell = `${Math.round(c.p.x / 0.2)},${Math.round(c.p.z / 0.2)}`
        const ground = (inTray ? 0.46 : 0) + (s.heap.get(cell) ?? 0) + COIN_H / 2
        if (c.p.y < ground) {
          c.p.y = ground
          if (Math.abs(c.v.y) < 0.9) {
            c.state = 'resting'
            s.heap.set(cell, Math.min(0.24, (s.heap.get(cell) ?? 0) + COIN_H * 0.62))
            c.rot.set((Math.random() - 0.5) * 0.35, c.rot.y, (Math.random() - 0.5) * 0.35)
          } else {
            c.v.y *= -0.34
            c.v.x *= 0.6
            c.v.z *= 0.6
            c.spin.multiplyScalar(0.55)
          }
        }
      }
      o.position.copy(c.p)
      o.rotation.copy(c.rot)
      o.scale.setScalar(c.state === 'idle' ? 0 : 1)
      o.updateMatrix()
      mesh.current!.setMatrixAt(i, o.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    if (moving) invalidate()
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, COINS]} material={materials} castShadow receiveShadow frustumCulled={false}>
      <cylinderGeometry args={[COIN_R, COIN_R, COIN_H, 28]} />
    </instancedMesh>
  )
}

/** Fits the machine above the controls, and leans with the pointer. */
function Rig({ reduced, controls }: { reduced: boolean; controls: number }) {
  const { camera, size, invalidate } = useThree()
  const lean = useRef({ x: 0, y: 0, tx: 0, ty: 0 })
  const distance = useRef(12)

  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    // Short screens lay the controls out in one row.
    const [top, bottom] = size.height < 500 ? [12, 84] : [44, controls]
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const usable = Math.max(0.35, (size.height - bottom - top) / size.height)
    distance.current = Math.max(2.95 / (half * usable), 2.45 / (half * (size.width / size.height)))
    cam.setViewOffset(size.width, size.height, 0, (bottom - top) / 2, size.width, size.height)
    invalidate()
  }, [camera, size, controls, invalidate])

  useEffect(() => {
    if (reduced) return
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      lean.current.tx = (e.clientX / window.innerWidth - 0.5) * 2
      lean.current.ty = (e.clientY / window.innerHeight - 0.5) * 2
      invalidate()
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [reduced, invalidate])

  useFrame((_, rawDelta) => {
    const l = lean.current
    const delta = Math.min(rawDelta, 1 / 20)
    l.x = damp(l.x, l.tx, 5, delta)
    l.y = damp(l.y, l.ty, 5, delta)
    const d = distance.current
    const yaw = 0.1 + l.x * 0.2
    const pitch = 0.09 - l.y * 0.05
    camera.position.set(0.18 + Math.sin(yaw) * d, 2.5 + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d)
    camera.lookAt(0.18, 2.5, 0)
    if (Math.abs(l.x - l.tx) + Math.abs(l.y - l.ty) > 0.002) invalidate()
  })
  return null
}

export default function MachineScene({
  stops,
  spinId,
  win,
  winnings,
  disabled,
  reduced,
  controls,
  onPull,
}: {
  stops: number[]
  /** Goes up by one on every spin. */
  spinId: number
  /** Goes up by one on every win. */
  win: number
  winnings: number
  disabled: boolean
  reduced: boolean
  /** Pixels at the bottom of the screen covered by the controls. */
  controls: number
  onPull: () => void
}) {
  return (
    <Canvas
      aria-hidden
      frameloop="demand"
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ position: [1, 3, 12], fov: 30 }}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
    >
      <Rig reduced={reduced} controls={controls} />
      <ambientLight intensity={0.55} />
      <spotLight
        position={[-3, 8, 8]}
        angle={0.42}
        penumbra={0.9}
        intensity={520}
        color="#fff0dc"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
      />
      <pointLight position={[0, 4.4, 1.6]} intensity={5} color="#ffbf5c" />
      <Environment resolution={128} frames={1} environmentIntensity={0.8}>
        {/* Behind the camera, so the brass facing us has something to reflect. */}
        <Lightformer intensity={0.7} position={[0, 0.5, 9]} scale={[9, 3, 1]} color="#ffe6c4" />
        <Lightformer intensity={3} position={[0, 6, 3]} scale={[7, 1.5, 1]} />
        <Lightformer intensity={2.2} position={[-6, 2, 3]} scale={[1.2, 7, 1]} color="#ffd9b0" />
        <Lightformer intensity={1.6} position={[6, 2, 3]} scale={[1.2, 7, 1]} color="#b9ccff" />
      </Environment>
      <Cabinet />
      {stops.map((stop, reel) => (
        <Drum key={reel} reel={reel} stop={stop} spinId={spinId} reduced={reduced} />
      ))}
      <Bulbs spinId={reduced ? 0 : spinId} win={reduced ? 0 : win} />
      <Lever spinId={spinId} disabled={disabled} onPull={onPull} reduced={reduced} />
      <Coins win={win} amount={winnings} reduced={reduced} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[14, 48]} />
        <meshStandardMaterial color="#0d0b0d" roughness={0.75} envMapIntensity={0} />
      </mesh>
    </Canvas>
  )
}
