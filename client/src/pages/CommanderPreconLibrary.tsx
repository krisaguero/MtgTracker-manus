import { useState, useMemo, useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowLeft, Check, ChevronDown, ExternalLink, Filter, Search, ShieldCheck, ShoppingBag, Sparkles, Star, Users, Layers, Zap } from 'lucide-react';
import type { RawCommanderDeck } from '@/data/commanderDecklists';
import { mtgjsonPreconCatalog } from '@/data/mtgjsonPreconCatalog';
import { slugify } from '@/hooks/useCommanderDeck';
import { loadOwnedPrecons, recordPreconAcquisition, toggleOwnedPrecon, type OwnedPreconEntry } from '@/lib/preconInventory';
import { simulatePreconCoverage } from '@/lib/preconCoverageSimulation';
import { loadOwnedCollection } from '@/lib/manaboxParser';
import { LOCAL_WORKSPACE_CHANGED_EVENT } from '@/lib/localWorkspace';
import { detectInventoryDeckCompletions } from '@/lib/inventoryDeckCompletion';
import { productAssetFor } from '@/data/preconProductAssets';
import { InternalPageNav } from '@/components/InternalPageNav';
import { CommanderCardFrame } from '@/components/CommanderCardFrame';
import { resolveDeckMarketValue } from '@/lib/marketPriceIndex';
import { useMarketPriceIndex } from '@/lib/marketPriceIndex';
import { useCommanderArchive } from '@/lib/commanderArchive';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatRadarDate, preconReleaseRadar } from '@/data/preconReleaseRadar';
import { preconIsPreorder, preconMarketplaceLinks } from '@/lib/preconMarketplaceLinks';
import { buildTcgplayerCardSearchUrl } from '@/lib/affiliateLinks';
import { PreconColorBarometer } from '@/components/PreconColorBarometer';
import preconColorIdentities from '@/data/preconColorIdentities.json';

interface PreconLibraryItem extends RawCommanderDeck {
  slug: string;
  msrp: number | null;
  orderUrl: string;
  isPartner: boolean;
  guild?: string;
  colorIdentity: string[];
  colorCategory: string;
  isCollectorEdition: boolean;
}

const GUILDS = [
  { name: 'All Color Identities', code: 'all' },
  { name: 'Azorius (WU)', code: 'WU' },
  { name: 'Dimir (UB)', code: 'UB' },
  { name: 'Rakdos (BR)', code: 'BR' },
  { name: 'Gruul (RG)', code: 'RG' },
  { name: 'Selesnya (WG)', code: 'WG' },
  { name: 'Orzhov (WB)', code: 'WB' },
  { name: 'Izzet (UR)', code: 'UR' },
  { name: 'Golgari (BG)', code: 'BG' },
  { name: 'Boros (WR)', code: 'WR' },
  { name: 'Simic (UG)', code: 'UG' },
  { name: 'Partner / Friends', code: 'PARTNER' },
  { name: 'Mono-color', code: 'MONO' },
  { name: 'Three-color', code: 'TRI' },
  { name: 'Four-color', code: 'QUAD' },
  { name: 'Five-color', code: 'FIVE' },
  { name: 'Colorless', code: 'COLORLESS' },
];

function buildExtendedPreconLibrary(commanderDecklists: RawCommanderDeck[]): PreconLibraryItem[] {
  return commanderDecklists.map((deck) => {
  const slug = slugify(deck.name);
  const releaseYear = deck.release_date ? new Date(deck.release_date).getFullYear() : 2024;
  const msrp = null; // MTGJSON does not publish a sealed MSRP; never infer one from release year.

  const identityKey = `${slug}-${deck.set_code.toLowerCase()}`;
  const identity = (preconColorIdentities.records as Record<string, { category: string; colorIdentity: string[] }>)[identityKey];
  const colorCategory = identity?.category || 'UNKNOWN';
  const isPartner = colorCategory === 'PARTNER' || deck.commander.length > 1;
  const isCollectorEdition = /collector'?s? edition/i.test(deck.name);

  return {
    ...deck,
    slug,
    msrp,
    orderUrl: buildTcgplayerCardSearchUrl(`${deck.name} commander deck`, 'commander-library').href,
    isPartner,
    isCollectorEdition,
    guild: colorCategory,
    colorIdentity: identity?.colorIdentity || [],
    colorCategory,
  };
  }).sort((a, b) => (b.release_date || '').localeCompare(a.release_date || '') || a.name.localeCompare(b.name));
}

function matchesColorFilter(category: string | undefined, selected: string) {
  if (!category) return false;
  if (selected === 'MONO' || selected === 'TRI' || selected === 'QUAD') return category.startsWith(`${selected}-`);
  return category === selected;
}

