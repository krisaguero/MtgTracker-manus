import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { BarChart3, Trophy } from 'lucide-react';
import { getDeckGalleryDisplayMeta, isDeckGalleryWip, loadDeckGallery, type DeckGalleryEntry } from '@/lib/deckGallery';

const BASIC_LAND_NAMES = new Set(['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Wastes']);

type HallOfFameCard = { name: string; deckCount: number };

const COMMANDER_IDENTITIES: ReadonlyArray<{ code: string; name: string; group: string }> = [
  { code: 'W', name: 'Mono White', group: 'Mono' }, { code: 'U', name: 'Mono Blue', group: 'Mono' }, { code: 'B', name: 'Mono Black', group: 'Mono' }, { code: 'R', name: 'Mono Red', group: 'Mono' }, { code: 'G', name: 'Mono Green', group: 'Mono' },
  { code: 'WU', name: 'Azorius', group: 'Guilds' }, { code: 'UB', name: 'Dimir', group: 'Guilds' }, { code: 'BR', name: 'Rakdos', group: 'Guilds' }, { code: 'RG', name: 'Gruul', group: 'Guilds' }, { code: 'WG', name: 'Selesnya', group: 'Guilds' }, { code: 'WB', name: 'Orzhov', group: 'Guilds' }, { code: 'UR', name: 'Izzet', group: 'Guilds' }, { code: 'BG', name: 'Golgari', group: 'Guilds' }, { code: 'WR', name: 'Boros', group: 'Guilds' }, { code: 'UG', name: 'Simic', group: 'Guilds' },
  { code: 'WUB', name: 'Esper', group: 'Shards / Wedges' }, { code: 'UBR', name: 'Grixis', group: 'Shards / Wedges' }, { code: 'BRG', name: 'Jund', group: 'Shards / Wedges' }, { code: 'WRG', name: 'Naya', group: 'Shards / Wedges' }, { code: 'WUG', name: 'Bant', group: 'Shards / Wedges' }, { code: 'WBG', name: 'Abzan', group: 'Shards / Wedges' }, { code: 'WUR', name: 'Jeskai', group: 'Shards / Wedges' }, { code: 'UBG', name: 'Sultai', group: 'Shards / Wedges' }, { code: 'WBR', name: 'Mardu', group: 'Shards / Wedges' }, { code: 'URG', name: 'Temur', group: 'Shards / Wedges' },
  { code: 'WUBR', name: 'Yore-Tiller', group: '4-Color' }, { code: 'UBRG', name: 'Glint-Eye', group: '4-Color' }, { code: 'WBRG', name: 'Dune-Brood', group: '4-Color' }, { code: 'WURG', name: 'Ink-Treader', group: '4-Color' }, { code: 'WUBG', name: 'Witch-Maw', group: '4-Color' },
  { code: 'WUBRG', name: '5-Color', group: '5-Color' }, { code: 'C', name: 'Colorless', group: 'Colorless' },
];
const WUBRG_ORDER = ['W', 'U', 'B', 'R', 'G'] as const;

function getDeckIdentityCode(entry: DeckGalleryEntry): string {
  const raw = entry as unknown as { colorIdentity?: unknown; colorIdentityCodes?: unknown };
  const source = Array.isArray(raw.colorIdentityCodes) ? raw.colorIdentityCodes : Array.isArray(raw.colorIdentity) ? raw.colorIdentity : [];
  const letters = new Set<string>();
  for (const value of source) {
    const upper = String(value).toUpperCase();
    if (WUBRG_ORDER.includes(upper as (typeof WUBRG_ORDER)[number])) letters.add(upper);
  }
  if (letters.size === 0) {
    const text = `${entry.title ?? ''} ${entry.commander ?? ''}`.toUpperCase();
    for (const letter of WUBRG_ORDER) if (new RegExp(`\\b${letter}\\b`).test(text)) letters.add(letter);
  }
  const code = WUBRG_ORDER.filter((letter) => letters.has(letter)).join('');
  return code || 'C';
}

