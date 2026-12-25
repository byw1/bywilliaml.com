import type { Metadata } from 'next'
import { DeckLanding } from '@/components/charades/deck-landing'

export const metadata: Metadata = {
  title: 'Someone sent you a deck',
  description: 'Open this deck in Charades, the forehead-card party game. Free, offline, no ads, no accounts.',
  // Every deck link is a different address with the same page; none belong in search.
  robots: { index: false },
  openGraph: {
    title: 'Someone sent you a Charades deck',
    description: 'Tap to open it in Charades. Phone on your forehead, friends yell clues.',
    images: [{ url: '/charades/icon.png', width: 1024, height: 1024 }],
  },
}

/**
 * Where shared deck links land when the app is not installed (or when the
 * link is opened somewhere iOS does not hand it to the app). The deck rides
 * in the address, ?d= from the app and #d= from the deck maker, and is read
 * in the browser: the page itself is the same for every deck.
 */
export default function AddDeckPage() {
  return (
    <main className="px-4 pb-24 pt-32 sm:px-6">
      <DeckLanding />
    </main>
  )
}
