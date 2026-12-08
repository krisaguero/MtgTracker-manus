// Design philosophy: hard-edged MTG editorial archive, with chronology as the main structure, color-coded filter chips, and product art left unobscured.
import { useMemo, useState } from 'react';
import { ArrowDownUp, ArrowLeft, ArrowRight, CalendarDays, ExternalLink, Layers3, Search, Sparkles } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { classifySet, useCommanderLibrary, type CommanderArchiveSet } from '@/hooks/useCommanderLibrary';
import { useCommanderArchiveIndex, type CommanderArchiveIndexEntry } from '@/lib/commanderArchive';
import { CatalogSkeleton } from '@/components/CatalogSkeleton';
import { InternalPageNav } from '@/components/InternalPageNav';
import { CommanderCardFrame } from '@/components/CommanderCardFrame';

type FamilyFilter = 'all' | 'set' | 'universes' | 'starter';
type CoverageFilter = 'all' | 'with-products' | 'with-local';
type SortMode = 'newest' | 'oldest' | 'cards' | 'products';

export function commanderReleaseMatchesColor(
  products: Array<{ colorIdentity?: string[] }>,
  selectedColor: string,
) {
  if (selectedColor === 'all') return true;
  return products.some((product) =>
    product.colorIdentity?.includes(selectedColor),
  );
}

export function mergeLocalOnlyCommanderReleases(
  releases: CommanderArchiveSet[],
  deckIndex: CommanderArchiveIndexEntry[],
): CommanderArchiveSet[] {
  const knownCodes = new Set(releases.map((release) => release.code.toLowerCase()));
  const grouped = new Map<string, CommanderArchiveIndexEntry[]>();

  for (const deck of deckIndex) {
    const code = deck.set_code.toLowerCase();
    if (knownCodes.has(code)) continue;
    const entries = grouped.get(code) ?? [];
    entries.push(deck);
    grouped.set(code, entries);
  }

  const localOnlyReleases = Array.from(grouped.entries()).map(([code, entries]) => {
    const first = entries[0];
    return {
      id: `local-${code}`,
      code,
      name: first.set_name,
      released_at: entries.map((entry) => entry.release_date).filter(Boolean).sort()[0] ?? '1970-01-01',
      card_count: 0,
      products: entries.map((entry) => ({
        id: `local-${code}-${entry.name}`,
        name: entry.name,
        cardCount: 100,
      })),
    } satisfies CommanderArchiveSet;
  });

  return [...releases, ...localOnlyReleases];
}

const FAMILY_LABELS: Record<FamilyFilter, string> = {
  all: 'All families',
  set: 'Set-linked',
  universes: 'Universes Beyond',
  starter: 'Starter products',
};

