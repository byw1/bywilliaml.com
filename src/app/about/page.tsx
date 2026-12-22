import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { AboutLetter } from '@/components/about/letter'
import { AboutTiles } from '@/components/about/tiles'
import { Bookshelf } from '@/components/about/bookshelf'
import { FavoriteFolders } from '@/components/about/favorite-folders'
import { RecordPlayer } from '@/components/about/record-player'
import { TRACKS } from '@/components/about/recordings'
import { SubscribeCard } from '@/components/ui/subscribe-card'
import { RoomPortal } from '@/components/setup/room-portal'
import '@/components/about/about.css'

function Divider({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`mx-auto h-px w-16 bg-white/20 ${className}`} />
}

export default function AboutPage() {
  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-black font-light">
      <div className="absolute left-6 top-6 z-10">
        <Link
          href="/"
          className="flex items-center gap-2 text-white/70 transition-colors duration-300 hover:text-white"
        >
          <ArrowLeft size={20} aria-hidden="true" />
          <span className="text-sm tracking-wide">Back</span>
        </Link>
      </div>

      <main className="mx-auto w-full max-w-2xl px-5 py-20 sm:px-8 lg:max-w-7xl">
        <h1 className="invite-rise mb-4 text-center text-2xl font-bold tracking-tight text-white sm:text-4xl lg:mb-6 lg:text-5xl">
          About Me
        </h1>

        {/* Desktop puts the letter beside the room and the tiles; phones stack them. */}
        <div className="lg:grid lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:gap-12 xl:gap-16">
          <div className="min-w-0">
            <AboutLetter />
          </div>
          {/* Right after the letter on phones; under both columns on desktop. */}
          <SubscribeCard
            className="mt-8 lg:col-span-2 lg:row-start-2 lg:mx-auto lg:mt-10 lg:w-full lg:max-w-2xl"
            title="Want the longer version?"
            text="I write about it on Substack. Subscribe and new posts come to your inbox."
          />
          <Divider className="my-10 lg:hidden" />
          <div className="min-w-0 lg:col-start-2 lg:row-start-1 lg:py-6">
            <RoomPortal />
            <Divider className="my-10 lg:hidden" />
            <div className="mx-auto max-w-lg lg:mt-3 lg:max-w-none">
              <AboutTiles />
            </div>
          </div>
        </div>

        <Divider className="my-10 lg:my-16" />

        <h2 className="mb-6 text-center text-2xl font-bold tracking-tight text-white lg:text-3xl">Favorite Books</h2>
        <Bookshelf />

        {TRACKS.length > 0 && (
          <>
            <Divider className="my-10 lg:my-16" />
            <h2 className="mb-6 text-center text-2xl font-bold tracking-tight text-white lg:text-3xl">Record Player</h2>
            <RecordPlayer tracks={TRACKS} />
          </>
        )}

        <Divider className="my-10 lg:my-16" />

        <FavoriteFolders />
      </main>
    </div>
  )
}
