'use client'

import { Suspense, type ComponentType } from 'react'
import dynamic from 'next/dynamic'

/**
 * Starts downloading a page's 3D scene with the page itself. The scenes are
 * `ssr: false`, so without this the browser only finds out about them once the
 * page's own scripts have arrived and run. Next writes the preload tags for
 * these because they are allowed on the server, where they render nothing.
 *
 * The loaders have to be written out here: Next reads the import() calls at
 * build time.
 */
const Nothing: ComponentType = () => null
const onServer = typeof window === 'undefined'

const SCENES = {
  setup: dynamic(() => (onServer ? Promise.resolve(Nothing) : import('@/components/setup/desk-scene').then(() => Nothing))),
  blackjack: dynamic(() => (onServer ? Promise.resolve(Nothing) : import('@/components/blackjack/table-scene').then(() => Nothing))),
  charades: dynamic(() => (onServer ? Promise.resolve(Nothing) : import('@/components/charades/dex-scene').then(() => Nothing))),
  imposter: dynamic(() => (onServer ? Promise.resolve(Nothing) : import('@/components/imposter/shade-scene').then(() => Nothing))),
}

export function PreloadScene({ name }: { name: keyof typeof SCENES }) {
  const Scene = SCENES[name]
  return (
    <Suspense fallback={null}>
      <Scene />
    </Suspense>
  )
}
