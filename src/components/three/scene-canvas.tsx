'use client'

import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react'
import {
  createPortal,
  createRoot,
  events,
  extend,
  useFrame,
  useThree,
  type ReconcilerRoot,
  type RenderProps,
  type RootState,
} from '@react-three/fiber'
import * as THREE from 'three'

/**
 * react-three-fiber's <Canvas> with less to download: that one registers every
 * class in three.js, so none of them can be left out of the build. This one
 * registers what the site's scenes use. If a scene fails with "X is not part
 * of the THREE namespace", add X here.
 */
extend({
  AmbientLight: THREE.AmbientLight,
  BoxGeometry: THREE.BoxGeometry,
  BufferAttribute: THREE.BufferAttribute,
  BufferGeometry: THREE.BufferGeometry,
  CapsuleGeometry: THREE.CapsuleGeometry,
  CircleGeometry: THREE.CircleGeometry,
  ConeGeometry: THREE.ConeGeometry,
  CubeCamera: THREE.CubeCamera,
  CylinderGeometry: THREE.CylinderGeometry,
  DirectionalLight: THREE.DirectionalLight,
  ExtrudeGeometry: THREE.ExtrudeGeometry,
  Group: THREE.Group,
  HemisphereLight: THREE.HemisphereLight,
  InstancedMesh: THREE.InstancedMesh,
  Mesh: THREE.Mesh,
  MeshBasicMaterial: THREE.MeshBasicMaterial,
  MeshPhysicalMaterial: THREE.MeshPhysicalMaterial,
  MeshStandardMaterial: THREE.MeshStandardMaterial,
  MeshToonMaterial: THREE.MeshToonMaterial,
  OrthographicCamera: THREE.OrthographicCamera,
  PlaneGeometry: THREE.PlaneGeometry,
  PointLight: THREE.PointLight,
  Points: THREE.Points,
  RingGeometry: THREE.RingGeometry,
  SphereGeometry: THREE.SphereGeometry,
  SpotLight: THREE.SpotLight,
  TorusGeometry: THREE.TorusGeometry,
})

type Root = ReconcilerRoot<HTMLCanvasElement>
type DivProps = Omit<ComponentProps<'div'>, 'children' | 'ref' | 'style'>

interface SceneCanvasProps
  extends DivProps, Pick<RenderProps<HTMLCanvasElement>, 'camera' | 'flat' | 'frameloop' | 'gl' | 'shadows' | 'onPointerMissed'> {
  /** Listens for the pointer here instead of on the canvas, which then lets it through. */
  eventSource?: RefObject<HTMLElement | null>
  onCreated?: (state: RootState) => void
  /** The scene has been drawn, so whatever stood in for it can go. */
  onReady?: () => void
  style?: CSSProperties
  /** The sharpest the picture gets. Slow devices settle for less. */
  maxDpr?: number
  children: ReactNode
}

export function SceneCanvas({
  camera,
  maxDpr = 2,
  flat,
  frameloop,
  gl,
  shadows,
  onPointerMissed,
  eventSource,
  onCreated,
  onReady,
  style,
  children,
  ...div
}: SceneCanvasProps) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const root = useRef<Root | null>(null)
  const [size, setSize] = useState<{ width: number; height: number; top: number; left: number } | null>(null)
  const [sharpest, setSharpest] = useState(maxDpr)
  const [warm, setWarm] = useState(false)
  // Thrown while rendering, so the page's own error boundary can show the flat version.
  const [error, setError] = useState<unknown>(null)
  if (error) throw error

  useLayoutEffect(() => {
    const el = host.current!
    const measure = () => {
      const { width, height, top, left } = el.getBoundingClientRect()
      setSize((s) =>
        s && s.width === width && s.height === height && s.top === top && s.left === left ? s : { width, height, top, left },
      )
    }
    measure()
    const watcher = new ResizeObserver(measure)
    watcher.observe(el)
    return () => watcher.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!size?.width || !size.height || !canvas.current) return
    let current = true
    const target = (root.current ??= createRoot(canvas.current))
    target
      .configure({
        camera,
        dpr: [1, sharpest],
        events,
        flat,
        frameloop: warm ? frameloop : 'never',
        gl,
        shadows,
        size,
        onPointerMissed,
        onCreated: (state) => {
          // Asking a shader for its errors makes the browser stop and wait for it.
          state.gl.debug.checkShaderErrors = process.env.NODE_ENV !== 'production'
          state.events.connect?.(eventSource?.current ?? host.current!)
          if (eventSource) {
            state.setEvents({
              compute: (event, s) => {
                s.pointer.set((event.clientX / s.size.width) * 2 - 1, -(event.clientY / s.size.height) * 2 + 1)
                s.raycaster.setFromCamera(s.pointer, s.camera)
              },
            })
          }
          onCreated?.(state)
        },
      })
      .then(
        () => {
          if (current) {
            target.render(
              <Suspense fallback={null}>
                <SteadyFrames onSlow={setSharpest} />
                {children}
                <WarmUp onWarm={setWarm} />
                {onReady && <FirstFrame onReady={onReady} />}
              </Suspense>,
            )
          }
        },
        (e) => current && setError(e),
      )
    return () => {
      current = false
    }
  })

  useEffect(
    () => () => {
      root.current?.unmount()
      root.current = null
    },
    [],
  )

  return (
    <div
      {...div}
      ref={host}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        pointerEvents: eventSource ? 'none' : 'auto',
        ...style,
      }}
    >
      <canvas ref={canvas} style={{ display: 'block' }} />
    </div>
  )
}

