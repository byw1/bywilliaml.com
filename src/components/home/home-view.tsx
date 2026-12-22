"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { Code, PenLine, User } from "lucide-react"
import { IdentityBar } from "@/components/ui/identity-bar"
import MacOSDock, { type DockApp } from "@/components/ui/mac-os-dock"
import { SignatureIntro, type IntroStage } from "@/components/ui/signature-intro"
import {
  GithubAppIcon,
  InstagramAppIcon,
  LinkedinAppIcon,
  TwitterAppIcon,
  YoutubeAppIcon,
} from "@/components/ui/social-app-icons"
import { useLatestPost } from "@/lib/latest-post"
import { INK, PAPER } from "@/lib/paper"
import { cn } from "@/lib/utils"
import type { HomeBook } from "./book"
import { BookStack, type BookStackHandle } from "./book-stack"

const GOLD: HomeBook["foil"] = ["#a27631", "#cfa254", "#fff0c2"]
const SILVER: HomeBook["foil"] = ["#8b94a3", "#b4bcc9", "#ffffff"]

const BOOKS: HomeBook[] = [
  {
    id: "about",
    label: "About Me",
    href: "/about",
    description: "who i am and what i do",
    icon: <User className="size-5" />,
    dye: ["#171d42", "#2b3570"],
    foil: GOLD,
    ribbon: "#a3202f",
  },
  {
    id: "projects",
    label: "Projects",
    href: "/projects",
    description: "things i've built",
    icon: <Code className="size-5" />,
    dye: ["#22272f", "#48515f"],
    foil: SILVER,
    ribbon: "#c4722a",
  },
  {
    id: "blog",
    label: "Blog",
    href: "/subscribe",
    description: "thoughts and writing",
    icon: <PenLine className="size-5" />,
    dye: ["#123424", "#2a6446"],
    foil: GOLD,
    ribbon: "#c9a13b",
    page: [PAPER, INK],
  },
]

const SOCIAL_APPS: DockApp[] = [
  { id: "github", name: "GitHub", href: "https://github.com/byw1", icon: <GithubAppIcon /> },
  { id: "twitter", name: "X", href: "https://x.com/bywilliaml", icon: <TwitterAppIcon /> },
  { id: "instagram", name: "Instagram", href: "https://instagram.com/bywilliaml", icon: <InstagramAppIcon /> },
  { id: "linkedin", name: "LinkedIn", href: "https://linkedin.com/in/bywilliaml", icon: <LinkedinAppIcon /> },
  { id: "youtube", name: "YouTube", href: "https://youtube.com/@bywilliaml", icon: <YoutubeAppIcon /> },
]

/** Session storage lasts as long as the tab, which is what we call a visit. */
const INTRO_SEEN = "home:intro-seen"

/**
 * Runs while the HTML is still parsing. The prerendered page always contains
 * the intro's black cover; without this, someone reloading would stare at it
 * until React arrives to take it away.
 */
const HIDE_SEEN_INTRO = `try{if(sessionStorage.getItem("${INTRO_SEEN}"))document.head.insertAdjacentHTML("beforeend","<style>[data-intro]{display:none!important}</style>")}catch(e){}`

const never = () => () => {}
function shouldSkipIntro() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true
  try {
    return sessionStorage.getItem(INTRO_SEEN) !== null
  } catch {
    return false
  }
}

type TiltPermission = { requestPermission?: () => Promise<"granted" | "denied"> }
const tiltEvent = () =>
  typeof DeviceOrientationEvent === "undefined" ? undefined : (DeviceOrientationEvent as unknown as TiltPermission)

export function HomeView() {
  const skip = useSyncExternalStore(never, shouldSkipIntro, () => false)
  const [played, setPlayed] = useState<IntroStage>("drawing")
  const stage = skip ? "done" : played
  const [flying, setFlying] = useState(false)
  const [askTilt, setAskTilt] = useState(false)
  const stack = useRef<BookStackHandle>(null)
  const post = useLatestPost()
  const notes = post ? { blog: { heading: "Newest post", text: post.title, href: post.url } } : undefined

  const onForming = useCallback(() => setPlayed("forming"), [])
  const onDone = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_SEEN, "1")
    } catch {}
    setPlayed("done")
  }, [])

  // Tilt moves the light and leans the front book on touch screens. Android just allows it; iOS wants a
  // tap first, so there we offer a small button instead of a surprise prompt.
  useEffect(() => {
    if (!window.matchMedia("(pointer: coarse)").matches) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const event = tiltEvent()
    if (!event) return
    if (!event.requestPermission) {
      stack.current?.startTilt()
      return
    }
    event.requestPermission().then(
      (answer) => (answer === "granted" ? stack.current?.startTilt() : undefined),
      () => setAskTilt(true),
    )
  }, [])

  const allowTilt = async () => {
    setAskTilt(false)
    const answer = await tiltEvent()?.requestPermission?.().catch(() => "denied" as const)
    if (answer === "granted") stack.current?.startTilt()
  }

  const chrome = cn(
    "transition-[opacity,visibility] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
    stage === "done" && !flying ? "opacity-100" : "pointer-events-none invisible opacity-0",
  )

  return (
    <main className="relative min-h-screen w-full select-none bg-black">
      <script dangerouslySetInnerHTML={{ __html: HIDE_SEEN_INTRO }} />
      <noscript>
        <style>{`[data-intro]{display:none!important}main>.opacity-0,nav[aria-label=Pages]>.opacity-0{opacity:1!important;visibility:visible!important}`}</style>
      </noscript>
      <h1 className="sr-only">William Lee</h1>

      <SignatureIntro stage={stage} onForming={onForming} onDone={onDone} />

      <div className={cn("fixed left-1/2 top-5 z-50 w-[280px] -translate-x-1/2", chrome)}>
        <IdentityBar
          name="William Lee"
          handle="@bywilliaml"
          email="william@bywilliaml.com"
          avatarSrc="/avatar.jpg"
        />
      </div>

      <BookStack ref={stack} books={BOOKS} notes={notes} intro={stage} onFlying={setFlying} />
      {/* The books behind sink into the dark before they reach the bar and dock. */}
      <div className={cn("fixed inset-x-0 top-0 z-30 h-32 bg-gradient-to-b from-black via-black/70 to-transparent", chrome, "pointer-events-none")} />
      <div className={cn("fixed inset-x-0 bottom-0 z-30 h-52 bg-gradient-to-t from-black via-black/80 to-transparent", chrome, "pointer-events-none")} />

      <div
        className={cn(
          "pointer-events-none fixed bottom-28 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.25em] text-white/45 [@media(max-height:480px)]:hidden",
          chrome,
        )}
      >
        <span>scroll or swipe</span>
        {askTilt && (
          <button
            type="button"
            onClick={allowTilt}
            className="pointer-events-auto rounded-full border border-white/15 px-3 py-1.5 uppercase tracking-[0.2em] text-white/70"
          >
            turn on tilt
          </button>
        )}
      </div>

      <div className={cn("fixed bottom-6 left-1/2 z-50 -translate-x-1/2", chrome)}>
        <MacOSDock apps={SOCIAL_APPS} />
      </div>
    </main>
  )
}
