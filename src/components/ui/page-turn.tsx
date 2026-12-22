'use client'

/// <reference types="react/canary" />

import { ViewTransition, useEffect, type ReactNode } from 'react'
import { playSound } from '@/lib/sound'

/**
 * Turns the page, like a book, when a link leads to another page of the site.
 *
 * React takes the before and after pictures (globals.css turns them), and
 * <html data-turn> says which way. Nothing turns without it, so navigations
 * with an animation of their own, like the homepage's books, are unaffected.
 * Browsers without view transitions simply change page.
 */

/** Set by the homepage when a visitor leaves through a book: that book closes behind them instead. */
const LEFT_THROUGH = 'home:left-through'

const depth = (path: string) => (path === '/' ? 0 : path.split('/').length - 1)
/** Pages reached from About, so going back to it turns backwards. */
const FROM_ABOUT = ['/setup', '/videogames', '/youtube-channels']

function direction(from: string, to: string): 'forward' | 'back' {
  if (to === '/about' && FROM_ABOUT.includes(from)) return 'back'
  return depth(to) < depth(from) ? 'back' : 'forward'
}

function leftThroughBook() {
  try {
    return sessionStorage.getItem(LEFT_THROUGH) !== null
  } catch {
    return false
  }
}

function onClick(e: MouseEvent) {
  const html = document.documentElement
  delete html.dataset.turn
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const link = (e.target as Element).closest?.('a')
  if (!link || link.target === '_blank' || link.closest('[data-no-turn]')) return
  const from = window.location
  if (link.origin !== from.origin || link.pathname === from.pathname) return
  // The homepage flies into its books.
  if (from.pathname === '/' || (link.pathname === '/' && leftThroughBook())) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  html.dataset.turn = direction(from.pathname, link.pathname)
  // The page swings around the middle of the window, however far it is scrolled.
  html.style.setProperty('--turn-from', `${window.scrollY + window.innerHeight / 2}px`)
}

/** Listens for link clicks before the links themselves act on them. */
export function PageTurnListener() {
  useEffect(() => {
    window.addEventListener('click', onClick, true)
    return () => window.removeEventListener('click', onClick, true)
  }, [])
  return null
}

export function PageTurn({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      default="none"
      enter="page-in"
      exit="page-out"
      onEnter={() => {
        if (document.documentElement.dataset.turn) playSound('page')
      }}
    >
      {children}
    </ViewTransition>
  )
}
