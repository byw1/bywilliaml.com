import { cardName, handTotal, isRed, type Card } from '@/lib/blackjack/game'

function FlatCard({ card, index }: { card: Card; index: number }) {
  return (
    <div
      role="img"
      aria-label={cardName(card)}
      className={`flex h-[92px] w-16 shrink-0 flex-col items-center justify-center rounded-lg border text-2xl font-bold shadow-lg ${
        card.hidden ? 'border-yellow-600/50 bg-[#121016]' : 'border-black/10 bg-[#fbf8f0]'
      } ${isRed(card.suit) ? 'text-red-700' : 'text-neutral-900'}`}
      style={{ marginLeft: index > 0 ? -20 : 0 }}
    >
      {!card.hidden && (
        <>
          <span className="leading-none">{card.rank}</span>
          <span className="leading-tight">{card.suit}&#xFE0E;</span>
        </>
      )}
    </div>
  )
}

/** The table without WebGL: the same hands as plain cards on green. */
export function FlatTable({ player, dealer, swept }: { player: Card[]; dealer: Card[]; swept: boolean }) {
  return (
    <div className="absolute inset-0 grid place-items-center px-4">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-3xl border border-yellow-600/40 bg-gradient-to-b from-[#12734b] to-[#073a27] p-6">
        {[
          { name: 'dealer', hand: dealer },
          { name: 'you', hand: player },
        ].map(({ name, hand }) => (
          <div key={name}>
            <p className="mb-2 flex justify-between text-xs uppercase tracking-widest text-white/60">
              {name}
              {!swept && hand.length > 0 && <span className="tabular-nums">{handTotal(hand)}</span>}
            </p>
            <div className="flex min-h-[92px] justify-center">
              {!swept && hand.map((card, i) => <FlatCard key={card.id} card={card} index={i} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
