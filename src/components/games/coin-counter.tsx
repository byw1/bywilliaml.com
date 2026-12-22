'use client'

import { useEffect, useState } from 'react'

/** Counts up or down to its value instead of jumping. */
export function CoinCounter({ value }: { value: number }) {
  const [displayed, setDisplayed] = useState(value)

  useEffect(() => {
    if (displayed === value) return
    const diff = value - displayed
    const step = Math.sign(diff) * Math.max(1, Math.ceil(Math.abs(diff) / 15))
    const timer = setTimeout(() => setDisplayed(displayed + step), 25)
    return () => clearTimeout(timer)
  }, [value, displayed])

  return <span className="tabular-nums">{displayed}</span>
}
