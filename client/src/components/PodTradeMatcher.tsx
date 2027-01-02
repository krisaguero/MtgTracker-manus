import { useMemo, useState } from 'react';
import {
  buildSpares,
  findDirectMatches,
  findFunctionalAlternatives,
  findMutualSwaps,
  findQueueCandidates,
  type OwnershipInput,
  type WishlistInput,
} from '@/lib/podTradeMatcher';
import { loadPodIouLedger, queueIou, type PodIouEntry } from '@/lib/podIouLedger';

type Mode = 'direct' | 'queue' | 'functional';

// Generic placeholder data only. No real member names, inventories, costs, or scans.
const MOCK_OWNERSHIP: OwnershipInput[] = [
  { memberId: 'member-a', cardName: 'Sol Ring', ownedQty: 3, reservedInDecksQty: 1, colorIdentity: 'C', manaValue: 1, speed: 'instant', oracleTags: ['mana-rock'] },
  { memberId: 'member-b', cardName: 'Arcane Signet', ownedQty: 2, reservedInDecksQty: 0, colorIdentity: 'C', manaValue: 2, speed: 'sorcery', oracleTags: ['mana-rock'] },
  { memberId: 'member-c', cardName: 'Mind Stone', ownedQty: 2, reservedInDecksQty: 1, colorIdentity: 'C', manaValue: 2, speed: 'sorcery', oracleTags: ['mana-rock', 'card-draw'] },
];

const MOCK_WISHLIST: WishlistInput[] = [
  { memberId: 'member-a', cardName: 'Arcane Signet', colorIdentity: 'C', manaValue: 2, speed: 'sorcery', oracleTags: ['mana-rock'] },
  { memberId: 'member-b', cardName: 'Sol Ring', colorIdentity: 'C', manaValue: 1, speed: 'instant', oracleTags: ['mana-rock'] },
  { memberId: 'member-c', cardName: 'Sol Ring', colorIdentity: 'C', manaValue: 1, speed: 'instant', oracleTags: ['mana-rock'] },
];

const MEMBER_LABELS: Record<string, string> = {
  'member-a': 'Pod Member A',
  'member-b': 'Pod Member B',
  'member-c': 'Pod Member C',
};

function label(id: string): string {
  return MEMBER_LABELS[id] || 'Pod member';
}

