import { TiltCard } from '@/components/ui/tilt-card'
import { InView } from '@/components/about/in-view'

const CARD = 'h-full rounded-2xl bg-white/[0.04] border border-white/[0.06] p-5'
const LABEL = 'text-white/50 text-xs uppercase tracking-widest'

const DIMENSIONS = [
  { left: 'E', right: 'I', value: 85, label: 'Introverted' },
  { left: 'S', right: 'N', value: 80, label: 'Intuitive' },
  { left: 'F', right: 'T', value: 75, label: 'Thinking' },
  { left: 'P', right: 'J', value: 70, label: 'Judging' },
]

const TRAITS = ['Independent', 'Determined', 'Practical', 'Driven', 'Unconventional']

const COMPASS = { economic: 0.63, social: -1.74 }

const delay = (ms: number) => ({ animationDelay: `${ms}ms` })

/**
 * The "things about me" tiles. Every entrance here is a CSS animation in
 * about.css that waits, paused, for its tile to scroll into view.
 */
export function AboutTiles() {
  return (
    <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
      {/* Numerology: counts up to 33, then rings out */}
      <InView>
        <TiltCard className={`${CARD} flex flex-col items-center justify-center text-center`}>
          <p className={`${LABEL} mb-3`}>numerology</p>
          <div className="relative inline-block">
            <span className="tile-ring" aria-hidden="true" />
            <span className="tile-ring" aria-hidden="true" style={delay(1700)} />
            <span className="sr-only">33</span>
            <span aria-hidden="true" className="tile-count text-6xl font-bold tracking-tight tabular-nums" />
            <div className="absolute inset-0 rounded-full bg-purple-500 opacity-30 blur-2xl" />
          </div>
          <p className="text-white/50 text-xs mt-2">master number</p>
        </TiltCard>
      </InView>

      {/* Hogwarts House: the snake slithers in along its own trail */}
      <InView>
        <TiltCard
          className="h-full rounded-2xl border p-5 text-center"
          style={{
            background: 'linear-gradient(135deg, rgba(21,71,52,0.3) 0%, rgba(10,35,25,0.3) 100%)',
            borderColor: 'rgba(34,197,94,0.15)',
          }}
        >
          <p className={`${LABEL} mb-2`}>hogwarts house</p>
          <div className="relative mx-auto h-10 w-40" aria-hidden="true">
            <svg viewBox="0 0 160 40" className="absolute inset-0 h-full w-full overflow-visible">
              <path
                className="tile-trail"
                pathLength={1}
                d="M-40 20 C-25 0 -15 0 0 20 S25 40 40 20 S65 0 80 20"
                fill="none"
                stroke="#22c55e"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>
            <span className="tile-snake absolute left-0 top-0 text-3xl leading-none">🐍</span>
          </div>
          <p
            className="text-2xl font-bold"
            style={{
              background: 'linear-gradient(180deg, #86efac 0%, #166534 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Slytherin
          </p>
          <p className="text-white/50 text-xs mt-2 italic">though I know nothing about Harry Potter</p>
        </TiltCard>
      </InView>

      {/* Myers-Briggs: each bar fills and lights its letter */}
      <InView>
        <TiltCard className={CARD}>
          <div className="flex items-center justify-between mb-4">
            <p className={LABEL}>myers-briggs</p>
            <span className="text-blue-400 text-sm font-semibold">
              <span className="sr-only">INTJ-A</span>
              <span aria-hidden="true" className="inline-flex">
                {DIMENSIONS.map((dim, i) => (
                  <span key={dim.right} className="tile-letter" style={delay(700 + i * 180)}>
                    {dim.right}
                  </span>
                ))}
                <span className="tile-letter" style={delay(1500)}>
                  -A
                </span>
              </span>
            </span>
          </div>
          <div className="space-y-3">
            {DIMENSIONS.map((dim, i) => (
              <div key={dim.label} className="flex items-center gap-2">
                <span className="text-white/50 text-[10px] w-3 text-center font-mono">{dim.left}</span>
                <div className="flex-1 h-2 bg-white/[0.06] rounded-full overflow-hidden">
                  <div className="h-full" style={{ width: `${dim.value}%` }}>
                    <div
                      className="tile-bar h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                      style={delay(150 + i * 180)}
                    />
                  </div>
                </div>
                <span className="text-blue-400 text-[10px] w-3 text-center font-mono font-bold">{dim.right}</span>
              </div>
            ))}
          </div>
          <p className="text-white/50 text-xs mt-3 text-center">Assertive Architect</p>
        </TiltCard>
      </InView>

      {/* Principles You: the name is struck like hot metal, the traits pop in */}
      <InView>
        <TiltCard className={CARD}>
          <p className={`${LABEL} mb-3`}>principles you</p>
          <p
            className="tile-forge text-3xl font-bold text-center mb-3"
            style={{
              background: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            The Shaper
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {TRAITS.map((t, i) => (
              <span
                key={t}
                className="tile-pop text-[10px] uppercase tracking-wider text-amber-400/70 bg-amber-400/[0.08] rounded-full px-3 py-1"
                style={delay(450 + i * 90)}
              >
                {t}
              </span>
            ))}
          </div>
        </TiltCard>
      </InView>

      {/* Political compass: the axes draw, then the dot drops into place */}
      <InView className="sm:col-span-2">
        <TiltCard className={CARD}>
          <p className={`${LABEL} mb-4`}>political compass</p>
          <div className="relative w-40 sm:w-48 h-40 sm:h-48 mx-auto my-4">
            <div className="absolute top-0 left-0 w-1/2 h-1/2 bg-[#7c3aed]/10 rounded-tl-lg" />
            <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-[#3b82f6]/10 rounded-tr-lg" />
            <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-[#22c55e]/10 rounded-bl-lg" />
            <div className="absolute bottom-0 right-0 w-1/2 h-1/2 bg-[#eab308]/10 rounded-br-lg" />
            <div className="tile-axis-y absolute top-0 bottom-0 left-1/2 w-px bg-white/20" />
            <div className="tile-axis-x absolute left-0 right-0 top-1/2 h-px bg-white/20" />
            <span className="absolute -left-1 top-1/2 -translate-y-1/2 -translate-x-full text-[9px] text-white/50">Left</span>
            <span className="absolute -right-1 top-1/2 -translate-y-1/2 translate-x-full text-[9px] text-white/50">Right</span>
            <span className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-full text-[9px] text-white/50">Auth</span>
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-full text-[9px] text-white/50">Lib</span>
            <div
              className="absolute"
              style={{
                left: `${50 + (COMPASS.economic / 10) * 50}%`,
                top: `${50 - (COMPASS.social / 10) * 50}%`,
              }}
            >
              <span className="tile-ripple absolute -left-5 -top-5 size-10 rounded-full border border-emerald-300" />
              <span
                className="tile-drop absolute -left-1.5 -top-1.5 size-3 rounded-full bg-emerald-400 border-2 border-white"
                style={{ boxShadow: '0 0 12px rgba(52, 211, 153, 0.6)' }}
              />
            </div>
          </div>
          <div className="flex items-center justify-center gap-4 mt-4">
            <span className="text-white/50 text-xs">Economic <span className="text-emerald-400">+0.63</span></span>
            <span className="text-white/20">·</span>
            <span className="text-white/50 text-xs">Social <span className="text-emerald-400">-1.74</span></span>
          </div>
        </TiltCard>
      </InView>
    </div>
  )
}
