import React, { useState, useMemo, useEffect } from 'react';
import { useRoute, useLocation } from 'wouter';
import { ArrowLeft, Search, Filter, Sparkles, ExternalLink, ShieldCheck, ShoppingBag, Layers, Crown, EyeOff, Flame, TrendingUp } from 'lucide-react';
import { useSetDetail, isNewCard, ScryfallCard } from '@/hooks/useSetDetail';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CardImageZoom } from '@/components/CardImageZoom';
import { CardIndexLink, CardMediaFrame } from '@/components/CardIndexLink';
import { PreconSection } from '@/components/PreconSection';
import { Link } from 'wouter';
import { addOwnedCard, loadOwnedCollection } from '@/lib/manaboxParser';
import { SetDetailPageSkeleton } from '@/components/PageSkeletons';
import { moversForCard, moversForSet, suppliedSignalsForSet } from '@/lib/marketMoverLinks';
import { resolveSetPrintingPrice, summarizeSetPricing } from '@/lib/setCatalogPricing';
import { useMarketPriceIndex } from '@/lib/marketPriceIndex';
import { useCommanderArchive } from '@/lib/commanderArchive';
import { mtgjsonPreconCatalog } from '@/data/mtgjsonPreconCatalog';
import { commanderPreconUpgradeGuides } from '@/data/commanderPreconUpgradeGuides';
import { PreconUpgradePaths } from '@/components/PreconUpgradePaths';
import { slugify } from '@/hooks/useCommanderDeck';
import { buildPreconMakesItHumProfile, normalizePreconCardName } from '@/lib/preconMakesItHum';

type PreconOracleCard = Pick<ScryfallCard, 'oracle_text' | 'type_line' | 'card_faces'>;
type SetPreconSpotlight = {
  kind: 'engine' | 'functionality';
  cardName: string;
  deckName: string;
  deckHref: string;
  role: string;
  reason: string;
};