export function PodTradeMatcher() {
  const [mode, setMode] = useState<Mode>('direct');
  const [queued, setQueued] = useState<PodIouEntry[]>(() => loadPodIouLedger());

  const spares = useMemo(() => buildSpares(MOCK_OWNERSHIP), []);
  const direct = useMemo(() => findDirectMatches(spares, MOCK_WISHLIST), [spares]);
  const mutual = useMemo(() => findMutualSwaps(spares, MOCK_WISHLIST), [spares]);
  const queueCandidates = useMemo(() => findQueueCandidates(spares, MOCK_WISHLIST), [spares]);
  const functional = useMemo(() => findFunctionalAlternatives(MOCK_WISHLIST, spares), [spares]);

  function handleQueue(match: { cardName: string; fromMemberId: string; toMemberId: string; quantity: number }) {
    const entry = queueIou({
      fromMemberId: match.fromMemberId,
      toMemberId: match.toMemberId,
      cardName: match.cardName,
      quantity: match.quantity,
      credit: match.quantity,
    });
    setQueued((current) => [entry, ...current]);
  }

  return (
    <section className="border border-border bg-card p-5 space-y-4" aria-labelledby="pod-trade-matcher-heading">
      <header>
        <p className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">PRIVATE POD TRADE MATCHER</p>
        <h2 id="pod-trade-matcher-heading" className="mt-1 text-base font-semibold">Spares, swaps, and functional alternatives</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Opt-in spare counts only (available = owned − reserved in decks). No full inventory, costs, or scans are shared. Member labels are generic placeholders.
        </p>
      </header>

      <div role="group" aria-label="Matcher mode" className="inline-flex border border-border">
        {([
          ['direct', 'Direct / Mutual'],
          ['queue', 'Queue for Game Night'],
          ['functional', 'Makes It Hum'],
        ] as const).map(([value, text]) => (
          <button
            key={value}
            type="button"
            onClick={() => setMode(value)}
            aria-pressed={mode === value}
            className={`min-h-9 px-3 text-xs font-semibold ${mode === value ? 'bg-primary text-primary-foreground' : 'bg-background text-muted-foreground hover:text-foreground'}`}
          >
            {text}
          </button>
        ))}
      </div>

      <section aria-label="Spare counts">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Opt-in spare counts</h3>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {spares.map((spare, index) => (
            <li key={`${spare.memberId}-${spare.cardName}-${index}`} className="border border-border bg-background px-3 py-2 text-xs">
              <span className="font-semibold">{label(spare.memberId)}</span>
              <span className="text-muted-foreground"> · {spare.cardName}</span>
              <span className="ml-2 font-mono font-bold text-emerald-700 dark:text-emerald-300">{spare.availableQty} spare</span>
              <span className="ml-2 text-muted-foreground">({spare.ownedQty} owned − {spare.reservedInDecksQty} reserved)</span>
            </li>
          ))}
        </ul>
      </section>

      {mode === 'direct' && (
        <div className="space-y-4">
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Mutual swaps (2-way)</h3>
            {mutual.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">No reciprocal matches found.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {mutual.map((swap, index) => (
                  <li key={index} className="border border-border bg-background p-3 text-xs">
                    <span className="font-semibold">{label(swap.memberAId)}</span> gives {swap.aGivesCard}
                    <span className="mx-2 text-muted-foreground">↔</span>
                    <span className="font-semibold">{label(swap.memberBId)}</span> gives {swap.bGivesCard}
                    <span className="ml-2 border border-emerald-600/40 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">Mutual swap</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Direct matches</h3>
            {direct.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">No direct matches found.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {direct.map((match, index) => (
                  <li key={index} className="border border-border bg-background p-3 text-xs">
                    {label(match.fromMemberId)} has spare {match.cardName} → {label(match.toMemberId)} wants it
                    <span className="ml-2 font-mono">{match.quantity}×</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {mode === 'queue' && (
        <div className="space-y-4">
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Queue for game night (asymmetric sends)</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Friendly trade credits only — no real money, no cash-out. Tracked in a local Pod IOU ledger.
            </p>
            {queueCandidates.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">No asymmetric sends available.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {queueCandidates.map((match, index) => (
                  <li key={index} className="flex flex-wrap items-center justify-between gap-2 border border-border bg-background p-3 text-xs">
                    <span>
                      {label(match.fromMemberId)} sends {match.cardName} → {label(match.toMemberId)}
                      <span className="ml-2 font-mono">{match.quantity}×</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQueue(match)}
                      className="min-h-8 border border-primary px-2.5 text-xs font-semibold text-primary hover:bg-primary/10"
                    >
                      Queue (IOU)
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Local Pod IOU ledger</h3>
            {queued.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">No queued IOUs yet.</p>
            ) : (
              <ul className="mt-2 space-y-1">
                {queued.map((entry) => (
                  <li key={entry.id} className="border border-border bg-background px-3 py-2 text-xs">
                    {label(entry.fromMemberId)} → {label(entry.toMemberId)} · {entry.cardName} ×{entry.quantity}
                    <span className="ml-2 font-mono text-[10px] font-bold">{entry.status}</span>
                    <span className="ml-2 text-muted-foreground">{entry.credit} credit{entry.credit === 1 ? '' : 's'}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {mode === 'functional' && (
        <div className="space-y-4">
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">“Makes It Hum” functional alternatives</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Missing wishlist cards matched against spare cards sharing Scryfall oracle tags and color identity.
            </p>
            {functional.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">No functional alternatives found.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {functional.map((alt, index) => (
                  <li key={index} className="border border-border bg-background p-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{label(alt.wantedByMemberId)}</span>
                      <span className="text-muted-foreground">wants {alt.wantedCard}</span>
                      <span className="border border-amber-600/50 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:text-amber-200">Functional Alternative</span>
                    </div>
                    <p className="mt-1">
                      Substitute: <span className="font-semibold">{alt.alternativeCard}</span> (owned by {label(alt.spareOwnerMemberId)})
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      Shared tags: {alt.sharedTags.join(', ')} · color identity {alt.colorIdentity}
                    </p>
                    <p className="mt-1 text-muted-foreground">{alt.comparisonNote}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </section>
  );
}

export default PodTradeMatcher;
