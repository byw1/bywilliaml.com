import type { Metadata } from 'next'
import Link from 'next/link'
import QRCode from 'qrcode'
import { Smartphone } from 'lucide-react'
import { AppStoreButton } from '@/components/charades/app-store-button'
import { DexSticker } from '@/components/charades/dex-sticker'
import { Reveal } from '@/components/charades/reveal'
import { textOn } from '@/components/charades/data'
import { LINK_PREFIX } from '@/lib/charades/deck'
import { galleryDecks } from '@/lib/charades/gallery'

export const metadata: Metadata = {
  title: 'Deck gallery',
  description:
    'Free extra decks for Charades: holidays, road trips, family night and more. Scan a code with your iPhone camera and the deck opens in the app.',
}

/** Dark on white whatever the theme, like the app's own codes: anything else scans badly. */
async function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, { type: 'svg', errorCorrectionLevel: 'L', margin: 2, color: { dark: '#0A0A0D', light: '#FFFFFF' } })
}

/**
 * Hand-picked decks that are not built into the app. Everything is worked out
 * at build time: each deck becomes a deck link and a QR code of that link, so
 * the iPhone Camera opens it in Charades, or on the download page without it.
 */
export default async function CharadesGalleryPage() {
  const decks = await Promise.all((await galleryDecks()).map(async (d) => ({ ...d, qr: await qrSvg(d.link) })))

  return (
    <main className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-5xl">
        <Reveal className="flex flex-col items-center text-center">
          <DexSticker size={110} mood="excited" glyph="🃏" bounce />
          <p className="cr-kicker mt-6">Deck gallery</p>
          <h1 className="cr-display mt-3 text-[clamp(2.6rem,8vw,5.2rem)] leading-[0.92] tracking-[-0.04em]">
            More decks, <span className="cr-sticker-text">one scan away.</span>
          </h1>
          <p className="mt-5 max-w-xl text-balance text-white/60 sm:text-lg">
            Free decks that aren&apos;t built into the app. Point your iPhone camera at a code, or tap Add on your
            phone, and Charades shows you the deck before adding it.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <AppStoreButton />
            <Link href="/charades/decks" className="cr-btn cr-btn-glass">
              Make your own with AI
            </Link>
          </div>
        </Reveal>
      </section>

      {/* One deck per row, so each code is big enough to scan off a laptop screen. */}
      <section className="mx-auto mt-20 grid max-w-4xl gap-6">
        {decks.map((d) => {
          const fg = textOn(d.color)
          return (
            <Reveal key={d.slug}>
              <article id={d.slug} className="flex h-full scroll-mt-28 flex-col overflow-hidden rounded-[32px] border border-[var(--cr-line)] bg-[var(--cr-surface)] sm:flex-row">
                <div className="flex flex-1 flex-col p-6 sm:p-8" style={{ background: d.color, color: fg }}>
                  <span className="text-5xl" aria-hidden>
                    {d.emoji}
                  </span>
                  <h2 className="cr-display mt-4 text-3xl leading-none tracking-[-0.03em]">{d.name}</h2>
                  <p className="mt-2 text-sm opacity-80">{d.description}</p>
                  <p className="mt-3 text-xs font-extrabold uppercase tracking-[0.16em] opacity-70">
                    {d.deck.cards.length} cards · {d.tags.join(' · ')}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {d.deck.cards.slice(0, 8).map((c) => (
                      <span key={c.id} className="cr-display rounded-lg bg-white px-2.5 py-1 text-xs text-[#0A0A0D]">
                        {c.text}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-center justify-center gap-3 p-5 sm:w-[320px] sm:p-6">
                  <div
                    className="w-full max-w-[280px] overflow-hidden rounded-2xl [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
                    role="img"
                    aria-label={`QR code for the ${d.name} deck`}
                    dangerouslySetInnerHTML={{ __html: d.qr }}
                  />
                  <p className="text-center text-xs text-white/45">Scan with your iPhone camera</p>
                  {/* A link on this same site never hands off to the app, so the
                      button uses the app's own scheme. */}
                  <a href={LINK_PREFIX + d.payload} className="cr-btn cr-btn-primary w-full justify-center">
                    <Smartphone size={18} aria-hidden />
                    Add to Charades
                  </a>
                </div>
              </article>
            </Reveal>
          )
        })}
      </section>

      <section className="mx-auto mt-20 max-w-xl text-center">
        <p className="text-white/55">
          Got a deck everyone should play? Make it with the{' '}
          <Link href="/charades/decks" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
            AI deck maker
          </Link>{' '}
          and share it from the app. It travels as a link, so nothing is uploaded.
        </p>
      </section>
    </main>
  )
}
