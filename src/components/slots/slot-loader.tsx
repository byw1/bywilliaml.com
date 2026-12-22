'use client'

import dynamic from 'next/dynamic'

// Next puts everything not-found.tsx imports on every page of the site, so the
// machine sits behind a dynamic import and only a real 404 downloads it.
export const SlotPage = dynamic(() => import('./slot-page'))
