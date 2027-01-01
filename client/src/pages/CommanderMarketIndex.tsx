import { useMemo } from 'react';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { ArrowLeft, ExternalLink, Flame, Sparkles, TrendingUp } from 'lucide-react';
import { Link } from 'wouter';
import type { RawCommanderDeck } from '@/data/commanderDecklists';
import { resolveDeckMarketValue, useMarketPriceIndex } from '@/lib/marketPriceIndex';
import { edhrecCommanderHref, edhrecSnapshotDate, edhrecSourceUrl, edhrecTopCommanders } from '@/data/edhrecTopCommanders';
import { slugify } from '@/hooks/useCommanderDeck';
import commanderCardPriceMeta from '@/data/commanderCardPriceMeta.json';
import { InternalPageNav } from '@/components/InternalPageNav';
import { useCommanderArchive } from '@/lib/commanderArchive';
import { PreconUpgradeLedger } from '@/components/PreconUpgradeLedger';

const edhrecByName = new Map(edhrecTopCommanders.map((commander) => [commander.name.toLowerCase(), commander]));
const priceMeta = commanderCardPriceMeta as {
  generatedAt?: string;
  priceDate?: string;
  source?: string;
  coverage?: { total?: number; resolved?: number; unresolved?: number; tcgplayer?: number; cardkingdom?: number; cardmarket?: number; usdCurrency?: string; cardmarketCurrency?: string };
};
const priceDate = priceMeta.priceDate || 'snapshot date unavailable';
const priceSource = priceMeta.source || 'Card-price index';
const priceCoverage = priceMeta.coverage || {};
const coverageTotal = Number(priceCoverage.total) || 0;
const coverageUsd = Number(priceCoverage.resolved) || 0;
const coverageMissing = Number(priceCoverage.unresolved) || 0;

function watchReason(deck: RawCommanderDeck, rank: number | null, indexedValue: number) {
  if (rank !== null && rank <= 10) return 'Hot demand + strong commander discovery';
  if (rank !== null && rank <= 20) return 'Top-20 EDHREC demand signal';
  if (indexedValue >= 200) return 'High indexed card equity; verify sealed price';
  return 'Watch for price and demand confirmation';
}

function preconRows(decks: RawCommanderDeck[], resolveDeckMarketValue: typeof import('@/lib/marketPriceIndex').resolveDeckMarketValue) {
  return decks.map((deck) => {
    const value = resolveDeckMarketValue(deck);
    const demand = deck.commander.map((commander) => edhrecByName.get(commander.name.toLowerCase())).filter(Boolean)[0];
    return { deck, value, demand: demand ?? null, rank: demand?.rank ?? null, heat: demand ? Math.max(0, 21 - demand.rank) * 10 + value.totalUsd / 10 : value.totalUsd / 10 };
  }).filter((row) => row.demand || row.value.totalUsd >= 150).sort((a, b) => b.heat - a.heat).slice(0, 18);
}

