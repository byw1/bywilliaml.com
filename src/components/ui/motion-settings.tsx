'use client'

import { MotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'

/**
 * Makes framer-motion follow the visitor's "reduce motion" setting: things fade
 * instead of moving. Wrap it around each page that uses framer-motion, rather
 * than the root layout, so the other pages don't download the library.
 */
export function MotionSettings({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
