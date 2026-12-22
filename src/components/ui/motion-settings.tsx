'use client'

import { MotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'

/** Makes every framer-motion animation follow the visitor's "reduce motion" setting: things fade instead of moving. */
export function MotionSettings({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