export default function CommanderMarketIndex() {
  const { loading: marketPriceLoading } = useMarketPriceIndex();
  const { decks, loading: archiveLoading } = useCommanderArchive();
  const rows = useMemo(() => decks ? preconRows(decks, resolveDeckMarketValue) : [], [decks, marketPriceLoading]);
  return <div className="min-h-screen bg-background text-foreground">
    <section aria-label="Commander market header" className="border-b border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-8">
        <Breadcrumbs items={[{ label: 'Market', href: '/movers' }, { label: 'Commander Market' }]} />
        <Link href="/precons" className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-primary hover:underline"><ArrowLeft className="h-4 w-4" /> Precon library</Link>
        <div className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-primary">Commander market intelligence</p>
            <h1 className="mt-3 max-w-4xl text-4xl font-black tracking-tight sm:text-6xl">The Commander demand index</h1>
            <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">A practical watchlist for precon buyers: dated exact-printing card equity, price coverage, and EDHREC deck-building demand in one place. Collector&apos;s Edition rows do not substitute regular printings when a variant quote is unavailable. Hot badges identify demand signals—not guaranteed returns.</p>
          </div>
          <div className="border-2 border-amber-500 bg-amber-500/10 p-4 font-mono text-xs">
            <p className="font-black uppercase text-amber-700 dark:text-amber-400">Directional only</p>
            <p className="mt-1 max-w-xs text-muted-foreground">No sealed MSRP or sell-through history is available for every product. Verify current listings before buying.</p>
          </div>
        </div>
      </div>
    </section>
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-8">
      <section className="grid gap-4 md:grid-cols-3" aria-label="Source dates and market coverage">
        <div className="border-2 border-primary bg-primary/10 p-5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-primary">EDHREC window</p>
          <p className="mt-2 text-2xl font-black">Past month</p>
          <p className="mt-1 text-xs text-muted-foreground">Snapshot: {edhrecSnapshotDate}</p>
        </div>
        <div className="border-2 border-border bg-card p-5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Card-price index · {priceSource}</p>
          <p className="mt-2 text-2xl font-black text-primary">{priceDate}</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">USD quotes: {coverageUsd.toLocaleString()} / {coverageTotal.toLocaleString()} printings · {coverageMissing.toLocaleString()} unresolved. Cardmarket {priceMeta.coverage?.cardmarketCurrency || 'EUR'} values are excluded from USD equity.</p>
          <a href="https://mtgjson.com/api/v5/AllPricesToday.json.gz" target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">Open source feed <ExternalLink className="h-3 w-3" /></a>
        </div>
        <div className="border-2 border-border bg-card p-5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Internal links</p>
          <p className="mt-2 text-2xl font-black">{archiveLoading ? 'Loading…' : `${rows.length} watchlist decks`}</p>
          <p className="mt-1 text-xs text-muted-foreground">Each row opens the indexed decklist</p>
        </div>
      </section>
      <section className="border-2 border-amber-500 bg-gradient-to-r from-amber-500/20 via-primary/10 to-transparent p-6">
        <div className="flex items-center gap-2 font-mono text-xs font-black uppercase tracking-widest text-amber-700 dark:text-amber-400"><Flame className="h-4 w-4" /> Hot demand desk</div>
        <h2 className="mt-3 text-3xl font-black">Where demand and precon value overlap</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">The strongest candidates combine a commander already attracting EDHREC brewers with meaningful indexed value in the 100-card list. The index does not subtract sealed acquisition cost, so a high card total is a research lead—not an automatic buy.</p>
      </section>
      <section className="border-2 border-border bg-card p-6">
        <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">Precon value watchlist</p><h2 className="mt-2 text-2xl font-black">Hot and high-equity decks</h2><p className="mt-2 text-xs text-muted-foreground">Indexed card equity uses the {priceDate} price snapshot and counts only resolved USD quotes.</p></div>
          <Link href="/precons" className="font-mono text-xs font-bold uppercase text-primary hover:underline">Browse full precon library →</Link>
        </div>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">{rows.map((row, index) => <PreconWatchCard key={`${row.deck.set_code}-${row.deck.name}-${row.deck.release_date}`} row={row} index={index} />)}</div>
      </section>
      <section className="border-2 border-border bg-card p-6">
        <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">EDHREC commander index</p><h2 className="mt-2 text-2xl font-black">Top commanders by decks created</h2><p className="mt-2 text-sm text-muted-foreground">This is a demand index, not a power ranking. Counts are captured from EDHREC’s public past-month page.</p></div>
          <a href={edhrecSourceUrl} target="_blank" rel="noopener noreferrer" className="font-mono text-xs font-bold uppercase text-primary hover:underline">Open EDHREC source ↗</a>
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{edhrecTopCommanders.map((commander) => <a key={commander.name} href={edhrecCommanderHref(commander.name)} target="_blank" rel="noopener noreferrer" className={`group border-2 p-4 transition-colors hover:border-primary ${commander.rank <= 5 ? 'border-amber-500 bg-amber-500/10' : commander.rank <= 10 ? 'border-primary/60 bg-primary/5' : 'border-border bg-background'}`}><div className="flex items-start justify-between gap-3"><span className="font-mono text-xs font-black text-primary">#{commander.rank}</span>{commander.rank <= 5 && <Sparkles className="h-4 w-4 text-amber-500" />}</div><h3 className="mt-3 min-h-10 font-bold leading-snug group-hover:text-primary">{commander.name}</h3><p className="mt-3 font-mono text-xs text-muted-foreground"><strong className="text-foreground">{commander.decksPastMonth.toLocaleString()}</strong> decks this month</p></a>)}</div>
      </section>
      <PreconUpgradeLedger />
    </main>
  </div>;
}

function PreconWatchCard({ row, index }: { row: ReturnType<typeof preconRows>[number]; index: number }) {
  const { deck, value, demand, rank } = row;
  const hot = rank !== null && rank <= 10;
  return <article className={`relative border-2 p-5 ${hot ? 'border-amber-500 bg-amber-500/10 shadow-[6px_6px_0_0_rgba(245,158,11,0.35)]' : 'border-border bg-background'}`}>
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs font-black text-primary">{String(index + 1).padStart(2, '0')}</span>{hot && <span className="inline-flex items-center gap-1 border-2 border-amber-500 bg-amber-500 px-2 py-1 font-mono text-[10px] font-black uppercase text-black"><Flame className="h-3 w-3" /> Hot</span>}{demand && <span className="border border-primary px-2 py-1 font-mono text-[10px] font-bold uppercase text-primary">EDHREC #{rank}</span>}</div>
        <h3 className="mt-3 text-xl font-black leading-tight">{deck.name}</h3>
        <p className="mt-1 font-mono text-[10px] uppercase text-muted-foreground">{deck.commander.map((commander) => commander.name).join(' · ')} · {deck.release_date}</p>
      </div>
      <TrendingUp className={`h-6 w-6 ${hot ? 'text-amber-500' : 'text-primary'}`} />
    </div>
    <div className="mt-5 grid grid-cols-3 gap-2 border-y border-border py-3 font-mono text-xs"><div><span className="block text-[10px] uppercase text-muted-foreground">Indexed equity</span><strong className="text-lg text-primary">${value.totalUsd.toFixed(2)}</strong></div><div><span className="block text-[10px] uppercase text-muted-foreground">Coverage</span><strong className="text-lg">{value.coveragePercent}%</strong></div><div><span className="block text-[10px] uppercase text-muted-foreground">Demand</span><strong className="text-lg">{demand ? demand.decksPastMonth.toLocaleString() : '—'}</strong></div></div>
    <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{watchReason(deck, rank, value.totalUsd)}. Compare this equity against a real sealed listing and check whether the value is concentrated in reprints or unique cards.</p>
    <div className="mt-5 flex flex-wrap gap-3 font-mono text-xs font-bold uppercase"><Link href={`/deck/${deck.set_code.toLowerCase()}/${slugify(deck.name)}`} className="border-2 border-primary px-3 py-2 text-primary hover:bg-primary hover:text-primary-foreground">Open decklist</Link>{demand && <a href={edhrecCommanderHref(demand.name)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 border-2 border-border px-3 py-2 hover:border-primary">EDHREC commander <ExternalLink className="h-3 w-3" /></a>}</div>
  </article>;
}
