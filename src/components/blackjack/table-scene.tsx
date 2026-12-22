'use client'

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { Panel, SceneCanvas, Studio } from '@/components/three/scene-canvas'
import { clamp01, damp, easeInOut, easeOutCubic, fitUv, roundedRect } from '@/components/games/three-utils'
import { CHIP_VALUES, handTotal, toChips, type Card, type ChipValue } from '@/lib/blackjack/game'
import { cardBack, cardFace, chipSide, chipTop, feltTexture } from './art'

/**
 * The table in 3D. It only draws: the page owns the rules and passes hands and
 * coin amounts, and everything here eases toward wherever those say it should
 * be. Frames are rendered on demand, so an idle table costs nothing.
 */

const CARD_W = 0.7
const CARD_H = 0.98
const CARD_T = 0.012
const DEALER_Z = -1.05
const PLAYER_Z = 0.92
const BET_Z = 1.98
const SHOE = new THREE.Vector3(2.75, 0.32, -1.55)
const DISCARD = new THREE.Vector3(-3.6, 0.1, -2.3)
/** The table edge: half an ellipse, flat on the dealer's side. */
const EDGE = { cx: 0, cz: -2.05, rx: 4.1, rz: 4.95 }

const cardOutline = roundedRect(new THREE.Shape(), CARD_W, CARD_H, 0.055)
const cardFlat = fitUv(new THREE.ShapeGeometry(cardOutline, 6), CARD_W, CARD_H)
const cardBody = new THREE.ExtrudeGeometry(cardOutline, { depth: CARD_T, bevelEnabled: false, curveSegments: 6 })
cardBody.translate(0, 0, -CARD_T / 2)

interface CardPose {
  x: number
  z: number
  /** Stacking order, so overlapping cards never fight. */
  layer: number
  delay: number
  swept: boolean
}

function PlayingCard({ card, pose, reduced }: { card: Card; pose: CardPose; reduced: boolean }) {
  const root = useRef<THREE.Group>(null)
  const turn = useRef<THREE.Group>(null)
  const invalidate = useThree((s) => s.invalidate)
  const face = useMemo(() => cardFace(card), [card])
  // A few degrees off square, the same every time for the same card.
  const tilt = useMemo(() => (((card.id.charCodeAt(0) * 7 + card.suit.charCodeAt(0)) % 9) - 4) * 0.008, [card])
  const anim = useRef({ age: -pose.delay, flip: 1, x: pose.x, z: pose.z, sweep: 0 })

  useEffect(() => invalidate(), [invalidate, pose.x, pose.z, pose.swept, card.hidden])

  useFrame((_, rawDelta) => {
    const a = anim.current
    if (!root.current || !turn.current) return
    const delta = Math.min(rawDelta, 1 / 24)
    if (reduced) Object.assign(a, { age: 10, flip: card.hidden ? 1 : 0, x: pose.x, z: pose.z, sweep: pose.swept ? 1 : 0 })
    else {
      a.age += delta
      a.x = damp(a.x, pose.x, 12, delta)
      a.z = damp(a.z, pose.z, 12, delta)
      if (pose.swept) a.sweep = Math.min(1, a.sweep + delta / 0.45)
    }

    const travel = clamp01(a.age / 0.5)
    const goal = card.hidden ? 1 : 0
    if (!reduced && travel > 0.3 && a.flip !== goal) {
      const next = a.flip + Math.sign(goal - a.flip) * (delta / 0.34)
      a.flip = goal === 0 ? Math.max(0, next) : Math.min(1, next)
    }

    const t = easeOutCubic(travel)
    const rest = CARD_T / 2 + 0.004 + pose.layer * (CARD_T + 0.003)
    const s = easeInOut(a.sweep)
    const x = THREE.MathUtils.lerp(THREE.MathUtils.lerp(SHOE.x, a.x, t), DISCARD.x, s)
    const z = THREE.MathUtils.lerp(THREE.MathUtils.lerp(SHOE.z, a.z, t), DISCARD.z, s)
    // The lift clears the card's own half-width while it turns over.
    const lift = Math.sin(a.flip * Math.PI) * 0.42 + Math.sin(travel * Math.PI) * 0.22
    root.current.position.set(x, rest + lift + (1 - t) * SHOE.y + Math.sin(s * Math.PI) * 0.15, z)
    root.current.rotation.set(-Math.PI / 2, 0, tilt + (1 - t) * 1.1 + s * 1.4)
    turn.current.rotation.y = a.flip * Math.PI
    root.current.visible = a.age >= 0 && a.sweep < 1

    const moving =
      travel < 1 || a.flip !== goal || Math.abs(a.x - pose.x) + Math.abs(a.z - pose.z) > 0.001 || (pose.swept && a.sweep < 1)
    if (moving) invalidate()
  })

  return (
    <group ref={root} visible={false}>
      <group ref={turn} rotation={[0, Math.PI, 0]}>
        <mesh geometry={cardBody} castShadow receiveShadow>
          <meshStandardMaterial color="#f3efe4" roughness={0.6} />
        </mesh>
        <mesh geometry={cardFlat} position={[0, 0, CARD_T / 2 + 0.001]} receiveShadow>
          <meshStandardMaterial map={face} roughness={0.5} />
        </mesh>
        <mesh geometry={cardFlat} position={[0, 0, -CARD_T / 2 - 0.001]} rotation={[0, Math.PI, 0]} receiveShadow>
          <meshStandardMaterial map={cardBack()} roughness={0.45} />
        </mesh>
      </group>
    </group>
  )
}