export default function CommanderLibrary() {
  const [, navigate] = useLocation();
  const { sets, loading, productsLoading, error } = useCommanderLibrary();
  const { entries: commanderDeckIndex, loading: commanderArchiveLoading } = useCommanderArchiveIndex();
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState<FamilyFilter>('all');
  const [coverage, setCoverage] = useState<CoverageFilter>('all');
  const [year, setYear] = useState('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');

  const [colorFilter, setColorFilter] = useState<string>('all');
  const archiveSets = useMemo(
    () => mergeLocalOnlyCommanderReleases(sets, commanderDeckIndex ?? []),
    [commanderDeckIndex, sets],
  );
  const years = useMemo(() => Array.from(new Set(archiveSets.map((set) => set.released_at.slice(0, 4)))), [archiveSets]);
  const localSetCodes = useMemo(() => new Set((commanderDeckIndex ?? []).map((deck) => deck.set_code.toLowerCase())), [commanderDeckIndex]);
  const filteredSets = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return [...archiveSets]
      .filter((set) => {
        const kind = classifySet(set);
        const matchesQuery = !normalized || set.name.toLowerCase().includes(normalized) || set.code.toLowerCase().includes(normalized) || set.products.some((product) => product.name.toLowerCase().includes(normalized));
        const matchesFamily = family === 'all' || kind === family;
        const matchesCoverage = coverage === 'all' || (coverage === 'with-products' ? set.products.length > 0 : localSetCodes.has(set.code.toLowerCase()));
        const matchesYear = year === 'all' || set.released_at.startsWith(year);
        
        // Only include releases with a product whose verified Scryfall color
        // identity includes the selected color. Unknown identities never pass.
        const matchesColor = commanderReleaseMatchesColor(set.products, colorFilter);

        return matchesQuery && matchesFamily && matchesCoverage && matchesYear && matchesColor;
      })
      .sort((a, b) => {
        if (sortMode === 'oldest') return dateValue(a) - dateValue(b);
        if (sortMode === 'cards') return b.card_count - a.card_count || dateValue(b) - dateValue(a);
        if (sortMode === 'products') return b.products.length - a.products.length || dateValue(b) - dateValue(a);
        return dateValue(b) - dateValue(a);
      });
  }, [archiveSets, colorFilter, coverage, family, localSetCodes, query, sortMode, year]);

  const productCount = commanderDeckIndex?.length ?? 0;
  const localCount = archiveSets.filter((set) => localSetCodes.has(set.code.toLowerCase())).length;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <InternalPageNav active="/commander" />
      <header className="border-b border-border bg-background">
        <div className="w-full px-4 py-3 sm:px-6 lg:px-8 2xl:px-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Back to timeline</Link>
            <div className="flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              <span className="border border-border bg-card px-3 py-2">{archiveSets.length} releases</span>
              <span className="border border-border bg-card px-3 py-2">{productCount} precon decks</span>
              <span className="border border-primary/30 bg-primary/5 px-3 py-2 text-primary">2022 → now</span>
            </div>
          </div>
         <div className="mt-4">
           <div className="border-l-4 border-primary pl-4 sm:pl-5">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-primary">Commander archive / live Scryfall index</p>
              <h1 className="mt-2 text-3xl font-bold tracking-[-0.04em] sm:text-5xl">The Commander shelf, tracked over time.</h1>
              <p className="mt-2 max-w-4xl text-sm leading-relaxed text-muted-foreground sm:text-base">A chronological library of Commander releases from 2022 forward. Filter by release year, product family, live product records, or local decklist coverage without losing the art that makes each shelf distinct.</p>
              <nav aria-label="Public Commander deck shelves" className="mt-4 flex flex-wrap gap-2">
                <Link href="/deck-gallery" className="inline-flex min-h-10 items-center gap-2 border border-border bg-card px-3 py-2 text-xs font-bold hover:border-primary">Deck Gallery <ArrowRight className="h-4 w-4" /></Link>
                <Link href="/deck-brewery/reviews" className="inline-flex min-h-10 items-center gap-2 border-2 border-primary bg-primary px-3 py-2 text-xs font-bold text-primary-foreground hover:opacity-90">Brewery reviews <ArrowRight className="h-4 w-4" /></Link>
                <Link href="/deck-brewery/matchups" className="inline-flex min-h-10 items-center gap-2 border border-border bg-card px-3 py-2 text-xs font-bold hover:border-primary">Showdowns <ArrowRight className="h-4 w-4" /></Link>
              </nav>
            </div>
          </div>
        </div>
      </header>

      <main className="w-full px-2 py-4 sm:px-4 sm:py-8 lg:px-6 2xl:px-8">
        {loading && <CatalogSkeleton kind="timeline" label="Loading historical Commander releases" />}
        {error && <div className="border-2 border-destructive/50 bg-destructive/10 p-6"><h2 className="font-bold text-destructive">Commander archive unavailable</h2><p className="mt-2 text-sm text-destructive/80">{error}</p></div>}

        {!loading && !error && (
          <>
            {commanderArchiveLoading && <div className="mb-4 border-2 border-primary/40 bg-primary/5 px-4 py-3 font-mono text-[10px] font-black uppercase tracking-wider text-primary" role="status">Loading local Commander deck coverage…</div>}
            <section className="grid gap-px border border-border bg-border md:grid-cols-3">
              <ArchiveStat icon={<CalendarDays className="h-5 w-5" />} label="Release span" value={years.length ? `${years.at(-1)} → ${years[0]}` : '—'} detail="Set chronology from the live index" />
              <ArchiveStat icon={<Layers3 className="h-5 w-5" />} label="Indexed precon decks" value={`${productCount}`} detail={productsLoading ? 'Release imagery still resolving' : 'Commander deck entries available to open'} />
              <ArchiveStat icon={<Sparkles className="h-5 w-5" />} label="Local coverage" value={`${localCount} releases`} detail="Decklists available for collection matching" />
            </section>

            <section className="mt-10 border-y border-border py-5" aria-labelledby="commander-archive-controls">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                <div><p className="text-xs font-bold uppercase tracking-[0.22em] text-muted-foreground">Archive controls</p><h2 id="commander-archive-controls" className="mt-2 text-2xl font-bold">Filter the shelf without hiding the evidence.</h2></div>
                <div className="flex items-center gap-3">
                  <div className="border-2 border-primary bg-primary/10 px-4 py-2 font-mono text-xs font-bold text-primary">
                    <span className="text-foreground text-sm font-black mr-1">{filteredSets.length}</span> matching releases
                    <span className="text-muted-foreground ml-1 font-normal">(out of {archiveSets.length} total)</span>
                  </div>
                </div>
              </div>
              <div className="mt-5 grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto_auto]">
                <label className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search release names, codes, or product names" aria-label="Search Commander releases" className="h-11 w-full border border-border bg-card pl-10 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" /></label>
                <label className="flex h-11 items-center gap-2 border border-border bg-card px-3 text-sm"><span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Year</span><select value={year} onChange={(event) => setYear(event.target.value)} className="bg-transparent font-semibold outline-none"><option value="all">All years</option>{years.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select></label>
                <label className="flex h-11 items-center gap-2 border border-border bg-card px-3 text-sm"><ArrowDownUp className="h-4 w-4 text-muted-foreground" /><span className="sr-only">Sort Commander archive</span><select value={sortMode} onChange={(event) => setSortMode(event.target.value as SortMode)} className="bg-transparent font-semibold outline-none"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="products">Most products</option><option value="cards">Largest card index</option></select></label>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Commander archive filters">
                {(Object.keys(FAMILY_LABELS) as FamilyFilter[]).map((value) => <FilterChip key={value} active={family === value} onClick={() => setFamily(value)}>{FAMILY_LABELS[value]}</FilterChip>)}
                <span className="hidden h-6 w-px bg-border sm:block" aria-hidden="true" />
                <FilterChip active={coverage === 'all'} onClick={() => setCoverage('all')}>All coverage</FilterChip>
                <FilterChip active={coverage === 'with-products'} tone="teal" onClick={() => setCoverage('with-products')}>Live products</FilterChip>
                <FilterChip active={coverage === 'with-local'} tone="amber" onClick={() => setCoverage('with-local')}>Local decklists</FilterChip>
                <span className="hidden h-6 w-px bg-border sm:block" aria-hidden="true" />
                <div className="flex items-center gap-1.5 border border-border bg-card px-2 py-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mr-1">Identity:</span>
                  {['all', 'W', 'U', 'B', 'R', 'G'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColorFilter(c)}
                      className={`h-6 w-6 font-mono text-xs font-bold uppercase ${
                        colorFilter === c ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                      title={c === 'all' ? 'All colors' : `Color ${c}`}
                    >
                      {c === 'all' ? 'All' : c}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="mt-8" aria-label="Chronological Commander release archive">
              {filteredSets.length === 0 ? <div className="border-2 border-dashed border-border p-12 text-center text-sm text-muted-foreground">No Commander releases match those filters. Color identity only includes products with a verified Scryfall color-identity value; try another color or clear your filters. <button type="button" onClick={() => { setQuery(''); setFamily('all'); setCoverage('all'); setYear('all'); setColorFilter('all'); }} className="font-semibold text-primary hover:underline">Clear the archive filters.</button></div> : <div className="relative space-y-8 pl-7 before:absolute before:bottom-0 before:left-2 before:top-0 before:w-0.5 before:bg-primary/25 lg:space-y-10 lg:pl-0">{filteredSets.map((set, index) => <div key={set.id} className="relative grid gap-4 lg:grid-cols-[170px_minmax(0,1fr)] lg:gap-8"><div className="relative lg:pt-7"><span className="absolute -left-[31px] top-7 h-4 w-4 border-2 border-background bg-primary lg:left-auto lg:right-[-25px]" /><p className="text-xs font-black uppercase tracking-[0.18em] text-primary">{formatDate(set.released_at)}</p><p className="mt-1 font-mono text-sm font-bold text-foreground">{set.code.toUpperCase()}</p><p className="mt-2 text-xs leading-relaxed text-muted-foreground">{set.card_count ? `${set.card_count} indexed cards` : 'Local decklist coverage'}</p></div><div className={index % 2 === 0 ? 'lg:translate-x-0' : 'lg:translate-x-8'}><CommanderArchiveCard set={set} deckEntries={(commanderDeckIndex ?? []).filter((deck) => deck.set_code.toLowerCase() === set.code.toLowerCase())} hasLocalDecklist={localSetCodes.has(set.code.toLowerCase())} onOpen={() => navigate(`/${set.parent_set_code || set.code}`)} /></div></div>)}</div>}
            </section>
          </>
        )}<details className="mt-8 border border-border bg-card p-4"><summary className="cursor-pointer font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground">Archive &amp; source notes</summary><p className="mt-3 text-xs leading-relaxed text-muted-foreground"><strong className="text-foreground">Archive rule.</strong> The release index comes from Scryfall; local decklists are labeled separately so imported collection matching never implies unsupported coverage.</p></details>
      </main>

      <footer className="mt-12 border-t border-border bg-muted/30 py-8"><div className="w-full px-4 text-center text-sm text-muted-foreground sm:px-6 lg:px-8 2xl:px-12"><p>Archive metadata and product discovery powered by <a href="https://scryfall.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">Scryfall</a>. Magic: The Gathering is © Wizards of the Coast.</p></div></footer>
    </div>
  );
}

function dateValue(set: CommanderArchiveSet) { return new Date(`${set.released_at}T00:00:00`).getTime(); }

function ArchiveStat({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return <div className="bg-card p-5"><div className="text-primary">{icon}</div><p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-bold">{value}</p><p className="mt-1 text-sm text-muted-foreground">{detail}</p></div>;
}

function FilterChip({ children, active, onClick, tone = 'indigo' }: { children: React.ReactNode; active: boolean; onClick: () => void; tone?: 'indigo' | 'teal' | 'amber' }) {
  const tones = { indigo: 'border-primary/40 text-primary', teal: 'border-teal-600/40 text-teal-700', amber: 'border-amber-600/50 text-amber-800' };
  return <button type="button" onClick={onClick} className={`border px-3 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${active ? 'border-primary bg-primary text-primary-foreground' : `bg-card hover:bg-muted ${tones[tone]}`}`}>{children}</button>;
}

function CommanderArchiveCard({ set, deckEntries, hasLocalDecklist, onOpen }: { set: CommanderArchiveSet; deckEntries: CommanderArchiveIndexEntry[]; hasLocalDecklist: boolean; onOpen: () => void }) {
  return <article className="border-2 border-border bg-card p-5 transition-colors hover:border-primary sm:p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{formatDate(set.released_at)} · {set.code.toUpperCase()}</p><h3 className="mt-2 text-2xl font-bold tracking-tight">{set.name}</h3><p className="mt-2 text-sm text-muted-foreground">{set.card_count ? `${set.card_count} cards in the Scryfall index` : 'Local decklist-backed release group'}</p></div><div className="flex flex-wrap justify-end gap-2 text-[10px] font-bold uppercase tracking-wider"><span className="border border-border bg-background px-2 py-1">{classifySet(set)}</span>{hasLocalDecklist && <span className="border border-amber-600/50 bg-amber-500/10 px-2 py-1 text-amber-800">Local decklists</span>}</div></div><div className="mt-5 grid gap-3 sm:grid-cols-2">{        deckEntries.length > 0 ? deckEntries.map((deck) => {
          const product = set.products.find((entry) => normalizeDeckName(entry.name) === normalizeDeckName(deck.name));
          return (
            <div key={`${deck.set_code}-${deck.name}`} className="flex min-w-0 gap-3 border-2 border-border bg-background p-4">
              <CommanderCardFrame cardName={deck.commander[0]?.name || deck.name} fallbackSrc={product?.imageUrl} alt={`${deck.name} Commander helming card`} compact />
              <div className="min-w-0 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-sm leading-snug">{deck.name}</p>
                    <span className="border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[9px] font-bold text-primary">Precon Deck</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">Official Commander deck · {deck.synopsis || '100-card preconstructed release'}</p>
                  {(() => {
                    return <p className="mt-3 border-l-2 border-primary/50 pl-2 text-xs leading-relaxed"><span className="font-bold uppercase tracking-wider text-primary">Helmed by</span><br />{deck.commander.map((commander) => commander.name).join(' · ')}</p>;
                  })()}
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <Link href={`/precon/${deck.set_code}/${slugifyDeck(deck.name)}`} className="inline-flex items-center gap-1 border border-primary bg-primary px-2 py-1 font-mono text-[10px] font-bold uppercase text-primary-foreground hover:bg-primary/90">Open precon deck <ArrowRight className="h-3 w-3" /></Link>
                  {product?.scryfall_uri && (
                    <a href={product.scryfall_uri} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-primary hover:underline">
                      Scryfall View ↗
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        }) : <div className="border border-dashed border-border p-4 text-sm text-muted-foreground">Scryfall has not exposed a product card for this release yet; the set catalog remains available.</div>}</div><div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><p className="text-xs leading-relaxed text-muted-foreground">{hasLocalDecklist ? 'Collection matching is available for at least one local decklist in this release.' : 'Use the live set catalog to browse every indexed card.'}</p><button type="button" onClick={onOpen} className="inline-flex items-center gap-2 border border-primary bg-primary px-3 py-2 text-xs font-bold uppercase tracking-wider text-primary-foreground transition-colors hover:bg-primary/90">Open set catalog <ExternalLink className="h-3 w-3" /></button></div></article>;
}

function normalizeDeckName(value: string) { return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function slugifyDeck(value: string) { return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

function formatDate(value: string) { return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(`${value}T00:00:00`)); }