export function DeckGalleryStatsPanel() {
  const [hallOfFame, setHallOfFame] = useState<HallOfFameCard[]>([]);
  const [identityCounts, setIdentityCounts] = useState<Record<string, number>>({});
  const [readyToPlayCount, setReadyToPlayCount] = useState(0);
  const [theorycraftCount, setTheorycraftCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    loadDeckGallery()
      .then((res) => {
        if (cancelled) return;
        const entries = Array.isArray(res) ? res : res?.entries ?? [];
        const counts = new Map<string, number>();
        for (const entry of entries) {
          const seenInDeck = new Set<string>();
          const mainCards = Array.isArray(entry.main) ? entry.main : [];
          const sideCards = Array.isArray(entry.sideboard) ? entry.sideboard : [];
          const commanders = Array.isArray(entry.helm?.commanders) ? entry.helm.commanders : [];
          for (const card of [...mainCards, ...sideCards, ...commanders]) {
            const name = card?.name?.trim();
            if (!name || BASIC_LAND_NAMES.has(name)) continue;
            seenInDeck.add(name);
          }
          for (const name of Array.from(seenInDeck)) counts.set(name, (counts.get(name) ?? 0) + 1);
        }
        setHallOfFame(
          Array.from(counts.entries())
            .map(([name, deckCount]) => ({ name, deckCount }))
            .sort((a, b) => b.deckCount - a.deckCount || a.name.localeCompare(b.name))
            .slice(0, 10)
        );
        const idCounts: Record<string, number> = {};
        let ready = 0;
        let wip = 0;
        for (const entry of entries) {
          const code = getDeckIdentityCode(entry);
          idCounts[code] = (idCounts[code] ?? 0) + 1;
          if (isDeckGalleryWip(entry)) wip += 1;
          else ready += 1;
        }
        setIdentityCounts(idCounts);
        setReadyToPlayCount(ready);
        setTheorycraftCount(wip);
      })
      .catch(() => {
        if (!cancelled) setHallOfFame([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <details className="mx-auto mt-6 max-w-7xl rounded-xl border border-border bg-card p-4 sm:p-5" aria-label="Deck Gallery stats">
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-base font-black">
          <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" /> Stats · Hall of Fame, Color Pie &amp; Tendencies
        </span>
        <span className="font-mono text-[10px] font-black uppercase tracking-wider text-muted-foreground">
          {readyToPlayCount} Ready to Play · {theorycraftCount} Theorycraft
        </span>
      </summary>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section aria-labelledby="hall-of-fame-heading">
          <h3 id="hall-of-fame-heading" className="flex items-center gap-2 text-lg font-black">
            <Trophy className="h-4 w-4 text-amber-600" /> Hall of Fame: Top 10 Most-Used Cards
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">Non-basic cards across the Deck Archive.</p>
          {loading ? (
            <p className="mt-3 font-mono text-xs uppercase text-muted-foreground">Calculating…</p>
          ) : hallOfFame.length === 0 ? (
            <p className="mt-3 font-mono text-xs uppercase text-muted-foreground">Card counts are currently unavailable.</p>
          ) : (
            <ol className="mt-3 grid gap-2 sm:grid-cols-2">
              {hallOfFame.map((card, index) => (
                <li key={card.name} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs">
                  <span className="min-w-0 truncate"><span className="mr-2 font-mono font-black text-primary">#{String(index + 1).padStart(2, '0')}</span><Link href={`/card/${encodeURIComponent(card.name)}`} className="font-bold hover:text-primary hover:underline">{card.name}</Link></span>
                  <span className="shrink-0 font-mono font-bold text-muted-foreground">{card.deckCount} decks</span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section aria-labelledby="color-pie-heading">
          <h3 id="color-pie-heading" className="text-lg font-black">32-Identity Color Pie &amp; Guild Coverage Map</h3>
          <p className="mt-1 text-xs text-muted-foreground">Color identity coverage across Mono, Guilds, Shards/Wedges, 4-Color, 5-Color, and Colorless.</p>
          <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {COMMANDER_IDENTITIES.map((identity) => {
              const count = identityCounts[identity.code] ?? 0;
              const body = (
                <div className={`rounded-lg border p-2 ${count > 0 ? 'border-primary bg-primary/10' : 'border-border bg-background opacity-70'}`}>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-xs font-black">{identity.code}</span>
                    <span className="font-mono text-[10px] font-bold">{count}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[10px] font-semibold">{identity.name}</div>
                </div>
              );
              return count > 0 ? <Link key={identity.code} href="/deck-gallery" aria-label={`${identity.name} (${identity.code}): ${count} decks`}>{body}</Link> : <div key={identity.code}>{body}</div>;
            })}
          </div>
        </section>
        <section aria-labelledby="guild-tendencies-heading" className="lg:col-span-2">
          <h3 id="guild-tendencies-heading" className="text-lg font-black">Top Guild &amp; Color Tendencies</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {COMMANDER_IDENTITIES.filter((i) => (identityCounts[i.code] ?? 0) > 0)
              .sort((a, b) => (identityCounts[b.code] ?? 0) - (identityCounts[a.code] ?? 0))
              .slice(0, 4)
              .map((i) => (
                <span key={i.code} className="rounded-full border border-primary/50 bg-primary/10 px-2.5 py-1 font-mono text-xs font-bold">{i.code} · {i.name} ({identityCounts[i.code]})</span>
              ))}
            {Object.keys(identityCounts).length === 0 && <span className="text-xs text-muted-foreground">Loading deck tendencies…</span>}
          </div>
          <p className="mt-3 font-mono text-xs text-muted-foreground">{readyToPlayCount} Ready to Play / {theorycraftCount} Theorycraft</p>
        </section>
      </div>
    </details>
  );
}

export default DeckGalleryStatsPanel;