/** Fans a hand out from the centre, tightening as it grows. */
function handLayout(count: number) {
  const step = count > 1 ? Math.min(count <= 2 ? CARD_W + 0.08 : 0.46, 1.75 / (count - 1)) : 0
  return { step, left: (-step * (count - 1)) / 2 }
}

function Hand({ cards, dealer, swept, reduced, round }: { cards: Card[]; dealer: boolean; swept: boolean; reduced: boolean; round: number }) {
  const { step, left } = handLayout(cards.length)
  const z = dealer ? DEALER_Z : PLAYER_Z
  const total = handTotal(cards)
  const labelX = left - CARD_W / 2 - 0.27
  return (
    <>
      {cards.map((card, i) => (
        <PlayingCard
          key={`${round}-${card.id}`}
          card={card}
          reduced={reduced}
          pose={{
            x: left + i * step,
            z,
            layer: i,
            // Opening deal alternates player, dealer, player, dealer.
            delay: i < 2 ? (i * 2 + (dealer ? 1 : 0)) * 0.16 : 0,
            swept,
          }}
        />
      ))}
      {cards.length > 0 && !swept && (
        <Html center position={[labelX, 0.05, z]} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <span
            aria-hidden
            className={`grid min-w-9 place-items-center rounded-full border px-2 py-1 text-sm font-semibold tabular-nums ${
              total > 21
                ? 'border-red-400/50 bg-red-950 text-red-300'
                : total === 21
                  ? 'border-yellow-300/60 bg-yellow-950 text-yellow-200'
                  : 'border-white/15 bg-black/80 text-white'
            }`}
          >
            {total}
          </span>
        </Html>
      )}
    </>
  )
}

const CHIP_R = 0.165
const CHIP_H = 0.048
const POOL = 32
const TRAY = new THREE.Vector3(0, 0.05, -2)

interface Spot {
  x: number
  y: number
  z: number
}

/** Where every chip belongs, by value: the player's bank, and the bet circle. */
function chipSpots(bank: number, pile: number): Record<ChipValue, Spot[]> {
  const spots: Record<ChipValue, Spot[]> = { 1: [], 5: [], 25: [], 100: [] }
  const columns: Record<ChipValue, [number, number]> = { 100: [0.86, 2.2], 25: [1.24, 2.1], 5: [0.84, 1.8], 1: [1.22, 1.7] }
  for (const value of toChips(bank)) {
    const [x, z] = columns[value]
    const n = spots[value].length
    if (n < 14) spots[value].push({ x, z, y: n * CHIP_H })
  }
  const bet = toChips(pile).slice(0, 24)
  const stacks = Math.ceil(bet.length / 8)
  bet.forEach((value, i) => {
    const stack = Math.floor(i / 8)
    spots[value].push({ x: (stack - (stacks - 1) / 2) * 0.37, z: BET_Z, y: (i % 8) * CHIP_H })
  })
  return spots
}

interface Chip extends Spot {
  scale: number
  spin: number
  target: Spot | null
  wait: number
}

