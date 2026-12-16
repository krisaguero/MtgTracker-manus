import { useEffect, useMemo, useState } from 'react';
import { Link } from 'wouter';
import type { OwnedCard } from '@/lib/manaboxParser';
import { findPrivateMoverHighlights, type ShelfMoverSnapshot } from '@/lib/shelfMoverHighlights';

interface PublicMoverFeed extends ShelfMoverSnapshot {
  status?: string;
  signalCount?: number;
}

function formatDate(value: string): string {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? 'date unavailable' : parsed.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function ShelfMoverHighlights({ inventory }: { inventory: readonly OwnedCard[] | null }) {
  const [feed, setFeed] = useState<PublicMoverFeed | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');

  useEffect(() => {
    let active = true;
    void fetch('/mtg-movers.json', { headers: { Accept: 'application/json' }, cache: 'force-cache' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Mover snapshot unavailable.');
        return await response.json() as PublicMoverFeed;
      })
      .then((value) => { if (active) { setFeed(value); setStatus('ready'); } })
      .catch(() => { if (active) setStatus('unavailable'); });
    return () => { active = false; };
  }, []);

  const matches = useMemo(() => feed ? findPrivateMoverHighlights(feed, inventory) : [], [feed, inventory]);
  const sourceDate = feed?.generatedAt ? formatDate(feed.generatedAt) : 'date unavailable';

  return (
    <section className="rounded-lg border border-border bg-card p-5 space-y-4" aria-labelledby="shelf-mover-highlights-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="shelf-mover-highlights-heading" className="text-base font-semibold">Movers in your private shelf</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">Matching happens in this browser. Your card names, quantities, and matches are not sent, shared, or added to a public profile.</p>
        </div>
        <Link href="/movers" className="border border-border px-3 py-2 text-xs font-semibold text-primary hover:border-primary">Movers &amp; precon ledger →</Link>
      </div>

      {status === 'ready' && <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">Public mover snapshot: {sourceDate} · historical data, not live prices.</p>}
      {status === 'loading' ? <p role="status" className="text-xs text-muted-foreground">Loading the dated public mover snapshot…</p>
        : status === 'unavailable' ? <p role="status" className="text-xs text-muted-foreground">The public mover snapshot is unavailable right now.</p>
          : !inventory ? <p className="text-xs text-muted-foreground">Sign in and load your private inventory to match the public mover list. Until then, no ownership matches are shown.</p>
            : matches.length === 0 ? <p className="text-xs text-muted-foreground">No cards matched the current public mover snapshot against your loaded inventory.</p>
              : <>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {matches.map((mover) => <li key={`${mover.name}:${mover.setCode}:${mover.collectorNumber}`} className="flex items-center justify-between gap-3 rounded-md border border-border bg-background px-3 py-2.5">
                    <div className="min-w-0">
                      <Link href={`/card/${encodeURIComponent(mover.name)}`} className="truncate text-sm font-semibold underline-offset-4 hover:text-primary hover:underline">{mover.name}</Link>
                      <p className="mt-0.5 text-[10px] text-muted-foreground">{mover.category} · {mover.setCode.toUpperCase()}{mover.collectorNumber ? ` #${mover.collectorNumber}` : ''} · {mover.printMatch === 'set' ? 'set matched' : 'name only; verify printing'}</p>
                    </div>
                    <div className="shrink-0 text-right font-mono text-xs">
                      <strong className={mover.percentChange >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}>{mover.percentChange > 0 ? '+' : ''}{mover.percentChange.toFixed(1)}%</strong>
                      <span className="block text-[10px] text-muted-foreground">{mover.ownedCopies} owned · ${mover.currentUsd.toFixed(2)} snapshot</span>
                    </div>
                  </li>)}
                </ul>
              </>}
    </section>
  );
}

export default ShelfMoverHighlights;
