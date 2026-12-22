"use client"

import { useSyncExternalStore } from "react"

let supported: boolean | undefined

/** Asked once, on a throwaway canvas: the 3D library reports a missing WebGL where React can't catch it. */
export function hasWebGL() {
  if (supported === undefined) {
    const gl = document.createElement("canvas").getContext("webgl2")
    supported = gl !== null
    gl?.getExtension("WEBGL_lose_context")?.loseContext()
  }
  return supported
}

const never = () => () => {}

export const useWebGL = () => useSyncExternalStore(never, hasWebGL, () => true)