export default function SetDetail() {
  // App.tsx registers set pages at /:setCode, so keep this matcher aligned with every SetCard link.
  const [, params] = useRoute('/:setCode');
  const [, navigate] = useLocation();
  const setCode = params?.setCode || '';
  useMarketPriceIndex();
  const { decks: commanderDecklists, loading: commanderArchiveLoading } = useCommanderArchive();

  const { data, loading, error } = useSetDetail(setCode);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterRarity, setFilterRarity] = useState<string>('');
  const [showNewOnly, setShowNewOnly] = useState(false);
  const [sortMode, setSortMode] = useState<'spoilers' | 'collector' | 'name' | 'price'>('spoilers');
  const [viewMode, setViewMode] = useState<'priority' | 'main' | 'precons' | 'all'>('priority');
  const [hideOwned, setHideOwned] = useState(false);
  const [preconOracleCards, setPreconOracleCards] = useState<Record<string, PreconOracleCard>>({});

  const changeViewMode = (nextViewMode: 'priority' | 'main' | 'precons' | 'all') => {
    setViewMode(nextViewMode);
    // Rarity and new-release filters only apply to the main-set catalog. Clear
    // them when changing views so a filter cannot silently reappear later.
    if (nextViewMode === 'precons') {
      setFilterRarity('');
      setShowNewOnly(false);
    }
  };
  const resetCardFilters = () => {
    setSearchQuery('');
    setFilterRarity('');
    setShowNewOnly(false);
    setSortMode('spoilers');
    setHideOwned(false);
  };
  const hasActiveCardFilters = Boolean(searchQuery || filterRarity || showNewOnly || hideOwned || sortMode !== 'spoilers');

  const [ownedCollection, setOwnedCollection] = useState(() => loadOwnedCollection());
  const ownedNamesMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of ownedCollection) {
      const name = item.name.trim().toLowerCase();
      map.set(name, (map.get(name) || 0) + Math.max(0, item.quantity));
    }
    return map;
  }, [ownedCollection]);
  const addCardToInventory = (card: ScryfallCard) => {
    setOwnedCollection(addOwnedCard({ name: card.name, setCode: card.set, collectorNumber: card.collector_number, scryfallId: card.id, finish: 'normal', language: 'en' }));
  };

  // This memo must run during loading and error renders too; otherwise the first
  // successful Scryfall response changes the hook count and crashes the route.
  const resolvedSetCode = data?.setCode || setCode;
  const resolvedReleasedAt = data?.releasedAt || '2024-01-01';
  useEffect(() => {
    const controller = new AbortController();
    setPreconOracleCards({});
    fetch(`/data/precon-oracle/${encodeURIComponent(resolvedSetCode.toLowerCase())}.json`, { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(payload => {
        if (!payload || controller.signal.aborted) return;
        const cards = (payload as { cards?: Record<string, PreconOracleCard> }).cards ?? {};
        setPreconOracleCards(Object.fromEntries(Object.entries(cards).map(([name, card]) => [name.toLocaleLowerCase(), card])));
      })
      .catch(() => {
        if (!controller.signal.aborted) setPreconOracleCards({});
      });
    return () => controller.abort();
  }, [resolvedSetCode]);
  const matchedPreconDecks = useMemo(
    () => (commanderDecklists ?? []).filter(deck => deck.set_code.toLowerCase() === resolvedSetCode.toLowerCase()),
    [commanderDecklists, resolvedSetCode]
  );
  const preconCardsList = useMemo(() => {
    const list: ScryfallCard[] = [];
    const seen = new Set<string>();
    for (const deck of matchedPreconDecks) {
      for (const entry of [...deck.commander, ...deck.cards]) {
        if (!seen.has(entry.name.toLowerCase())) {
          seen.add(entry.name.toLowerCase());
          const oracle = preconOracleCards[entry.name.toLocaleLowerCase()];
          list.push({
            id: entry.scryfall_id || `precon-${deck.name}-${entry.name}`,
            name: entry.name,
            type_line: entry.type_line || oracle?.type_line || 'Card',
            oracle_text: oracle?.oracle_text,
            card_faces: oracle?.card_faces,
            rarity: 'rare',
            set: entry.set_code || resolvedSetCode,
            collector_number: entry.number || 'P',
            released_at: resolvedReleasedAt,
            layout: 'normal',
            colors: [],
            color_identity: [],
            prices: { usd: null },
          });
        }
      }
    }
    return list;
  }, [matchedPreconDecks, preconOracleCards, resolvedReleasedAt, resolvedSetCode]);
  const preconProfiles = useMemo(() => matchedPreconDecks.map(deck => {
    const entries = (refs: typeof deck.cards) => refs.map(ref => {
      const oracle = preconOracleCards[ref.name.toLocaleLowerCase()];
      const card: ScryfallCard = {
        id: ref.scryfall_id || `precon-${deck.name}-${ref.name}`,
        name: ref.name,
        type_line: ref.type_line || oracle?.type_line || 'Card',
        oracle_text: oracle?.oracle_text,
        card_faces: oracle?.card_faces,
        rarity: 'rare',
        set: ref.set_code || resolvedSetCode,
        collector_number: ref.number || 'P',
        released_at: resolvedReleasedAt,
        layout: 'normal',
        colors: [],
        color_identity: [],
        prices: { usd: null },
      };
      return { card, quantity: ref.count ?? 1 };
    });
    return {
      deck,
      profile: buildPreconMakesItHumProfile(entries(deck.commander), entries(deck.cards)),
    };
  }), [matchedPreconDecks, preconOracleCards, resolvedReleasedAt, resolvedSetCode]);
  const preconSpotlightsByCard = useMemo(() => {
    const byCard = new Map<string, SetPreconSpotlight[]>();
    const add = (cardName: string, spotlight: SetPreconSpotlight) => {
      const key = normalizePreconCardName(cardName);
      const current = byCard.get(key) ?? [];
      const withCardName = { ...spotlight, cardName };
      if (!current.some(item => item.deckHref === spotlight.deckHref && item.kind === spotlight.kind && item.role === spotlight.role)) current.push(withCardName);
      byCard.set(key, current);
    };
    for (const { deck, profile } of preconProfiles) {
      const deckHref = `/deck/${deck.set_code.toLowerCase()}/${slugify(deck.name)}`;
      for (const pick of profile.enginePicks) add(pick.card, { kind: 'engine', cardName: pick.card, deckName: deck.name, deckHref, role: pick.role, reason: pick.reason });
      for (const group of profile.functionalityGroups) {
        for (const pick of group.cards) add(pick.card, { kind: 'functionality', cardName: pick.card, deckName: deck.name, deckHref, role: pick.role, reason: pick.reason });
      }
    }
    return byCard;
  }, [preconProfiles]);
  const setEngineSpotlights = useMemo(() => Array.from(preconSpotlightsByCard.entries())
    .flatMap(([cardKey, spotlights]) => spotlights.filter(item => item.kind === 'engine').map(item => ({ cardKey, ...item })))
    .sort((left, right) => left.deckName.localeCompare(right.deckName) || left.role.localeCompare(right.role)), [preconSpotlightsByCard]);
  const setPricingSummary = useMemo(
    () => summarizeSetPricing(data?.cards || []),
    [data?.cards],
  );
  const releaseCatalogEntry = mtgjsonPreconCatalog.setReleases.find((set) => set.code.toLowerCase() === resolvedSetCode.toLowerCase());
  const verifiedSpoilerCards = useMemo<ScryfallCard[]>(() => (releaseCatalogEntry?.spoilerCards || []).map((spoiler) => ({
    id: spoiler.id,
    name: spoiler.name,
    type_line: 'Verified preview',
    colors: [],
    color_identity: [],
    rarity: spoiler.rarity || 'rare',
    set: spoiler.setCode || resolvedSetCode,
    collector_number: spoiler.collectorNumber || 'P',
    released_at: resolvedReleasedAt,
    layout: 'normal',
    scryfall_uri: spoiler.scryfallUrl,
    image_uris: spoiler.imageUrl ? { normal: spoiler.imageUrl, small: spoiler.imageUrl, png: spoiler.imageUrl, art_crop: spoiler.imageUrl, border_crop: spoiler.imageUrl } : undefined,
    prices: spoiler.priceUsd == null ? { usd: null } : { usd: spoiler.priceUsd.toFixed(2) },
  })), [releaseCatalogEntry, resolvedReleasedAt, resolvedSetCode]);
  const spoilerIds = useMemo(() => new Set(verifiedSpoilerCards.map((card) => card.id)), [verifiedSpoilerCards]);
  const priorityCards = useMemo(() => {
    const seen = new Set<string>();
    return [...verifiedSpoilerCards, ...(data?.cards || [])].filter((card) => {
      const key = card.id || `${card.name}-${card.collector_number}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [data?.cards, verifiedSpoilerCards]);
  const setOwnership = useMemo(() => {
    const uniqueCards = new Set(priorityCards.map((card) => card.name.toLowerCase()));
    const ownedCards = Array.from(uniqueCards).filter((name) => (ownedNamesMap.get(name) || 0) > 0).length;
    return {
      inventoryDetected: ownedCollection.some((item) => item.quantity > 0),
      ownedCards,
      totalCards: uniqueCards.size,
      percent: uniqueCards.size > 0 ? Math.round((ownedCards / uniqueCards.size) * 1000) / 10 : 0,
    };
  }, [ownedCollection, ownedNamesMap, priorityCards]);
  const indexedUpgradeGuides = useMemo(() => {
    const normalizedCode = resolvedSetCode.toLowerCase();
    const preconNames = new Set((data?.precons ?? []).map((precon) => precon.name.trim().toLowerCase()));
    return commanderPreconUpgradeGuides.filter((guide) =>
      guide.setCode.trim().toLowerCase() === normalizedCode ||
      preconNames.has(guide.deckName.trim().toLowerCase())
    );
  }, [data?.precons, resolvedSetCode]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border bg-background">
          <div className="w-full px-4 py-3 sm:px-6 lg:px-8 2xl:px-12">
            <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="gap-2 font-mono text-xs uppercase">
              <ArrowLeft className="w-4 h-4" /> Back to Sets
            </Button>
          </div>
        </header>
        <main className="w-full px-4 py-8 sm:px-6 lg:px-8 2xl:px-12">
          <SetDetailPageSkeleton />
        </main>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center font-mono">
        <main className="container max-w-md py-12 text-center">
          <div className="border-2 border-red-500/50 bg-red-950/20 p-6 space-y-4">
            <h2 className="text-lg font-bold">Set Not Found</h2>
            <p className="text-sm text-muted-foreground mt-1">Unable to load cards for set code [{setCode}]. It may be an invalid code or rate-limited by Scryfall.</p>
            <Button onClick={() => navigate('/')} className="mt-4">Return Home</Button>
          </div>
        </main>
      </div>
    );
  }

  const { setCode: code, setName, releasedAt, cards, precons } = data;
  const verifiedSpoilerIds = new Set(releaseCatalogEntry?.spoilerCards.map((card) => card.id) || []);
  const setMarketMovers = moversForSet(code);
  const hotSetMovers = setMarketMovers.filter((mover) => mover.percentChange > 0).slice(0, 6);
  const suppliedSetSignals = suppliedSignalsForSet(code);

  const activeCards = viewMode === 'precons' ? preconCardsList : viewMode === 'all' ? [...priorityCards, ...preconCardsList] : viewMode === 'main' ? cards : priorityCards;

  const filteredCards = activeCards.filter((card: ScryfallCard) => {
    if (hideOwned && (ownedNamesMap.get(card.name.toLowerCase()) || 0) > 0) return false;
    if (filterRarity && card.rarity !== filterRarity && viewMode !== 'precons') return false;
    if (showNewOnly && !isNewCard(card) && !spoilerIds.has(card.id) && viewMode !== 'precons') return false;
    if (searchQuery.trim() && !card.name.toLowerCase().includes(searchQuery.trim().toLowerCase())) return false;
    return true;
  }).sort((a: ScryfallCard, b: ScryfallCard) => {
    if (sortMode === 'spoilers') {
      const spoilerOrder = Number(spoilerIds.has(b.id)) - Number(spoilerIds.has(a.id));
      if (spoilerOrder !== 0) return spoilerOrder;
    }
    if (sortMode === 'name') return a.name.localeCompare(b.name);
    if (sortMode === 'price') {
      const priceA = resolveSetPrintingPrice(a).usd ?? 0;
      const priceB = resolveSetPrintingPrice(b).usd ?? 0;
      return priceB - priceA;
    }
    return (parseInt(a.collector_number) || 0) - (parseInt(b.collector_number) || 0);
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="w-full px-4 py-3 sm:px-6 lg:px-8 2xl:px-12 flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="gap-2 font-mono text-xs uppercase">
            <ArrowLeft className="w-4 h-4" /> Back to Sets
          </Button>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs uppercase text-muted-foreground hidden sm:inline">{code.toUpperCase()} · {releasedAt}</span>
          </div>
        </div>
      </header>

      <main className="w-full px-4 py-8 sm:px-6 lg:px-8 2xl:px-12 space-y-10">
        {/* Set Header */}
        <div className="border-2 border-border bg-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-primary">
              <span>Set Code: {code.toUpperCase()}</span>
              <span>•</span>
              <span>Released: {releasedAt || 'Recent'}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">{setName}</h1>
            <p className="text-sm text-muted-foreground mt-2 max-w-2xl">
              Browsing full card catalog ({cards.length} indexed) and associated Commander precons{commanderArchiveLoading ? ' (archive loading…)' : '.'}
            </p>
          </div>
          <div className="font-mono text-xs border-2 border-border bg-background p-4 shrink-0 space-y-1">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Main Set Cards:</span>
              <span className="font-bold">{cards.length}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Commander Decks:</span>
              <span className="font-bold text-primary">{precons.length}</span>
            </div>
            <div className="mt-2 border-t border-border pt-2">
              <p className="text-muted-foreground">Main-set set + name index:</p>
              <p className="font-bold">{setPricingSummary.setNameIndexCount} · Scryfall printing fallback: {setPricingSummary.scryfallFallbackCount}</p>
              <p className="mt-1 text-muted-foreground">Main-set prices unavailable: {setPricingSummary.unavailableCount}</p>
              <div className="mt-3 border-t border-border pt-2" aria-label="Set inventory coverage">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-muted-foreground">Inventory coverage:</span>
                  <span className={`text-lg font-black ${setOwnership.inventoryDetected ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>{setOwnership.percent}%</span>
                </div>
                <p className="mt-1 text-[9px] leading-relaxed text-muted-foreground">{setOwnership.ownedCards} of {setOwnership.totalCards} unique main-set cards matched by name{setOwnership.inventoryDetected ? '.' : ' · no local inventory detected.'}</p>
              </div>
              <p className="mt-2 max-w-64 text-[9px] leading-relaxed text-muted-foreground">Index matches set + card name, not collector number; fallback uses Scryfall USD for the same returned printing. Estimates, not live sale quotes.</p>
            </div>
          </div>
        </div>

        {/* View Mode Toggle Bar */}
        <div className="border-2 border-border bg-card p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground px-2">
            <Filter className="h-4 w-4 text-primary" /> View Mode:
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <button
              type="button"
              onClick={() => changeViewMode('priority')}
              className={`border-2 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
                viewMode === 'priority' ? 'border-amber-500 bg-amber-500 text-black' : 'border-border bg-background text-foreground hover:border-amber-500'
              }`}
            >
              Spoilers first ({verifiedSpoilerCards.length})
            </button>
            <button
              type="button"
              onClick={() => changeViewMode('main')}
              className={`border-2 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
                viewMode === 'main' ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground hover:border-primary'
              }`}
            >
              Main Set ({cards.length})
            </button>
            <button
              type="button"
              onClick={() => changeViewMode('precons')}
              className={`border-2 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
                viewMode === 'precons' ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground hover:border-primary'
              }`}
            >
              Commander Precons ({preconCardsList.length})
            </button>
            <button
              type="button"
              onClick={() => changeViewMode('all')}
              className={`border-2 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
                viewMode === 'all' ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground hover:border-primary'
              }`}
            >
              All Combined ({priorityCards.length + preconCardsList.length})
            </button>

            <button
              type="button"
              onClick={() => setHideOwned(!hideOwned)}
              className={`border-2 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors inline-flex items-center gap-1.5 ${
                hideOwned ? 'border-emerald-500 bg-emerald-500 text-black' : 'border-border bg-background text-foreground hover:border-emerald-500'
              }`}
            >
              <EyeOff className="h-4 w-4" /> {hideOwned ? 'Showing Missing Only' : 'Hide Owned Cards'}
            </button>
          </div>
        </div>

        {/* Commander Precon Products Section (shown when viewing main or all) */}
        {precons.length > 0 && viewMode !== 'precons' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b-2 border-border pb-3">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" /> Associated Commander Precons ({precons.length})
              </h2>
              <span className="font-mono text-xs text-muted-foreground">Box art &amp; decklist preview</span>
            </div>
            <PreconSection precons={precons} setCode={code} />
          </div>
        )}

        {indexedUpgradeGuides.length > 0 && (
          <section className="border-2 border-primary/40 bg-primary/5 p-4 sm:p-6" aria-labelledby="set-upgrade-radar-heading">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-primary/20 pb-4">
              <div>
                <p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">Indexed Commander connections</p>
                <h2 id="set-upgrade-radar-heading" className="mt-1 text-xl font-black tracking-tight">Precon upgrade radar · {indexedUpgradeGuides.length} path{indexedUpgradeGuides.length === 1 ? '' : 's'}</h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">Source-backed upgrade highlights tied to this historical set or its indexed Commander products. Expand a deck to see owned-first additions, supported cuts, and bridge connections.</p>
              </div>
              <Link href="/precon-studio" className="font-mono text-[10px] font-black uppercase tracking-wider text-primary hover:underline">Open Precon Studio →</Link>
            </div>
            <div className="mt-4 space-y-3">
              {indexedUpgradeGuides.map((guide) => (
                <details key={guide.id} className="group border border-border bg-background">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-4 hover:bg-primary/5">
                    <span className="min-w-0">
                      <span className="block font-bold">{guide.deckName}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">{guide.commanderNames.join(' · ')} · {guide.picks.length} highlights · {guide.swaps.length} supported swaps</span>
                    </span>
                    <span className="flex items-center gap-3 font-mono text-[10px] font-black uppercase text-primary">
                      <Link href={`/deck/${resolvedSetCode.toLowerCase()}/${slugify(guide.deckName)}`} onClick={(event) => event.stopPropagation()} className="hover:underline">Open deck</Link>
                      <span className="transition group-open:rotate-180">⌄</span>
                    </span>
                  </summary>
                  <div className="border-t border-border p-3 sm:p-4">
                    <PreconUpgradePaths setCode={guide.setCode} deckName={guide.deckName} commanderNames={guide.commanderNames} ownedCards={ownedCollection} />
                  </div>
                </details>
              ))}
            </div>
          </section>
        )}

        {setEngineSpotlights.length > 0 && (
          <section className="border-2 border-primary/40 bg-primary/5 p-4 sm:p-6" aria-labelledby="set-makes-it-hum-heading">
            <div className="border-b border-primary/20 pb-3">
              <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Public Commander deck connections</p>
              <h2 id="set-makes-it-hum-heading" className="mt-1 text-xl font-black">Makes It Hum · {setEngineSpotlights.length} precon card link{setEngineSpotlights.length === 1 ? '' : 's'}</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">These engine links use the public Commander archive and its public Oracle-text snapshots. Matching cards are marked in the catalog below; shared text is a strategy clue, not a guaranteed combo or power ranking.</p>
            </div>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {setEngineSpotlights.slice(0, 10).map((spotlight, index) => (
                <li key={`${spotlight.deckHref}|${spotlight.cardName}|${spotlight.role}|${index}`} className="border border-primary/20 bg-background/80 p-3 text-xs leading-5">
                  <Link href={`/card/${encodeURIComponent(spotlight.cardName)}`} className="font-bold text-primary hover:underline">{spotlight.cardName}</Link>
                  <span className="text-muted-foreground"> · </span>
                  <Link href={spotlight.deckHref} className="font-semibold hover:text-primary hover:underline">{spotlight.deckName}</Link>
                  <span className="ml-2 border border-primary/30 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-primary">{spotlight.role}</span>
                  <p className="mt-1 text-muted-foreground">{spotlight.reason}</p>
                </li>
              ))}
            </ul>
            {setEngineSpotlights.length > 10 && <p className="mt-3 text-xs text-muted-foreground">Showing 10 of {setEngineSpotlights.length} public deck card links; use the card badges below to explore each pairing.</p>}
          </section>
        )}

        {/* Card Catalog Section */}
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-border pb-4">
            <h2 className="text-2xl font-bold capitalize">
              {viewMode === 'priority' ? 'Priority Catalog · verified spoilers first' : viewMode === 'main' ? 'Main Set Card Catalog' : viewMode === 'precons' ? 'Commander Precon Card Catalog' : 'Combined Set & Precon Catalog'} ({filteredCards.length} showing)
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  aria-label="Filter cards by name"
                  type="text"
                  placeholder="Filter cards by name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 font-mono text-xs bg-background border-2 border-border"
                />
              </div>

              {viewMode !== 'precons' && (
                <select
                  aria-label="Filter cards by rarity"
                  value={filterRarity}
                  onChange={(e) => setFilterRarity(e.target.value)}
                  className="bg-background border-2 border-border px-3 py-2 font-mono text-xs uppercase focus:border-primary focus:outline-none"
                >
                  <option value="">All Rarities</option>
                  <option value="mythic">Mythic</option>
                  <option value="rare">Rare</option>
                  <option value="uncommon">Uncommon</option>
                  <option value="common">Common</option>
                </select>
              )}

              {viewMode !== 'precons' && (
                <button
                  type="button"
                  onClick={() => setShowNewOnly(!showNewOnly)}
                  className={`border-2 px-3 py-2 font-mono text-xs uppercase font-bold transition-colors ${
                    showNewOnly ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground'
                  }`}
                >
                  {showNewOnly ? 'Showing New Only' : 'All Cards'}
                </button>
              )}

                <select
                  aria-label="Sort cards"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as any)}
                className="bg-background border-2 border-border px-3 py-2 font-mono text-xs uppercase focus:border-primary focus:outline-none"
              >
                <option value="spoilers">Spoilers first</option>
                <option value="collector">Collector #</option>
                <option value="name">Name (A-Z)</option>
                <option value="price">Price (High-Low)</option>
              </select>
              {hasActiveCardFilters && (
                <button
                  type="button"
                  onClick={resetCardFilters}
                  className="border-2 border-primary bg-primary px-3 py-2 font-mono text-xs font-bold uppercase text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          {filteredCards.length === 0 ? (
            <div className="border-2 border-border bg-card p-12 text-center space-y-3">
              <p className="font-mono text-sm text-muted-foreground">No cards match your current filters and collection settings.</p>
              {hideOwned && (
                <p className="text-xs text-emerald-400 font-mono">You own all cards matching this filter view!</p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {filteredCards.map((card: ScryfallCard) => {
                const normalImg = card.image_uris?.normal || card.card_faces?.[0]?.image_uris?.normal || `https://api.scryfall.com/cards/named?fuzzy=${encodeURIComponent(card.name)}&format=image&version=normal`;
                const ownedQty = ownedNamesMap.get(card.name.toLowerCase()) || 0;
                const cardMovers = moversForCard(card.name, card.set);
                const hotMover = cardMovers.find((mover) => mover.percentChange > 0);
                const isVerifiedSpoiler = verifiedSpoilerIds.has(card.id);
                const printingPrice = resolveSetPrintingPrice(card);
                const cardSpotlights = preconSpotlightsByCard.get(normalizePreconCardName(card.name)) ?? [];
                const engineSpotlight = cardSpotlights.find(spotlight => spotlight.kind === 'engine');
                const functionalitySpotlights = cardSpotlights.filter(spotlight => spotlight.kind === 'functionality');
                return (
                  <div
                    key={card.id || card.name}
                    className={`border-2 bg-card p-3 flex flex-col justify-between group transition-colors cursor-pointer relative ${hotMover ? 'border-amber-500/80 shadow-[0_0_18px_rgba(245,158,11,0.12)] hover:border-amber-500' : 'border-border hover:border-primary'}`}
                  >
                    <div className="mb-2 flex min-h-5 items-start justify-between gap-2">
                      <div className="flex flex-wrap gap-1">
                        {isVerifiedSpoiler && <span className="border border-amber-500 bg-amber-500 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-black">Spoiler</span>}
                        {hotMover && <span className="inline-flex items-center gap-1 border border-amber-500 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-amber-500"><Flame className="h-3 w-3" /> Dated watch · +{hotMover.percentChange.toFixed(1)}% · {hotMover.lastUpdated.slice(0, 10)}</span>}
                        {engineSpotlight && <Link href={engineSpotlight.deckHref} title={engineSpotlight.reason} className="border border-primary bg-primary px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-primary-foreground">Makes It Hum</Link>}
                        {functionalitySpotlights.length > 0 && <span title={functionalitySpotlights.map(item => item.reason).join(' ')} className="border border-primary/50 bg-primary/10 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-primary">Functionality · {Array.from(new Set(functionalitySpotlights.map(item => item.role))).join(', ')}</span>}
                      </div>
                      {ownedQty > 0 && (
                        <span className="bg-emerald-500 px-1.5 py-0.5 font-mono text-[9px] font-bold text-black">
                          OWNED ({ownedQty})
                        </span>
                      )}
                    </div>
                    <CardMediaFrame className="border border-border relative">
                      <CardImageZoom src={normalImg} alt={card.name} className="h-full w-full object-cover pointer-events-none" />
                    </CardMediaFrame>
                    <Link href={`/card/${encodeURIComponent(card.name)}`} className="mt-3 block">
                      <p className="font-bold text-xs truncate group-hover:text-primary" title={card.name}>{card.name}</p>
                      <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground mt-1">
                        <span>#{card.collector_number || 'P'} · {card.rarity || 'rare'}</span>
                        {printingPrice.usd !== null ? <span className="font-bold text-primary">${printingPrice.usd.toFixed(2)} USD</span> : <span className="text-muted-foreground">No price</span>}
                      </div>
                      <p title={printingPrice.source || 'No price source available'} className={`mt-1 border-l-2 pl-1.5 font-mono text-[8px] uppercase ${printingPrice.usd === null ? 'border-border text-muted-foreground' : 'border-primary/60 text-muted-foreground'}`}>
                        {printingPrice.sourceLabel}{printingPrice.updatedAt ? ` · ${printingPrice.updatedAt.slice(0, 10)}` : ''}
                      </p>
                    </Link>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <CardIndexLink name={card.name} compact className="flex-1 justify-center" />
                      <button type="button" onClick={() => addCardToInventory(card)} className={`min-h-9 flex-1 border px-2 py-1 font-mono text-[10px] font-bold uppercase transition-colors ${ownedQty > 0 ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20' : 'border-primary bg-primary text-primary-foreground hover:bg-primary/90'}`}>
                      {ownedQty > 0 ? `In inventory · ${ownedQty}` : 'Add to inventory'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {hotSetMovers.length > 0 && (
          <section className="border-2 border-amber-500/70 bg-amber-500/5 p-4 sm:p-5" aria-labelledby="set-hot-watch-heading">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/30 pb-3">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-amber-500" />
                <h2 id="set-hot-watch-heading" className="font-mono text-xs font-black uppercase tracking-[0.18em] text-amber-500">Hot market watch · {hotSetMovers.length} signal{hotSetMovers.length === 1 ? '' : 's'}</h2>
              </div>
              <span className="font-mono text-[10px] uppercase text-muted-foreground">Snapshot-linked research, not a guarantee</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {hotSetMovers.map((mover) => (
                <Link key={`${mover.setCode}-${mover.name}`} href={mover.articleHref} className="border-2 border-amber-500/60 bg-background p-3 transition-colors hover:border-amber-500">
                  <div className="flex items-start justify-between gap-2"><span className="font-bold text-sm leading-snug">{mover.name}</span><span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-black text-emerald-500"><TrendingUp className="h-3 w-3" /> +{mover.percentChange.toFixed(1)}% · {mover.lastUpdated.slice(0, 10)}</span></div>
                  <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{mover.reason}</p>
                  <span className="mt-3 inline-flex font-mono text-[10px] font-bold uppercase text-primary">Read mover post →</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {suppliedSetSignals.length > 0 && (
          <section className="border-2 border-primary/40 bg-primary/5 p-4 sm:p-5" aria-labelledby="supplied-market-watch-heading">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/20 pb-3">
              <h2 id="supplied-market-watch-heading" className="font-mono text-xs font-black uppercase tracking-[0.18em] text-primary">Supplied market-watch notes</h2>
              <span className="font-mono text-[10px] uppercase text-muted-foreground">User-provided matrix · {suppliedSetSignals[0].asOf}</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {suppliedSetSignals.map((signal) => (
                <div key={`${signal.setCode}-${signal.cardName}`} className="border border-border bg-background p-3">
                  <div className="flex items-start justify-between gap-2"><span className="font-bold text-sm">{signal.cardName}</span><span className="font-mono text-[10px] uppercase text-primary">{signal.trendType.replace('-', ' ')}</span></div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{signal.summary}</p>
                  <div className="mt-3 flex flex-wrap gap-3 border-t border-border pt-3 font-mono text-[10px] uppercase"><Link href={signal.articleHref} className="font-bold text-primary hover:underline">Read article →</Link><a href={signal.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary">{signal.sourceLabel} <ExternalLink className="h-3 w-3" /></a></div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