function collectorPairKey(name: string) {
  return name
    .replace(/\s*collector'?s?\s*edition\b/i, '')
    .replace(/\s*\([^)]*\)\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export default function CommanderPreconLibrary() {
  useMarketPriceIndex();
  const { decks: commanderDecklists, loading: archiveLoading } = useCommanderArchive();
  const [showCollectorPrecons, setShowCollectorPrecons] = useState(false);
  const [collectorDecks, setCollectorDecks] = useState<RawCommanderDeck[]>([]);
  const [collectorLoading, setCollectorLoading] = useState(false);
  const EXTENDED_PRECON_LIBRARY = useMemo(() => {
    const baseDecks = (commanderDecklists ?? []).filter((deck) => !/collector'?s? edition/i.test(deck.name));
    const combined = showCollectorPrecons ? [...baseDecks, ...collectorDecks] : baseDecks;
    return buildExtendedPreconLibrary(combined);
  }, [commanderDecklists, collectorDecks, showCollectorPrecons]);
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGuild, setSelectedGuild] = useState('all');
  const [filterOwnedOnly, setFilterOwnedOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'name' | 'value'>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [showMarketBreakdown, setShowMarketBreakdown] = useState(false);
  const [showOwnershipChecklist, setShowOwnershipChecklist] = useState(false);
  const [ownedPrecons, setOwnedPrecons] = useState<OwnedPreconEntry[]>(() => loadOwnedPrecons());
  const [inventoryCards, setInventoryCards] = useState(() => loadOwnedCollection());
  const [acquisitionSlug, setAcquisitionSlug] = useState<string | null>(null);
  const [acquisitionCost, setAcquisitionCost] = useState('');
  const [acquisitionDate, setAcquisitionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [acquisitionSource, setAcquisitionSource] = useState('');
  const [acquisitionBoosters, setAcquisitionBoosters] = useState('');
  const [acquisitionNotes, setAcquisitionNotes] = useState('');

  const inventoryDeckCompletions = useMemo(
    () => detectInventoryDeckCompletions(EXTENDED_PRECON_LIBRARY, inventoryCards, slugify),
    [EXTENDED_PRECON_LIBRARY, inventoryCards],
  );
  const inventoryOwnedSlugs = useMemo(
    () => new Set(
      Array.from(inventoryDeckCompletions.values())
        .filter((status) => status.complete)
        .map((status) => status.deckSlug.toLowerCase()),
    ),
    [inventoryDeckCompletions],
  );
  const effectiveOwnedSlugs = useMemo(
    () => new Set([
      ...ownedPrecons.map((entry) => entry.deckSlug.toLowerCase()),
      ...Array.from(inventoryOwnedSlugs),
    ]),
    [ownedPrecons, inventoryOwnedSlugs],
  );
  const simulatedCoverage = useMemo(() => {
    return simulatePreconCoverage(commanderDecklists ?? [], effectiveOwnedSlugs, slugify);
  }, [commanderDecklists, effectiveOwnedSlugs]);

  const handleToggleOwned = (deck: PreconLibraryItem) => {
    const updated = toggleOwnedPrecon(deck.slug, deck.name, deck.set_code);
    setOwnedPrecons(updated);
  };

  const beginAcquisition = (deck: PreconLibraryItem) => {
    const existing = ownedPrecons.find((entry) => entry.deckSlug.toLowerCase() === deck.slug.toLowerCase());
    setAcquisitionSlug(deck.slug);
    setAcquisitionCost(existing?.costBasisUsd?.toFixed(2) || '');
    setAcquisitionDate(existing?.acquiredAt || new Date().toISOString().slice(0, 10));
    setAcquisitionSource(existing?.acquisitionSource || 'Costco');
    setAcquisitionBoosters(existing?.includedBoosters?.toString() || '');
    setAcquisitionNotes(existing?.notes || '');
  };

  const saveAcquisition = (deck: PreconLibraryItem) => {
    const cost = Number(acquisitionCost);
    if (!Number.isFinite(cost) || cost < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(acquisitionDate)) return;
    setOwnedPrecons(recordPreconAcquisition({
      deckSlug: deck.slug,
      setName: deck.name,
      setCode: deck.set_code,
      costBasisUsd: cost,
      acquiredAt: acquisitionDate,
      acquisitionSource,
      includedBoosters: acquisitionBoosters ? Math.max(0, Math.floor(Number(acquisitionBoosters))) : undefined,
      notes: acquisitionNotes,
    }));
    setAcquisitionSlug(null);
  };

  const acquisitionDeck = acquisitionSlug ? EXTENDED_PRECON_LIBRARY.find((deck) => deck.slug === acquisitionSlug) : undefined;
  const acquisitionRecord = acquisitionSlug ? ownedPrecons.find((entry) => entry.deckSlug.toLowerCase() === acquisitionSlug.toLowerCase()) : undefined;
  const acquisitionValue = acquisitionDeck ? resolveDeckMarketValue(acquisitionDeck).totalUsd : 0;
  const acquisitionGain = acquisitionRecord?.costBasisUsd === undefined ? null : acquisitionValue - acquisitionRecord.costBasisUsd;

  const filteredDecks = useMemo(() => {
    return EXTENDED_PRECON_LIBRARY.filter((deck) => {
      if (deck.isCollectorEdition && !showCollectorPrecons) return false;
      if (selectedGuild !== 'all' && !matchesColorFilter(deck.colorCategory, selectedGuild)) return false;
      if (filterOwnedOnly) {
        const isManuallyOwned = ownedPrecons.some((o) => o.deckSlug.toLowerCase() === deck.slug.toLowerCase());
        const inventoryCompletion = inventoryDeckCompletions.get(deck.slug.toLowerCase());
        if (!isManuallyOwned && !inventoryCompletion?.complete) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = deck.name.toLowerCase().includes(q);
        const matchesSet = deck.set_name.toLowerCase().includes(q) || deck.set_code.toLowerCase().includes(q);
        const matchesCommander = deck.commander.some((c) => c.name.toLowerCase().includes(q));
        if (!matchesName && !matchesSet && !matchesCommander) return false;
      }
      return true;
    });
  }, [EXTENDED_PRECON_LIBRARY, searchQuery, selectedGuild, filterOwnedOnly, ownedPrecons, inventoryDeckCompletions, showCollectorPrecons]);

  const sortedDecks = useMemo(() => {
    return [...filteredDecks].sort((a, b) => {
      if (sortOrder === 'name') return a.name.localeCompare(b.name);
      if (sortOrder === 'value') return resolveDeckMarketValue(b).totalUsd - resolveDeckMarketValue(a).totalUsd;
      const dateCompare = (b.release_date || '').localeCompare(a.release_date || '');
      return sortOrder === 'oldest' ? -dateCompare || a.name.localeCompare(b.name) : dateCompare || a.name.localeCompare(b.name);
    });
  }, [filteredDecks, sortOrder]);

  const collectorPriceComparisons = useMemo(() => {
    const regularByPair = new Map<string, PreconLibraryItem>();
    for (const deck of EXTENDED_PRECON_LIBRARY) {
      if (!deck.isCollectorEdition) regularByPair.set(collectorPairKey(deck.name), deck);
    }
    return EXTENDED_PRECON_LIBRARY
      .filter((deck) => deck.isCollectorEdition)
      .map((collectorDeck) => {
        const rawDeck = regularByPair.get(collectorPairKey(collectorDeck.name));
        const rawValue = rawDeck ? resolveDeckMarketValue(rawDeck) : null;
        const foilValue = resolveDeckMarketValue(collectorDeck);
        const premiumPercent = rawValue && rawValue.totalUsd > 0
          ? ((foilValue.totalUsd - rawValue.totalUsd) / rawValue.totalUsd) * 100
          : null;
        return { collectorDeck, rawDeck, rawValue, foilValue, premiumPercent };
      })
      .sort((a, b) => (b.premiumPercent ?? -Infinity) - (a.premiumPercent ?? -Infinity));
  }, [EXTENDED_PRECON_LIBRARY]);

  const PAGE_SIZE = 18;
  const totalPages = Math.max(1, Math.ceil(sortedDecks.length / PAGE_SIZE));
  const visibleDecks = sortedDecks.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedGuild, filterOwnedOnly, sortOrder]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!showCollectorPrecons || collectorDecks.length > 0) return;
    let active = true;
    setCollectorLoading(true);
    void import('@/data/mtgjsonPreconDecks.json')
      .then((module) => {
        if (!active) return;
        const records = (module.default as RawCommanderDeck[]).filter((deck) => /collector'?s? edition/i.test(deck.name));
        setCollectorDecks(records);
      })
      .catch(() => {
        if (active) setCollectorDecks([]);
      })
      .finally(() => {
        if (active) setCollectorLoading(false);
      });
    return () => { active = false; };
  }, [showCollectorPrecons, collectorDecks.length]);

  useEffect(() => {
    const refreshInventory = () => setInventoryCards(loadOwnedCollection());
    window.addEventListener(LOCAL_WORKSPACE_CHANGED_EVENT, refreshInventory);
    window.addEventListener('storage', refreshInventory);
    return () => {
      window.removeEventListener(LOCAL_WORKSPACE_CHANGED_EVENT, refreshInventory);
      window.removeEventListener('storage', refreshInventory);
    };
  }, []);

  const ownershipSummary = useMemo(() => {
    return EXTENDED_PRECON_LIBRARY.reduce((summary, deck) => {
      const isManuallyOwned = ownedPrecons.some((owned) => owned.deckSlug.toLowerCase() === deck.slug.toLowerCase());
      const inventoryCompletion = inventoryDeckCompletions.get(deck.slug.toLowerCase());
      const deckCardNames = [...deck.commander, ...deck.cards].map((card) => card.name.toLowerCase());
      const coveragePct = inventoryCompletion?.coveragePercent || 0;
      const isOwned = isManuallyOwned || inventoryCompletion?.complete === true;
      const value = resolveDeckMarketValue(deck).totalUsd;
      if (isOwned) {
        summary.ownedValue += value;
        summary.ownedCount += 1;
      } else {
        summary.unownedValue += value;
        summary.unownedCount += 1;
      }
      summary.status.set(deck.slug, { isOwned, coveragePct, inventoryComplete: inventoryCompletion?.complete === true, inventoryMatchedCopies: inventoryCompletion?.matchedCopies || 0, inventoryTotalCopies: inventoryCompletion?.totalCopies || deckCardNames.length });
      return summary;
    }, { ownedValue: 0, unownedValue: 0, ownedCount: 0, unownedCount: 0, status: new Map<string, { isOwned: boolean; coveragePct: number; inventoryComplete: boolean; inventoryMatchedCopies: number; inventoryTotalCopies: number }>() });
  }, [EXTENDED_PRECON_LIBRARY, ownedPrecons, inventoryDeckCompletions]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <InternalPageNav active="/precons" />
      {/* Top Header */}
      <header className="border-b border-border bg-background">
        <div className="w-full px-4 py-3 sm:px-6 lg:px-8 2xl:px-12 flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="gap-2 font-mono text-xs uppercase">
            <ArrowLeft className="w-4 h-4" /> Back to Sets
          </Button>
          <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground uppercase">
            <span>Commander Precon Archive ({EXTENDED_PRECON_LIBRARY.length} Decks)</span>
          </div>
        </div>
      </header>

      <main className="w-full px-2 py-6 sm:px-4 sm:py-8 lg:px-6 2xl:px-8 space-y-8">
        {archiveLoading && <div className="border-2 border-primary/40 bg-primary/5 px-4 py-3 font-mono text-[10px] font-black uppercase tracking-wider text-primary" role="status">Loading Commander deck archive…</div>}
        {/* Hero Banner with Creative Art Styling */}
        <div className="relative border-2 border-border bg-card overflow-hidden p-6 sm:p-10">
          <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px]" />
          <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-20 hidden lg:block bg-gradient-to-l from-primary to-transparent pointer-events-none" />
          
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 border-2 border-primary bg-primary/10 px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider text-primary">
              <Sparkles className="h-4 w-4" /> Creative Deck Archive &amp; Inventory Suite
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">Commander Precon Library</h1>
            <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
              Explore chronologically sequenced Commander preconfigured decks with boxed product artwork, primary commanders, indexed card values, and automatic baseline inventory matching. Sealed MSRP is shown only where a dated source is available.
            </p>
            <Link href="/commander-market" className="inline-flex items-center gap-2 border-2 border-amber-500 bg-amber-500 px-4 py-2 font-mono text-xs font-black uppercase tracking-wider text-black transition-transform hover:-translate-y-0.5">
              <Sparkles className="h-4 w-4" /> Open Commander demand index →
            </Link>
            <Link href="/precon-command-center" className="inline-flex items-center gap-2 border-2 border-primary bg-background px-4 py-2 font-mono text-xs font-black uppercase tracking-wider text-primary transition-colors hover:bg-primary/10">
              Open precon command center →
            </Link>
          </div>
        </div>

        <details className="border-2 border-amber-500/60 bg-amber-500/5 p-5 sm:p-6 group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-mono text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-400" aria-labelledby="precon-release-radar">
            <span><span id="precon-release-radar">Precon release radar</span> <span className="font-normal text-muted-foreground">· spoiler and schedule watch</span></span>
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-4 border-t border-amber-500/30 pt-4">
          <div className="flex flex-col gap-3 border-b border-amber-500/30 pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-amber-700 dark:text-amber-400">Recent releases &amp; spoiler watch</p><h2 id="precon-release-radar" className="mt-2 text-2xl font-black tracking-tight">Precon release radar</h2><p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">Confirmed decklists are separated from announced products and community schedule claims. A radar item is not added to the complete decklist catalog until its list is published and indexed.</p></div>
            <span className="font-mono text-[10px] font-bold uppercase text-muted-foreground">Updated Oct 4, 2026</span>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {preconReleaseRadar.map((item) => {
              const statusClass = item.status === 'released' ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : item.status === 'announced' ? 'border-primary bg-primary/10 text-primary' : 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-400';
              return <article key={item.name} className="border-2 border-border bg-card p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold leading-snug">{item.name}</h3><p className="mt-1 font-mono text-[10px] uppercase text-muted-foreground">{item.productLine}</p></div><span className={`shrink-0 border px-2 py-1 font-mono text-[9px] font-black uppercase tracking-wider ${statusClass}`}>{item.status === 'released' ? 'Decklist live' : item.status === 'announced' ? 'Announced' : 'Verify'}</span></div><p className="mt-3 text-xs leading-relaxed text-muted-foreground">{item.detail}</p><div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3 font-mono text-[10px] uppercase"><span className="text-foreground">{formatRadarDate(item.releaseDate)}</span><a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{item.sourceLabel} ↗</a></div></article>;
            })}
          </div>
          </div>
        </details>

        <section className="border-2 border-primary/40 bg-gradient-to-br from-primary/5 via-card to-amber-500/5 p-5 sm:p-6" aria-labelledby="mtgjson-catalog-scan">
          <div className="flex flex-col gap-4 border-b border-border pb-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-black uppercase tracking-[0.2em] text-primary">Automated structured-data scan</p>
              <h2 id="mtgjson-catalog-scan" className="mt-2 text-2xl font-black tracking-tight">New Commander products, without guessed decklists.</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">MTGJSON deck and set records are checked daily. A product joins this deck catalog only after its full Commander record matches the metadata and contains exactly 100 card copies with names, quantities, set codes, collector numbers, and MTGJSON UUIDs. Missing or incomplete records stay pending.</p>
            </div>
            <div className="shrink-0 border border-border bg-background p-3 font-mono text-[10px] uppercase">
              <span className="block text-muted-foreground">MTGJSON build · {mtgjsonPreconCatalog.sourceBuildDate || 'date unavailable'}</span>
              <strong className="mt-1 block text-foreground">Scanned {new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC', timeZoneName: 'short' }).format(new Date(mtgjsonPreconCatalog.scanTimestamp))}</strong>
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="border border-border bg-card p-3"><span className="font-mono text-[9px] font-bold uppercase text-muted-foreground">New to baseline</span><strong className="mt-1 block text-2xl font-black">{mtgjsonPreconCatalog.statistics.newlyDiscoveredCommanderDecks}</strong></div>
            <div className="border border-emerald-500/40 bg-emerald-500/5 p-3"><span className="font-mono text-[9px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Complete lists imported</span><strong className="mt-1 block text-2xl font-black">{mtgjsonPreconCatalog.statistics.completeDecks}</strong></div>
            <div className="border border-amber-500/40 bg-amber-500/5 p-3"><span className="font-mono text-[9px] font-bold uppercase text-amber-700 dark:text-amber-400">Pending / unverified lists</span><strong className="mt-1 block text-2xl font-black">{mtgjsonPreconCatalog.statistics.pendingDecks}</strong></div>
            <div className="border border-border bg-card p-3"><span className="font-mono text-[9px] font-bold uppercase text-muted-foreground">Recent &amp; upcoming sets</span><strong className="mt-1 block text-2xl font-black">{mtgjsonPreconCatalog.statistics.recentAndUpcomingSets}</strong></div>
          </div>
          {mtgjsonPreconCatalog.decks.some((item) => item.status === 'pending') && (
            <div className="mt-4 border-2 border-amber-500/50 bg-amber-500/5 p-4" aria-label="Pending Commander products">
              <h3 className="font-mono text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">Products awaiting a complete, verified list</h3>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {mtgjsonPreconCatalog.decks.filter((item) => item.status === 'pending').map((item) => (
                  <article key={`${item.code}-${item.fileName}`} className="border border-border bg-background p-3">
                    <div className="flex items-start justify-between gap-3"><div><h4 className="font-bold">{item.name}</h4><p className="mt-1 font-mono text-[10px] uppercase text-muted-foreground">{item.code} · {item.releaseDate ? formatRadarDate(item.releaseDate) : 'Release date unavailable'}</p></div><span className="border border-amber-500 px-2 py-1 font-mono text-[9px] font-black uppercase text-amber-700 dark:text-amber-300">Pending</span></div>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{item.reason || 'No complete deck record available yet.'}</p>
                    <a href={item.metadataSourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-primary hover:underline">MTGJSON metadata ↗</a>
                  </article>
                ))}
              </div>
            </div>
          )}
          <details className="mt-4 border-t border-border pt-4">
            <summary className="cursor-pointer list-none font-mono text-xs font-black uppercase tracking-wider text-primary">Review {mtgjsonPreconCatalog.statistics.completeDecks} complete imported products and their source records</summary>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {mtgjsonPreconCatalog.decks.filter((item) => item.status === 'complete').map((item) => (
                <article key={`${item.code}-${item.fileName}`} className="border border-border bg-card p-3">
                  <h3 className="font-bold leading-snug">{item.name}</h3>
                  <p className="mt-1 font-mono text-[10px] uppercase text-muted-foreground">{item.code} · {item.releaseDate ? formatRadarDate(item.releaseDate) : 'Release date unavailable'} · {item.totalCardCopies} cards</p>
                  <p className="mt-2 font-mono text-[9px] uppercase text-muted-foreground">Scanned {new Date(item.scanTimestamp).toISOString().replace('T', ' ').slice(0, 16)} UTC</p>
                  <div className="mt-3 flex flex-wrap gap-3 border-t border-border pt-2 font-mono text-[10px] font-bold uppercase">
                    <Link href={`/deck/${item.code.toLowerCase()}/${slugify(item.name)}`} className="text-primary hover:underline">Open decklist →</Link>
                    <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary">Full MTGJSON record ↗</a>
                  </div>
                </article>
              ))}
            </div>
          </details>
          <div className="mt-4 flex flex-wrap gap-4 border-t border-border pt-3 font-mono text-[10px] font-bold uppercase">
            <a href={mtgjsonPreconCatalog.sources?.deckList || mtgjsonPreconCatalog.sourceUrls.deckList} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">MTGJSON DeckList index ↗</a>
            <a href={mtgjsonPreconCatalog.sources?.setList || mtgjsonPreconCatalog.sourceUrls.setList} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">MTGJSON SetList index ↗</a>
            <Link href="/spoiler-calendar" className="text-primary hover:underline">Open visual release &amp; verified-spoiler gallery →</Link>
          </div>
        </section>

        <PreconColorBarometer decks={EXTENDED_PRECON_LIBRARY} ownedSlugs={effectiveOwnedSlugs} />
        {/* Filter Toolbar */}
        <div className="border-2 border-border bg-card p-4 space-y-4">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search precons by name, set code, or primary commander..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 font-mono text-xs bg-background border-2 border-border"
              />
            </div>

            {/* Guild Filter Dropdown */}
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-primary shrink-0" />
              <select
                value={selectedGuild}
                onChange={(e) => setSelectedGuild(e.target.value)}
                className="bg-background border-2 border-border px-3 py-2 font-mono text-xs uppercase focus:border-primary focus:outline-none w-full sm:w-auto"
              >
                {GUILDS.map((g) => (
                  <option key={g.code} value={g.code}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Owned Toggle */}
            <button
              type="button"
              onClick={() => setFilterOwnedOnly(!filterOwnedOnly)}
              className={`border-2 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors shrink-0 inline-flex items-center justify-center gap-2 ${
                filterOwnedOnly ? 'border-emerald-500 bg-emerald-500 text-black' : 'border-border bg-background text-foreground hover:border-emerald-500'
              }`}
            >
              <ShieldCheck className="h-4 w-4" /> {filterOwnedOnly ? 'Showing Owned / Fully Covered' : 'Filter Owned Decks'}
            </button>

            <button
              type="button"
              onClick={() => setShowCollectorPrecons((visible) => !visible)}
              aria-pressed={showCollectorPrecons}
              className={`border-2 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors shrink-0 inline-flex items-center justify-center gap-2 ${showCollectorPrecons ? 'border-fuchsia-500 bg-fuchsia-500 text-black' : 'border-border bg-background text-foreground hover:border-fuchsia-500'}`}
            >
              <Sparkles className="h-4 w-4" /> {showCollectorPrecons ? 'Hide Collector Editions' : 'Show Collector Editions'}
            </button>
          </div>

          {showCollectorPrecons && <div className="border-t border-border pt-3 font-mono text-[10px] font-bold uppercase tracking-wider text-fuchsia-700 dark:text-fuchsia-300" role="status">
            {collectorLoading ? 'Loading collector deck records…' : `Collector Editions visible · ${collectorDecks.length} premium deck records · foil commander treatment enabled`}
          </div>}

          <div className="flex items-center justify-between pt-2 border-t border-border font-mono text-xs text-muted-foreground">
            <span>Showing <strong className="text-foreground">{filteredDecks.length}</strong> of {EXTENDED_PRECON_LIBRARY.length} precons · page {currentPage} / {totalPages} · 18 per page</span>
            <span>18 per page · click a deck to inspect 100-card contents &amp; missing singles</span>
          </div>
          <div className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Sort
              <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value as typeof sortOrder)} className="border-2 border-border bg-background px-3 py-2 text-xs text-foreground focus:border-primary focus:outline-none">
                <option value="newest">Newest releases</option>
                <option value="oldest">Oldest releases</option>
                <option value="name">Name A–Z</option>
                <option value="value">Highest indexed value</option>
              </select>
            </label>
            <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider">
              <button type="button" onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} disabled={currentPage === 1} className="border-2 border-border bg-background px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40 hover:border-primary">← Previous</button>
              <span className="px-1 text-muted-foreground">Page {currentPage} of {totalPages}</span>
              <button type="button" onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))} disabled={currentPage === totalPages} className="border-2 border-border bg-background px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40 hover:border-primary">Next →</button>
            </div>
          </div>
        </div>

        <section className="border-2 border-emerald-500/60 bg-emerald-500/5 p-5 sm:p-6" aria-labelledby="precon-ownership-tally">
          <div className="flex flex-col gap-3 border-b border-emerald-500/30 pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">Collection checklist</p><h2 id="precon-ownership-tally" className="mt-2 text-2xl font-black tracking-tight">Approximate owned vs. not-owned value</h2><p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">Check a deck manually, or let the second inventory layer auto-check it when every required card copy is covered by your imported collection. Partial matches remain visible as coverage but are not counted as owned.</p></div>
            <span className="font-mono text-[10px] font-bold uppercase text-muted-foreground">Indexed card equity · not sealed resale value</span>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="border-2 border-emerald-500 bg-emerald-500/10 p-4"><span className="font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Owned / matched</span><strong className="mt-1 block text-2xl font-black">${ownershipSummary.ownedValue.toFixed(2)}</strong><span className="font-mono text-xs text-muted-foreground">{ownershipSummary.ownedCount} decks</span></div>
            <div className="border-2 border-border bg-card p-4"><span className="font-mono text-[10px] font-bold uppercase text-muted-foreground">Not owned / unmatched</span><strong className="mt-1 block text-2xl font-black">${ownershipSummary.unownedValue.toFixed(2)}</strong><span className="font-mono text-xs text-muted-foreground">{ownershipSummary.unownedCount} decks</span></div>
            <div className="border-2 border-primary bg-primary/10 p-4"><span className="font-mono text-[10px] font-bold uppercase text-primary">Catalog total</span><strong className="mt-1 block text-2xl font-black text-primary">${(ownershipSummary.ownedValue + ownershipSummary.unownedValue).toFixed(2)}</strong><span className="font-mono text-xs text-muted-foreground">{EXTENDED_PRECON_LIBRARY.length} decks indexed</span></div>
          </div>
          <details className="mt-5 border-t border-border pt-4" open={showOwnershipChecklist} onToggle={(event) => setShowOwnershipChecklist(event.currentTarget.open)}>
            <summary className="cursor-pointer list-none font-mono text-xs font-black uppercase tracking-wider text-primary">Open owned-precon checklist</summary>
            {showOwnershipChecklist && <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {EXTENDED_PRECON_LIBRARY.map((deck) => {
                const status = ownershipSummary.status.get(deck.slug);
                const manuallyOwned = ownedPrecons.some((owned) => owned.deckSlug.toLowerCase() === deck.slug.toLowerCase());
                const inventoryComplete = status?.inventoryComplete === true;
                const coverageLabel = inventoryComplete
                  ? `Inventory complete · ${status.inventoryMatchedCopies}/${status.inventoryTotalCopies} copies`
                  : manuallyOwned
                    ? `Manually owned · ${status?.coveragePct || 0}% card coverage`
                    : status && status.coveragePct > 0
                      ? `Partial inventory · ${status.coveragePct}% card coverage`
                      : 'Not counted owned';
                return <label key={`checklist-${deck.slug}`} className="flex cursor-pointer items-start gap-3 border border-border bg-card p-3 hover:border-emerald-500"><input type="checkbox" checked={manuallyOwned || inventoryComplete} disabled={inventoryComplete} onChange={() => handleToggleOwned(deck)} className="mt-0.5 h-4 w-4 accent-emerald-500" /><span className="min-w-0"><span className="block truncate text-sm font-bold">{deck.name}</span><span className="font-mono text-[10px] uppercase text-muted-foreground">{coverageLabel}</span></span></label>;
              })}
            </div>}
          </details>
        </section>

        {effectiveOwnedSlugs.size > 0 && (
          <details className="border-2 border-cyan-500/60 bg-cyan-500/5 p-5 sm:p-6" aria-labelledby="precon-coverage-simulation">
            <summary className="cursor-pointer list-none font-mono text-xs font-black uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
              <span id="precon-coverage-simulation">Simulate owned-deck coverage across the full archive</span>
              <span className="ml-2 font-normal text-muted-foreground">· {effectiveOwnedSlugs.size} owned deck{effectiveOwnedSlugs.size === 1 ? '' : 's'} treated as virtual card pools</span>
            </summary>
            <div className="mt-4 border-t border-cyan-500/30 pt-4">
              <p className="max-w-4xl text-sm leading-relaxed text-muted-foreground">
                This is a planning simulation, not an inventory import. Every card in your checked owned precon decks is treated as virtually available, then compared against every other indexed Commander deck—including Collector’s Edition records and decks outside your scanned library.
              </p>
              {simulatedCoverage.length === 0 ? (
                <p className="mt-4 border border-cyan-500/30 bg-background p-4 text-sm text-muted-foreground">All indexed decks are already marked owned, or the archive is still loading.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead><tr className="border-b border-cyan-500/30 font-mono text-[10px] uppercase tracking-wider text-muted-foreground"><th className="px-3 py-2">Target deck</th><th className="px-3 py-2">Virtual coverage</th><th className="px-3 py-2">Matched cards</th><th className="px-3 py-2">Next singles to source</th></tr></thead>
                    <tbody>
                      {simulatedCoverage.slice(0, 10).map((result) => (
                        <tr key={`simulated-${result.deck.set_code}-${result.deck.name}`} className="border-b border-border/70 align-top hover:bg-cyan-500/5">
                          <td className="px-3 py-3"><Link href={`/precon/${result.deck.set_code}/${slugify(result.deck.name)}`} className="font-bold text-primary hover:underline">{result.deck.name}</Link><span className="mt-1 block font-mono text-[10px] uppercase text-muted-foreground">{result.deck.set_code}</span></td>
                          <td className="px-3 py-3"><strong className={`text-lg ${result.coveragePercent >= 75 ? 'text-emerald-600' : result.coveragePercent >= 40 ? 'text-cyan-700 dark:text-cyan-300' : 'text-foreground'}`}>{result.coveragePercent}%</strong></td>
                          <td className="px-3 py-3 font-mono">{result.matchedCards} / {result.totalCards}</td>
                          <td className="max-w-[260px] px-3 py-3 text-muted-foreground">{result.missingCards.slice(0, 3).join(' · ')}{result.missingCards.length > 3 ? ` · +${result.missingCards.length - 3} more` : ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Showing the top 10 targets by virtual card coverage · quantities included · duplicate copies are not reserved across decks.</p>
                </div>
              )}
            </div>
          </details>
        )}

        {acquisitionDeck && (
          <section className="border-2 border-primary bg-primary/5 p-5 sm:p-6" aria-labelledby="precon-acquisition-tracker">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div><p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-primary">Acquisition ledger</p><h2 id="precon-acquisition-tracker" className="mt-2 text-xl font-black">Track {acquisitionDeck.name}</h2><p className="mt-1 text-sm text-muted-foreground">Cost basis is saved with the owned-precon record. Gain is calculated against the current indexed card-equity baseline, not a sealed resale quote.</p></div>
              <button type="button" onClick={() => setAcquisitionSlug(null)} className="font-mono text-xs font-bold uppercase text-muted-foreground hover:text-foreground">Close</button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <label className="font-mono text-[10px] font-bold uppercase tracking-wider">Paid USD<input value={acquisitionCost} onChange={(event) => setAcquisitionCost(event.target.value)} inputMode="decimal" placeholder="49.97" className="mt-1 w-full border-2 border-border bg-background px-3 py-2 text-sm font-bold" /></label>
              <label className="font-mono text-[10px] font-bold uppercase tracking-wider">Acquired<input type="date" value={acquisitionDate} onChange={(event) => setAcquisitionDate(event.target.value)} className="mt-1 w-full border-2 border-border bg-background px-3 py-2 text-sm" /></label>
              <label className="font-mono text-[10px] font-bold uppercase tracking-wider">Source<input value={acquisitionSource} onChange={(event) => setAcquisitionSource(event.target.value)} placeholder="Costco" className="mt-1 w-full border-2 border-border bg-background px-3 py-2 text-sm" /></label>
              <label className="font-mono text-[10px] font-bold uppercase tracking-wider">Boosters<input value={acquisitionBoosters} onChange={(event) => setAcquisitionBoosters(event.target.value)} inputMode="numeric" placeholder="2" className="mt-1 w-full border-2 border-border bg-background px-3 py-2 text-sm" /></label>
              <label className="font-mono text-[10px] font-bold uppercase tracking-wider">Notes<input value={acquisitionNotes} onChange={(event) => setAcquisitionNotes(event.target.value)} placeholder="Avengers Tower promo" className="mt-1 w-full border-2 border-border bg-background px-3 py-2 text-sm" /></label>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4 font-mono text-xs"><span>Indexed value: <strong>${acquisitionValue.toFixed(2)}</strong></span>{acquisitionGain !== null && <span className={acquisitionGain >= 0 ? 'font-black text-emerald-600' : 'font-black text-amber-600'}>{acquisitionGain >= 0 ? '+' : '-'}${Math.abs(acquisitionGain).toFixed(2)} unrealized {acquisitionGain >= 0 ? 'gain' : 'basis gap'}</span>}<button type="button" onClick={() => saveAcquisition(acquisitionDeck)} className="border-2 border-primary bg-primary px-4 py-2 font-black uppercase text-primary-foreground hover:bg-primary/90">Save acquisition</button></div>
          </section>
        )}

        <section className="border-2 border-fuchsia-500/60 bg-fuchsia-500/5 p-5 sm:p-6" aria-labelledby="collector-price-tracker">
          <div className="flex flex-col gap-3 border-b border-fuchsia-500/30 pb-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-mono text-xs font-black uppercase tracking-[0.2em] text-fuchsia-700 dark:text-fuchsia-300">Premium printing monitor</p>
              <h2 id="collector-price-tracker" className="mt-2 text-2xl font-black tracking-tight">Collector raw vs. foil market tracker</h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">Compares each collector-edition deck against its regular counterpart. Raw uses the normal deck’s exact printing records; foil uses the collector deck’s exact UUID and collector-number records. This is indexed card equity, not a sealed-deck quote.</p>
            </div>
            <span className="shrink-0 border border-fuchsia-500/50 bg-background px-3 py-2 font-mono text-[10px] font-bold uppercase text-fuchsia-700 dark:text-fuchsia-300">{showCollectorPrecons ? `${collectorPriceComparisons.length} collector decks` : 'Collector view off'}</span>
          </div>

          {!showCollectorPrecons && <div className="mt-4 flex flex-col gap-3 border border-fuchsia-500/30 bg-background p-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-muted-foreground">Enable <strong className="text-foreground">Show Collector Editions</strong> above to load premium deck records and compare regular card equity against collector/foil card equity.</p><button type="button" onClick={() => setShowCollectorPrecons(true)} className="shrink-0 border-2 border-fuchsia-500 bg-fuchsia-500 px-4 py-2 font-mono text-xs font-black uppercase text-black hover:bg-fuchsia-400">Load tracker</button></div>}

          {showCollectorPrecons && collectorLoading && <p className="mt-4 font-mono text-xs font-bold uppercase tracking-wider text-fuchsia-700 dark:text-fuchsia-300" role="status">Loading exact collector price records…</p>}
          {showCollectorPrecons && !collectorLoading && <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left font-mono text-xs">
              <thead><tr className="border-b border-fuchsia-500/30 text-[10px] uppercase text-muted-foreground"><th className="px-3 py-2.5">Collector deck</th><th className="px-3 py-2.5">Raw baseline</th><th className="px-3 py-2.5">Foil / collector</th><th className="px-3 py-2.5">Premium</th><th className="px-3 py-2.5">Coverage</th></tr></thead>
              <tbody>
                {collectorPriceComparisons.map(({ collectorDeck, rawDeck, rawValue, foilValue, premiumPercent }) => (
                  <tr key={`collector-price-${collectorDeck.slug}`} className="border-b border-border/70 align-top hover:bg-fuchsia-500/5">
                    <td className="px-3 py-3"><strong className="block text-sm text-foreground">{collectorDeck.name.replace(/\s*collector'?s?\s*edition/i, '')}</strong><span className="mt-1 block text-[10px] uppercase text-muted-foreground">{rawDeck ? 'paired regular deck found' : 'no regular pair indexed'}</span></td>
                    <td className="px-3 py-3">{rawValue ? <><strong className="block text-foreground">${rawValue.totalUsd.toFixed(2)}</strong><span className="text-[10px] text-muted-foreground">{rawValue.coveragePercent}% · {rawValue.pricedCards}/{rawValue.pricedCards + rawValue.unpricedCards} cards</span></> : <span className="text-muted-foreground">—</span>}</td>
                    <td className="px-3 py-3"><strong className="block text-fuchsia-700 dark:text-fuchsia-300">${foilValue.totalUsd.toFixed(2)}</strong><span className="text-[10px] text-muted-foreground">{foilValue.coveragePercent}% · {foilValue.pricedCards}/{foilValue.pricedCards + foilValue.unpricedCards} exact cards</span></td>
                    <td className={`px-3 py-3 font-black ${premiumPercent === null ? 'text-muted-foreground' : premiumPercent >= 0 ? 'text-emerald-600' : 'text-amber-600'}`}>{premiumPercent === null ? '—' : `${premiumPercent >= 0 ? '+' : ''}${premiumPercent.toFixed(1)}%`}</td>
                    <td className="px-3 py-3 text-[10px] text-muted-foreground">{foilValue.updatedAt || 'Price date unavailable'}<span className="mt-1 block">Exact UUID / collector # matching</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
        </section>

        {/* Commander Market Valuation Matrix Summary */}
        <div className="mb-8 border-2 border-border bg-card p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border">
            <div>
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-primary mb-1">
                <Sparkles className="h-4 w-4" /> Commander Market Valuation Matrix
              </div>
              <h2 className="text-xl font-extrabold tracking-tight">Full Product Pricing &amp; Value Breakdown</h2>
              <p className="font-mono text-xs text-muted-foreground mt-1">
                Aggregating indexed per-card market prices across {EXTENDED_PRECON_LIBRARY.length} Commander products. This is card equity, not sealed-product value. Sealed MSRP is unavailable unless a dated source is recorded; no retail price is inferred.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
              <div className="border border-border bg-background px-3 py-2">
                <span className="text-muted-foreground block text-[10px] uppercase">Total Catalog Market Equity</span>
                <span className="font-black text-sm text-primary">
                  ${EXTENDED_PRECON_LIBRARY.reduce((sum, d) => sum + resolveDeckMarketValue(d).totalUsd, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                </span>
              </div>
              <div className="border border-border bg-background px-3 py-2">
                <span className="text-muted-foreground block text-[10px] uppercase">Average Deck Value</span>
                <span className="font-black text-sm">
                  ${(EXTENDED_PRECON_LIBRARY.reduce((sum, d) => sum + resolveDeckMarketValue(d).totalUsd, 0) / Math.max(1, EXTENDED_PRECON_LIBRARY.length)).toFixed(2)} USD
                </span>
              </div>
              <button type="button" onClick={() => setShowMarketBreakdown((visible) => !visible)} aria-expanded={showMarketBreakdown} className="inline-flex items-center gap-2 border-2 border-primary bg-primary px-3 py-2 font-mono text-[10px] font-black uppercase text-primary-foreground hover:bg-primary/90">
                {showMarketBreakdown ? 'Hide full market' : 'Show full market'} <ChevronDown className={`h-4 w-4 transition-transform ${showMarketBreakdown ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>

          {!showMarketBreakdown && <p className="mt-4 font-mono text-xs text-muted-foreground">The full product matrix is collapsed to keep the archive focused. Use <strong className="text-foreground">Show full market</strong> to compare every deck.</p>}
          {showMarketBreakdown && <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground uppercase text-[10px]">
                  <th className="py-2.5 px-3">Commander Deck</th>
                  <th className="py-2.5 px-3">Set</th>
                  <th className="py-2.5 px-3">Indexed Equity</th>
                  <th className="py-2.5 px-3">Dated sealed MSRP</th>
                  <th className="py-2.5 px-3">Value Spread</th>
                  <th className="py-2.5 px-3">Price Coverage</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {EXTENDED_PRECON_LIBRARY.map((deck) => {
                  const val = resolveDeckMarketValue(deck);
                  const spread = deck.msrp === null ? null : val.totalUsd - deck.msrp;
                  const isProfit = spread !== null && spread >= 0;
                  return (
                    <tr key={`matrix-${deck.slug}`} className="hover:bg-muted/50 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-foreground max-w-[240px] truncate">{deck.name}</td>
                      <td className="py-2.5 px-3 uppercase text-muted-foreground">{deck.set_code}</td>
                      <td className="py-2.5 px-3 font-black text-primary">${val.totalUsd.toFixed(2)}</td>
                      <td className="py-2.5 px-3">{deck.msrp === null ? <span className="text-muted-foreground">Unavailable</span> : `$${deck.msrp.toFixed(2)}`}</td>
                      <td className={`py-2.5 px-3 font-bold ${spread === null ? 'text-muted-foreground' : isProfit ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                        {spread === null ? 'Needs sealed baseline' : isProfit ? `+$${spread.toFixed(2)}` : `-$${Math.abs(spread).toFixed(2)}`}
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground">{val.coveragePercent}% ({val.pricedCards} cards)</td>
                      <td className="py-2.5 px-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/deck/${deck.set_code}/${deck.slug}`)}
                          className="h-7 text-[10px] font-mono uppercase"
                        >
                          Decklist
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>}
        </div>

        {/* Precon Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleDecks.map((deck) => {
            const isManuallyOwned = ownedPrecons.some((o) => o.deckSlug.toLowerCase() === deck.slug.toLowerCase());
            const inventoryCompletion = inventoryDeckCompletions.get(deck.slug.toLowerCase());
            const matchedCount = inventoryCompletion?.matchedCopies || 0;
            const totalCount = inventoryCompletion?.totalCopies || 100;
            const coveragePct = inventoryCompletion?.coveragePercent || 0;
            const isInventoryComplete = inventoryCompletion?.complete === true;
            const isOwned = isManuallyOwned || isInventoryComplete;

            const asset = productAssetFor(deck.name);
            const marketValue = resolveDeckMarketValue(deck);
            const primaryCommanderCard = deck.commander[0];
            const primaryCommander = primaryCommanderCard?.name || deck.name;
            const fallbackCardUrl = asset?.imageUrl;

            return (
              <div
                key={deck.slug}
                className="border-2 border-border bg-card flex flex-col justify-between group hover:border-primary transition-all duration-200 relative shadow-sm"
              >
                <div>
                  {/* Standardized full-card Commander frame */}
                  <div className="relative aspect-[63/88] w-full overflow-hidden bg-[#171a24] border-b-2 border-border">
                    <div className="relative z-10 h-full w-full flex items-center justify-center">
                      <CommanderCardFrame fullWidth foil={deck.isCollectorEdition} cardName={primaryCommander} cardId={primaryCommanderCard?.scryfall_id} fallbackSrc={fallbackCardUrl} alt={`${deck.name} primary Commander`} />
                    </div>

                    {/* Top Badges */}
                    <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="border border-border bg-background/90 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground shadow-xs">
                          {deck.set_code.toUpperCase()}
                        </span>
                        {deck.isPartner && (
                          <span className="border border-amber-500 bg-amber-500 text-black px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider shadow-xs flex items-center gap-1">
                            <Users className="h-3 w-3" /> Partner
                          </span>
                        )}
                        {isOwned && (
                          <span className="border border-emerald-500 bg-emerald-500 text-black px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider shadow-xs flex items-center gap-1">
                            <Check className="h-3 w-3" /> {isInventoryComplete ? 'Inventory Complete' : 'Manually Owned'}
                          </span>
                        )}
                      </div>
                      <span className="border-2 border-primary bg-primary text-primary-foreground px-2.5 py-0.5 font-mono text-right font-black shadow-md">
                        <span className="block text-xs">{marketValue.coveragePercent > 0 ? `~$${marketValue.totalUsd} USD` : 'PRICE INDEX PENDING'}</span>
                        {marketValue.coveragePercent > 0 && <span className="block text-[9px] font-bold tracking-wider text-primary-foreground/80">{marketValue.coveragePercent}% INDEXED</span>}
                      </span>
                    </div>
                  </div>

                  {/* Body Details */}
                  <div className="p-5 space-y-3">
                    <div className="space-y-1">
                      <span className="font-mono text-[10px] text-muted-foreground uppercase tracking-widest">{deck.set_name} · {deck.release_date || 'Recent Release'}</span>
                      <h3 className="font-extrabold text-lg leading-snug group-hover:text-primary transition-colors">{deck.name}</h3>
                    </div>

                    <p className="font-mono text-xs text-muted-foreground line-clamp-2 leading-relaxed">{deck.synopsis}</p>

                    {preconIsPreorder(deck.release_date) && (
                      <div className="border border-amber-500 bg-amber-500/10 px-2 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-700">
                        Preorder watch · releases {deck.release_date}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border font-mono text-xs">
                      <div>
                        <span className="text-muted-foreground uppercase block text-[10px]">Dated sealed MSRP</span>
                        <span className="font-bold">{deck.msrp === null ? 'Unavailable' : `$${deck.msrp.toFixed(2)}`}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-muted-foreground uppercase block text-[10px]">Primary Commander</span>
                        <span className="font-bold truncate block" title={deck.commander[0]?.name}>{deck.commander[0]?.name || 'Unknown'}</span>
                      </div>
                    </div>

                    {/* Inventory Coverage Progress Bar */}
                    <div className="mt-3 pt-3 border-t border-border space-y-1.5">
                      <div className="flex justify-between items-center font-mono text-xs">
                        <span className="text-muted-foreground uppercase tracking-wider text-[10px]">Collection Match</span>
                        <span className="font-bold text-primary">{matchedCount} / {totalCount} copies ({coveragePct}%)</span>
                      </div>
                      <div className="h-2 w-full bg-muted border border-border overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${coveragePct >= 75 ? 'bg-emerald-500' : coveragePct >= 40 ? 'bg-primary' : 'bg-amber-500'}`}
                          style={{ width: `${coveragePct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="p-4 pt-0 grid grid-cols-2 gap-2">
                  <Link
                    href={`/deck/${deck.set_code.toLowerCase()}/${deck.slug}`}
                    className="border-2 border-border bg-background py-2 text-center font-mono text-xs font-bold uppercase tracking-wider hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-1.5"
                  >
                    View Decklist ↗
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleToggleOwned(deck)}
                    aria-pressed={isManuallyOwned}
                    aria-label={isManuallyOwned ? `Remove sealed ownership flag for ${deck.name}` : `Mark ${deck.name} sealed precon as owned`}
                    title={isManuallyOwned ? 'Remove sealed precon ownership flag' : 'Quick-toggle sealed precon ownership'}
                    className={`border-2 py-2 text-center font-mono text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 ${
                      isManuallyOwned
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-border bg-card text-foreground hover:border-emerald-500 hover:text-emerald-600'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" /> {isManuallyOwned ? 'Sealed Owned · Toggle Off' : 'Quick-Mark Sealed Owned'}
                  </button>
                  <button type="button" onClick={() => beginAcquisition(deck)} className="col-span-2 border border-primary/60 bg-primary/5 py-2 text-center font-mono text-[10px] font-bold uppercase tracking-wider text-primary hover:bg-primary/10">{ownedPrecons.some((owned) => owned.deckSlug.toLowerCase() === deck.slug.toLowerCase() && owned.costBasisUsd !== undefined) ? 'Update acquisition / gain' : 'Track acquisition cost'}</button>
                  <div className="col-span-2 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    {preconMarketplaceLinks(deck.name, deck.release_date).slice(0, 1).map((marketplace) => (
                      <a
                        key={marketplace.marketplace}
                        href={marketplace.href}
                        target="_blank"
                        rel={marketplace.isAffiliate ? 'sponsored noopener noreferrer' : 'noopener noreferrer'}
                        title={marketplace.disclosure || marketplace.label}
                        className="inline-flex min-h-8 items-center justify-center gap-1 border border-primary bg-primary px-3 py-1 text-center font-mono text-[10px] font-bold uppercase tracking-tight text-primary-foreground hover:opacity-90"
                      >
                        <ShoppingBag className="h-3 w-3" /> {marketplace.label}
                      </a>
                    ))}
                    <details className="border border-border bg-background px-2 py-1">
                      <summary className="cursor-pointer font-mono text-[10px] font-bold uppercase tracking-tight text-muted-foreground">More retailers</summary>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {preconMarketplaceLinks(deck.name, deck.release_date).slice(1).map((marketplace) => (
                          <a key={marketplace.marketplace} href={marketplace.href} target="_blank" rel={marketplace.isAffiliate ? 'sponsored noopener noreferrer' : 'noopener noreferrer'} title={marketplace.disclosure || marketplace.label} className="inline-flex min-h-8 items-center border border-border px-2 py-1 font-mono text-[10px] font-bold uppercase hover:border-primary hover:text-primary">
                            {marketplace.label}
                          </a>
                        ))}
                      </div>
                    </details>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filteredDecks.length === 0 && (
          <div className="border-2 border-border bg-card p-12 text-center space-y-3 font-mono">
            <p className="text-sm text-muted-foreground">No Commander precons match your search criteria or guild filter.</p>
            <Button onClick={() => { setSearchQuery(''); setSelectedGuild('all'); setFilterOwnedOnly(false); }} className="mt-2">
              Reset Filters
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
