import type { Metadata } from 'next'
import Link from 'next/link'
import { DexSticker } from '@/components/charades/dex-sticker'
import { SUPPORT_EMAIL } from '@/components/charades/data'

export const metadata: Metadata = {
  title: 'Support',
  description: 'Help with Charades: Make Your Own Decks. Email support@shifulab.com, or find a quick answer here.',
  alternates: { canonical: '/charades/support' },
}

const MAILTO = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Charades support')}`

/**
 * The App Store support page for Charades: Make Your Own Decks. Answers here
 * must match the app as shipped; check them against byw1/charades when the
 * controls or settings change.
 */
const FAQ: { q: string; a: React.ReactNode }[] = [
  {
    q: 'How do I play?',
    a: (
      <>
        Pick a deck and tap the big button. Hold the phone to your forehead, screen facing out. Your friends
        give clues without saying the word on the card. Tip the phone down when you get it, or up to pass,
        and get as many as you can before time runs out.
      </>
    ),
  },
  {
    q: 'How do I answer a card? Tilting doesn’t work for me.',
    a: (
      <>
        By default you <strong>swipe</strong>: throw the card right if you got it, left to pass, anywhere on the
        screen. To change it, open Settings from the <strong>You</strong> tab and pick another way under{' '}
        <strong>How you answer</strong>. <strong>Tilt</strong> is tip the phone down for got it, up to pass, and
        throwing the card still works. <strong>Tap</strong> is the top half for got it, the bottom half to pass.
        If the motion sensor stops responding in tilt mode, tap takes over by itself.
      </>
    ),
  },
  {
    q: 'I can’t hear any sound.',
    a: (
      <>
        Check that <strong>Sound effects</strong> is on in Settings, under Sound and feel, and turn up the
        phone’s volume. If it still stays quiet, email us with your iPhone model and iOS version.
      </>
    ),
  },
  {
    q: 'How do I make my own deck?',
    a: (
      <>
        Go to <strong>Decks</strong>, tap <strong>Make a deck</strong>, give it a name and type a card, then
        press return for the next one. You can paste a whole list at once or add photos. You can also answer
        five questions about your group and get a deck made for you. You need at least 10 cards to play.
      </>
    ),
  },
  {
    q: 'How do I share a deck with friends?',
    a: (
      <>
        Open the deck and tap <strong>Share</strong>. Friends can scan the code with their camera, or you can
        send it as a link or a file by AirDrop or Messages. The deck travels inside the code, link or file
        itself and never goes through a server.
      </>
    ),
  },
  {
    q: 'Can I hide cards I don’t like, or make it family friendly?',
    a: (
      <>
        Yes. Open any deck to hide cards or add your own. Turn on <strong>Family mode</strong> in Settings to
        hide the decks meant for teens and adults and put the Kids deck first.
      </>
    ),
  },
  {
    q: 'Does it need Wi-Fi or an account?',
    a: (
      <>
        No. Charades works fully offline, with no account, no ads and no tracking. Your decks and games
        stay on your phone. See the <Link href="/charades/privacy">privacy policy</Link>.
      </>
    ),
  },
  {
    q: 'Will I lose my decks if I delete the app or change phones?',
    a: (
      <>
        Deleting the app deletes your decks, because they live only on your phone. Before you switch phones,
        share your decks to yourself as files, then open the files on the new phone.
      </>
    ),
  },
  {
    q: 'Something broke. How do I report it?',
    a: (
      <>
        Email <a href={MAILTO}>{SUPPORT_EMAIL}</a> and say what happened. If the app recorded an error, go to
        Settings and tap <strong>Share error log</strong> to attach it. It holds only the app&apos;s own error messages,
        nothing about you.
      </>
    ),
  },
  {
    q: 'A card is wrong, outdated or offensive.',
    a: (
      <>
        Hide it from the deck for now, and email us the deck name and the card. We fix built-in decks in
        updates.
      </>
    ),
  },
]

export default function CharadesSupportPage() {
  return (
    <main className="px-4 pb-24 pt-32 sm:px-6">
      <article className="mx-auto max-w-2xl">
        <div className="flex items-center gap-4">
          <DexSticker size={72} mood="happy" glyph="💬" bounce />
          <div>
            <p className="cr-kicker">Charades: Make Your Own Decks</p>
            <h1 className="cr-display text-[clamp(2.4rem,7vw,3.6rem)] leading-none tracking-[-0.035em]">Support</h1>
          </div>
        </div>

        <div className="mt-10 rounded-2xl border border-[var(--cr-line)] bg-[var(--cr-surface)] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/45">Email us</p>
          <a href={MAILTO} className="cr-display mt-1 block break-all text-2xl text-[var(--cr-green)] hover:underline sm:text-3xl">
            {SUPPORT_EMAIL}
          </a>
        </div>

        <div className="cr-prose mt-10">
          <h2>Quick answers</h2>
          {FAQ.map(({ q, a }) => (
            <section key={q}>
              <h3>{q}</h3>
              <p>{a}</p>
            </section>
          ))}
        </div>
      </article>
    </main>
  )
}