/** Give up waiting for the shaders after this, and let the first frame wait instead. */
const WARM_MS = 2500

/**
 * Builds the scene's shaders in the background before the first frame.
 * Otherwise that frame builds them, and the whole page is stuck until it's done.
 */
function WarmUp({ onWarm }: { onWarm: (warm: boolean) => void }) {
  const get = useThree((s) => s.get)
  useEffect(() => {
    const { gl, scene, camera } = get()
    const done = () => onWarm(true)
    const timer = window.setTimeout(done, WARM_MS)
    gl.compileAsync(scene, camera).then(done, done)
    return () => window.clearTimeout(timer)
  }, [get, onWarm])
  return null
}

function FirstFrame({ onReady }: { onReady: () => void }) {
  const frames = useRef(0)
  const invalidate = useThree((s) => s.invalidate)
  useFrame(() => {
    if (frames.current > 1) return
    // This runs just before a frame is drawn, so the second time means one is up.
    if (++frames.current === 2) onReady()
    else invalidate()
  })
  return null
}

/** Frames in a row that decide whether this device is keeping up. */
const SAMPLE = 24
/** Slower than about 40 a second. */
const SLOW_MS = 25

/**
 * Draws fewer pixels when a device can't keep up, a step at a time, and never
 * goes back up, so the picture doesn't flicker between sharp and soft.
 */
function SteadyFrames({ onSlow }: { onSlow: (dpr: number) => void }) {
  const get = useThree((s) => s.get)
  const run = useRef({ last: 0, times: [] as number[] })

  useFrame(() => {
    const now = performance.now()
    const r = run.current
    const gap = now - r.last
    r.last = now
    // A long gap is a scene that was resting, or a hidden tab.
    if (gap > 250) {
      r.times.length = 0
      return
    }
    r.times.push(gap)
    if (r.times.length < SAMPLE) return
    const middle = r.times.sort((a, b) => a - b)[SAMPLE >> 1]
    r.times.length = 0
    const dpr = get().viewport.dpr
    if (middle > SLOW_MS && dpr > 1) onSlow(Math.max(1, dpr - 0.35))
  })
  return null
}

/** Lights the scene's reflections with the panels inside it. Drawn once. */
export function Studio({ intensity = 1, children }: { intensity?: number; children: ReactNode }) {
  const get = useThree((s) => s.get)
  const camera = useRef<THREE.CubeCamera>(null)
  const [room] = useState(() => new THREE.Scene())
  const [target] = useState(() => {
    const t = new THREE.WebGLCubeRenderTarget(128)
    t.texture.type = THREE.HalfFloatType
    return t
  })

  useLayoutEffect(() => {
    const { gl, scene, invalidate } = get()
    camera.current!.update(gl, room)
    scene.environment = target.texture
    invalidate()
    return () => {
      scene.environment = null
      target.dispose()
    }
  }, [get, room, target])

  useLayoutEffect(() => {
    const { scene, invalidate } = get()
    scene.environmentIntensity = intensity
    invalidate()
  }, [get, intensity])

  return createPortal(
    <>
      {children}
      <cubeCamera ref={camera} args={[0.1, 1000, target]} />
    </>,
    room,
  )
}

/** One glowing panel of a Studio. Without a rotation it faces the middle. */
export function Panel({
  color = 'white',
  intensity,
  position,
  rotation,
  scale,
}: {
  color?: string
  intensity: number
  position: [number, number, number]
  rotation?: [number, number, number]
  scale: [number, number, number]
}) {
  const [glow] = useState(() => new THREE.Color(color).multiplyScalar(intensity))
  const [x, y, z] = position
  return (
    <mesh position={position} rotation={rotation} scale={scale} onUpdate={(m) => void (rotation || m.lookAt(0, 0, 0))} key={`${x},${y},${z}`}>
      <planeGeometry />
      <meshBasicMaterial color={glow} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  )
}