function ChipPool({ value, spots, reduced }: { value: ChipValue; spots: Spot[]; reduced: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const invalidate = useThree((s) => s.invalidate)
  const materials = useMemo(() => {
    const top = new THREE.MeshStandardMaterial({ map: chipTop(value), roughness: 0.42 })
    return [new THREE.MeshStandardMaterial({ map: chipSide(value), roughness: 0.42 }), top, top]
  }, [value])
  const chips = useRef<Chip[]>([])
  const matrix = useMemo(() => new THREE.Object3D(), [])

  // Match chips already on the table to the nearest free spot, so a bet slides
  // across from the bank instead of blinking into place.
  useLayoutEffect(() => {
    const first = chips.current.length === 0
    if (first) {
      chips.current = Array.from({ length: POOL }, (_, i) => ({ ...TRAY, x: TRAY.x, y: TRAY.y, z: TRAY.z, scale: 0, spin: i * 1.7, target: null, wait: 0 }))
    }
    const free = new Set(chips.current)
    let order = 0
    for (const spot of spots.slice(0, POOL)) {
      let best: Chip | null = null
      let bestD = Infinity
      for (const chip of free) {
        const d = (chip.x - spot.x) ** 2 + (chip.y - spot.y) ** 2 + (chip.z - spot.z) ** 2 + (chip.scale < 0.5 ? 100 : 0)
        if (d < bestD) {
          best = chip
          bestD = d
        }
      }
      if (!best) break
      free.delete(best)
      if (first || reduced) Object.assign(best, spot, { scale: 1 })
      best.wait = bestD > 0.01 && !first ? order++ * 0.045 : 0
      best.target = spot
    }
    for (const chip of free) {
      chip.target = null
      chip.wait = 0
    }
    invalidate()
  }, [spots, reduced, invalidate])

  useFrame((_, rawDelta) => {
    if (!mesh.current) return
    const delta = Math.min(rawDelta, 1 / 24)
    let moving = false
    chips.current.forEach((chip, i) => {
      const goal = chip.target ?? TRAY
      const size = chip.target ? 1 : 0
      const flat = Math.hypot(goal.x - chip.x, goal.z - chip.z)
      if (reduced) Object.assign(chip, { x: goal.x, y: goal.y, z: goal.z, scale: size })
      else if (chip.wait > 0) {
        chip.wait -= delta
        moving = true
      } else if (chip.scale > 0 || size > 0) {
        chip.x = damp(chip.x, goal.x, 9, delta)
        chip.z = damp(chip.z, goal.z, 9, delta)
        // Fly over whatever is in the way, then drop onto the stack.
        chip.y = damp(chip.y, goal.y + Math.min(0.5, flat * 0.55), 14, delta)
        chip.scale = size ? damp(chip.scale, 1, 16, delta) : flat < 0.15 ? 0 : chip.scale
        if (flat > 0.001 || Math.abs(chip.y - goal.y) > 0.001 || Math.abs(chip.scale - size) > 0.01) moving = true
      }
      matrix.position.set(chip.x, chip.y + CHIP_H / 2, chip.z)
      matrix.rotation.set(0, chip.spin, 0)
      matrix.scale.setScalar(chip.scale)
      matrix.updateMatrix()
      mesh.current!.setMatrixAt(i, matrix.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    if (moving) invalidate()
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, POOL]} material={materials} castShadow receiveShadow frustumCulled={false}>
      <cylinderGeometry args={[CHIP_R, CHIP_R, CHIP_H, 40]} />
    </instancedMesh>
  )
}

const TRAY_ROWS: ChipValue[] = [1, 5, 25, 100, 100, 25, 5, 1]

/** The dealer's rack: tubes of chips lying on their sides. */
function DealerTray() {
  const sides = useMemo(
    () =>
      new Map(
        CHIP_VALUES.map((value) => {
          const map = chipSide(value)
          // Repeat the seam along the tube so it reads as a row of chips.
          map.wrapT = THREE.RepeatWrapping
          map.repeat.set(1, 9)
          return [value, map]
        }),
      ),
    [],
  )
  return (
    <group position={[0, 0, -1.86]}>
      <mesh position={[0, 0.02, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.05, 0.05, 0.5]} />
        <meshPhysicalMaterial color="#141217" roughness={0.3} clearcoat={0.6} />
      </mesh>
      {TRAY_ROWS.map((value, i) => (
        <mesh key={i} position={[(i - 3.5) * 0.245, 0.08, 0]} rotation={[Math.PI / 2, i * 0.7, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.112, 0.112, 0.43, 28]} />
          <meshStandardMaterial map={sides.get(value)} roughness={0.42} />
        </mesh>
      ))}
    </group>
  )
}

function Table() {
  const { felt, texture, rail, trim } = useMemo(() => {
    const shape = new THREE.Shape()
    shape.absellipse(0, 0, EDGE.rx, EDGE.rz, Math.PI, Math.PI * 2, false)
    const w = EDGE.rx * 2
    const flat = new THREE.ShapeGeometry(shape, 64)
    // Shape y runs from -rz to 0; lay it so that becomes z from the far edge to the near one.
    const pos = flat.attributes.position
    const uv = flat.attributes.uv
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / EDGE.rz + 1)
    const arc = (grow: number, y: number) => {
      const points = Array.from({ length: 81 }, (_, i) => {
        const a = (i / 80) * Math.PI
        return new THREE.Vector3(Math.cos(a) * (EDGE.rx + grow), y, EDGE.cz + Math.sin(a) * (EDGE.rz + grow))
      })
      return new THREE.CatmullRomCurve3(points)
    }
    return {
      felt: flat,
      texture: feltTexture(w, EDGE.rz, EDGE.cz + EDGE.rz / 2, BET_Z),
      rail: new THREE.TubeGeometry(arc(0.2, 0.02), 120, 0.24, 20),
      trim: new THREE.TubeGeometry(arc(-0.035, 0.012), 120, 0.022, 8),
    }
  }, [])

  return (
    <>
      <mesh geometry={felt} position={[0, 0, EDGE.cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <meshStandardMaterial map={texture} roughness={0.95} />
      </mesh>
      <mesh geometry={rail} castShadow receiveShadow>
        <meshPhysicalMaterial color="#1a1210" roughness={0.42} clearcoat={0.35} clearcoatRoughness={0.35} />
      </mesh>
      <mesh geometry={trim}>
        <meshStandardMaterial color="#d6a84f" metalness={1} roughness={0.25} />
      </mesh>
      {/* The shoe the cards come from. */}
      <group position={[SHOE.x + 0.12, 0, SHOE.z - 0.1]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.86, 0.48, 1.15]} />
          <meshPhysicalMaterial color="#141217" roughness={0.25} clearcoat={0.8} />
        </mesh>
        <mesh position={[0, 0.2, 0.585]} rotation={[-0.25, 0, 0]}>
          <planeGeometry args={[0.7, 0.3]} />
          <meshStandardMaterial color="#d6a84f" metalness={1} roughness={0.3} />
        </mesh>
      </group>
      <DealerTray />
    </>
  )
}

/** Keeps both hands, the bet and the bank in frame at any aspect ratio. */
function Rig() {
  const { camera, size, invalidate } = useThree()
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height
    const halfV = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    // The title and the buttons cover the edges, so fit between them.
    const [top, bottom] = size.height < 500 ? [58, 70] : [125, 80]
    const distance = Math.max((6.7 * size.height) / (size.height - top - bottom), 1.72 / (halfV * aspect))
    // Steeper on narrow screens, where height is plentiful and width isn't.
    const pitch = THREE.MathUtils.degToRad(aspect < 0.8 ? 64 : 54)
    const focus = new THREE.Vector3(0, 0, 0.55)
    cam.position.set(0, Math.sin(pitch) * distance, focus.z + Math.cos(pitch) * distance)
    cam.lookAt(focus)
    cam.setViewOffset(size.width, size.height, 0, (bottom - top) / 2, size.width, size.height)
    invalidate()
  }, [camera, size, invalidate])
  return null
}

/** A warm flash over the table when the player wins. */
function WinLight({ win }: { win: number }) {
  const light = useRef<THREE.PointLight>(null)
  const invalidate = useThree((s) => s.invalidate)
  const heat = useRef(0)
  useEffect(() => {
    if (!win) return
    heat.current = 1
    invalidate()
  }, [win, invalidate])
  useFrame((_, delta) => {
    if (!light.current || heat.current === 0) return
    heat.current = Math.max(0, heat.current - Math.min(delta, 1 / 24) / 1.5)
    light.current.intensity = heat.current * 22
    invalidate()
  })
  return <pointLight ref={light} position={[0, 1.8, 1.6]} intensity={0} color="#ffc85c" />
}

export default function TableScene({
  player,
  dealer,
  swept,
  round,
  bank,
  pile,
  win,
  reduced,
  onReady,
}: {
  player: Card[]
  dealer: Card[]
  /** True once a finished round's cards are being cleared away. */
  swept: boolean
  round: number
  /** Coins in front of the player, and coins in the bet circle. */
  bank: number
  pile: number
  /** Goes up by one on every win. */
  win: number
  reduced: boolean
  onReady: () => void
}) {
  const spots = useMemo(() => chipSpots(bank, pile), [bank, pile])
  return (
    <SceneCanvas
      aria-hidden
      frameloop="demand"
      shadows="percentage"
      camera={{ position: [0, 6, 5], fov: 34 }}
      gl={{ antialias: true, alpha: true }}
      onReady={onReady}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Rig />
      <ambientLight intensity={0.35} />
      <spotLight
        position={[-1.2, 7, 1.5]}
        angle={0.62}
        penumbra={0.9}
        intensity={190}
        color="#fff1d6"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.01}
        shadow-radius={5}
      />
      <WinLight win={reduced ? 0 : win} />
      <Studio intensity={0.5}>
        <Panel intensity={3} position={[0, 5, -4]} scale={[8, 2, 1]} color="#ffe2b0" />
        <Panel intensity={1.2} position={[-5, 3, 2]} scale={[2, 5, 1]} color="#a8c4ff" />
        <Panel intensity={1.2} position={[5, 3, 2]} scale={[2, 5, 1]} />
      </Studio>
      <Table />
      <Hand cards={dealer} dealer swept={swept} reduced={reduced} round={round} />
      <Hand cards={player} dealer={false} swept={swept} reduced={reduced} round={round} />
      {CHIP_VALUES.map((value) => (
        <ChipPool key={value} value={value} spots={spots[value]} reduced={reduced} />
      ))}
    </SceneCanvas>
  )
}
