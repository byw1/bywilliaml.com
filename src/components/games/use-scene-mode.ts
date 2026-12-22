'use client'

import { useSyncExternalStore } from 'react'

export type SceneMode = 'pending' | '3d' | 'flat'

let webgl: boolean | null = null

function hasWebgl() {
  if (webgl === null) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2')
      webgl = !!gl
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      webgl = false
    }
  }
  return webgl
}

const never = () => () => {}

/** '3d' where WebGL works, 'flat' where it doesn't, 'pending' on the server. */
export function useSceneMode(): SceneMode {
  return useSyncExternalStore<SceneMode>(never, () => (hasWebgl() ? '3d' : 'flat'), () => 'pending')
}

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribeMotion(onChange: () => void) {
  const mq = window.matchMedia(QUERY)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

/** Tracks the "reduce motion" setting. False on the server and first paint. */
export function useReducedMotionSetting() {
  return useSyncExternalStore(subscribeMotion, () => window.matchMedia(QUERY).matches, () => false)
}
