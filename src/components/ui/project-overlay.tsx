'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, X } from 'lucide-react'
import { playSound } from '@/lib/sound'
import type { Project } from './project-card'

export interface OpenProject {
  project: Project
  /** The card that was clicked: the panel grows out of it and back into it. */
  card: HTMLElement
}

const EASE = [0.22, 1, 0.36, 1] as const

function boxOf(card: HTMLElement) {
  const { top, left, width, height } = card.getBoundingClientRect()
  return { top, left, width, height, borderRadius: 28 }
}

/** Visibility rather than display, so the grid keeps the card's place. */
function setHidden(el: HTMLElement, hidden: boolean) {
  el.style.visibility = hidden ? 'hidden' : ''
}

/**
 * A project card, grown to fill the screen. A native modal dialog, so focus
 * stays inside, Escape closes it and the page behind is inert. It also adds a
 * history entry: on a phone, Back closes the preview rather than the page.
 */
export function ProjectOverlay({ open, onClosed }: { open: OpenProject; onClosed: () => void }) {
  const { project, card } = open
  const dialog = useRef<HTMLDialogElement>(null)
  const [shown, setShown] = useState(true)
  const [box] = useState(() => boxOf(card))
  const [exitBox, setExitBox] = useState(box)

  const hide = useCallback(() => {
    // The page can't scroll underneath, but the window may have been resized.
    setExitBox(boxOf(card))
    setShown(false)
    playSound('page')
  }, [card])

  useEffect(() => {
    const el = dialog.current
    const scroll = document.documentElement.style.overflow
    el?.showModal()
    document.documentElement.style.overflow = 'hidden'
    setHidden(card, true)
    return () => {
      document.documentElement.style.overflow = scroll
      setHidden(card, false)
      el?.close()
      card.focus({ preventScroll: true })
    }
  }, [card])

  useEffect(() => {
    if (!window.history.state?.projectPreview) {
      window.history.pushState({ ...window.history.state, projectPreview: true }, '')
    }
    window.addEventListener('popstate', hide)
    return () => window.removeEventListener('popstate', hide)
  }, [hide])

  // Every way out goes through history, so no stray entry is left behind.
  const close = () => {
    if (window.history.state?.projectPreview) window.history.back()
    else hide()
  }

  const [from, to] = project.accent
  const external = project.href?.startsWith('http')
  const host = external ? new URL(project.href!).host : `bywilliaml.com${project.href}`
  const cta =
    'inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-black transition hover:bg-white/85 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-black'
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE, delay } },
  })

  return (
    <dialog
      ref={dialog}
      aria-labelledby="project-preview-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-white backdrop:bg-transparent"
    >
      <AnimatePresence onExitComplete={onClosed}>
        {shown && (
          <motion.div
            key="panel"
            initial={{ ...box, opacity: 1 }}
            animate={{ top: 0, left: 0, width: '100vw', height: '100dvh', borderRadius: 0, transition: { duration: 0.6, ease: EASE } }}
            exit={{ ...exitBox, transition: { duration: 0.45, ease: EASE } }}
            className="fixed overflow-hidden bg-[#0b0b0e]"
          >
            <div
              aria-hidden
              className="absolute inset-0"
              style={{ background: `radial-gradient(70% 60% at 70% 30%, ${from}40, transparent 70%), radial-gradient(60% 50% at 15% 95%, ${to}2e, transparent 70%)` }}
            />
            {/* Laid out at full size from the start, so nothing reflows as the panel grows. */}
            <motion.div exit={{ opacity: 0, transition: { duration: 0.18 } }} className="absolute left-0 top-0 h-[100dvh] w-screen overflow-y-auto">
              <div className="mx-auto grid min-h-full max-w-7xl content-center items-center gap-8 px-5 pb-12 pt-20 sm:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-14">
                <div className="order-2 lg:order-1">
                  <motion.div {...rise(0.18)} className="flex items-center gap-4">
                    {project.icon && <Image src={project.icon} alt="" width={120} height={120} className="size-14 rounded-2xl shadow-2xl sm:size-20 sm:rounded-[22px]" />}
                    <h2 id="project-preview-title" className="text-3xl font-bold tracking-tight sm:text-5xl">
                      {project.name}
                    </h2>
                  </motion.div>
                  <motion.p {...rise(0.25)} className="mt-5 max-w-md text-base leading-relaxed text-white/75 sm:text-lg">
                    {project.tagline}
                  </motion.p>
                  {project.tags && (
                    <motion.div {...rise(0.3)} className="mt-5 flex flex-wrap gap-1.5">
                      {[project.statusLabel ?? project.status, ...project.tags].map((tag) => (
                        <span key={tag} className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] uppercase tracking-wider text-white/70">
                          {tag}
                        </span>
                      ))}
                    </motion.div>
                  )}
                  <motion.div {...rise(0.36)} className="mt-8">
                    {external ? (
                      <a href={project.href} target="_blank" rel="noopener noreferrer" className={cta}>
                        Open {project.name}
                        <ArrowUpRight size={18} aria-hidden="true" />
                        <span className="sr-only">in a new tab</span>
                      </a>
                    ) : (
                      // Replaces the preview's own history entry, so Back returns to the grid.
                      <Link href={project.href!} replace className={cta}>
                        Open {project.name}
                        <ArrowUpRight size={18} aria-hidden="true" />
                      </Link>
                    )}
                  </motion.div>
                </div>

                {project.preview && (
                  <motion.figure
                    initial={{ opacity: 0, y: 50, rotateX: 14, rotateY: -16, transformPerspective: 1400 }}
                    animate={{ opacity: 1, y: 0, rotateX: 4, rotateY: -9, transition: { duration: 0.9, ease: EASE, delay: 0.15 } }}
                    className="order-1 overflow-hidden rounded-xl border border-white/15 bg-[#17171b] shadow-[0_50px_100px_-30px_rgba(0,0,0,0.9)] sm:rounded-2xl lg:order-2"
                  >
                    <figcaption className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2 sm:px-4 sm:py-3">
                      {[0, 1, 2].map((dot) => (
                        <span key={dot} aria-hidden className="size-2 rounded-full bg-white/20 sm:size-2.5" />
                      ))}
                      <span className="mx-auto truncate rounded-full bg-black/40 px-4 py-0.5 text-[11px] text-white/60">{host}</span>
                    </figcaption>
                    <Image src={project.preview} alt={`Screenshot of ${project.name}`} width={1280} height={620} unoptimized loading="eager" className="block h-auto w-full" />
                  </motion.figure>
                )}
              </div>
            </motion.div>

            <motion.button
              type="button"
              onClick={close}
              aria-label="Close preview"
              {...rise(0.2)}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              className="fixed right-5 top-5 grid size-11 place-items-center rounded-full border border-white/15 bg-black/50 text-white backdrop-blur transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:right-6 sm:top-6"
            >
              <X size={20} aria-hidden="true" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </dialog>
  )
}
