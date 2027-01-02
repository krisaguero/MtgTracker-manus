import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { SetCard } from "@/components/SetCard";
import { PageHeroBanner } from "@/components/PageHeroBanner";
import { HomePreconCard } from "@/components/HomePreconCard";
import { CatalogSkeleton } from "@/components/CatalogSkeleton";
import {
  MarketDataCue,
  marketDataStatusFromIndex,
  type MarketDataStatus,
} from "@/components/MarketDataCue";
import { useScryfallSets } from "@/hooks/useScryfallSets";
import { localArchiveDisplayStatus } from "@/data/localCommanderArchive";
import {
  buildHomePreconIndex,
  homePreconProductKey,
} from "@/lib/homePreconIndex";
import {
  buildHomePreconSummary,
  formatHomePreconCatalogSummary,
  formatHomePreconSummary,
} from "@/lib/homePreconSummary";
import { getCatalogPage } from "@/lib/homeCatalogPagination";
import { SignedInHomeAlerts } from "@/components/SignedInHomeAlerts";
import { filterPublicSpoilerHighlights } from "@/lib/ownedPreconAlerts";
import {
  DEFAULT_HOME_CATALOG_STATE,
  HOME_CATALOG_STATE_KEY,
  parseHomeCatalogState,
  serializeHomeCatalogState,
  type HomeCatalogState,
  type HomeCatalogView,
  type HomeSetTypeFilter,
  type HomeSortMode,
} from "@/lib/homeCatalogState";
import type { DeckMarketValue } from "@/lib/marketPriceIndex";
import journalArticles from "@/data/journalArticles.json";

type SetTypeFilter = HomeSetTypeFilter;
type SortMode = HomeSortMode;
type CatalogView = HomeCatalogView;

function CatalogPagination({
  label,
  page,
  pageCount,
  start,
  end,
  total,
  onPageChange,
  scrollTargetId,
}: {
  label: string;
  page: number;
  pageCount: number;
  start: number;
  end: number;
  total: number;
  onPageChange: (page: number) => void;
  scrollTargetId: string;
}) {
  if (pageCount <= 1) return null;

  const changePage = (nextPage: number) => {
    onPageChange(nextPage);
    const target = document.getElementById(scrollTargetId);
    if (target) {
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.scrollY - 16,
        behavior: "smooth",
      });
    }
  };

  return (
    <nav
      aria-label={`${label} pagination`}
      className="mt-6 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p
        aria-live="polite"
        className="font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground"
      >
        Showing {start}–{end} of {total}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => changePage(page - 1)}
          disabled={page <= 1}
          className="min-h-11 border border-border bg-card px-3 py-2 font-mono text-xs font-black uppercase disabled:cursor-not-allowed disabled:opacity-40 hover:enabled:border-primary"
        >
          Previous
        </button>
        <span
          aria-current="page"
          className="min-w-24 text-center font-mono text-xs font-bold uppercase text-muted-foreground"
        >
          Page {page} of {pageCount}
        </span>
        <button
          type="button"
          onClick={() => changePage(page + 1)}
          disabled={page >= pageCount}
          className="min-h-11 border border-border bg-card px-3 py-2 font-mono text-xs font-black uppercase disabled:cursor-not-allowed disabled:opacity-40 hover:enabled:border-primary"
        >
          Next
        </button>
      </div>
    </nav>
  );
}

const SET_TYPE_LABELS: Record<SetTypeFilter, string> = {
  all: "All set types",
  expansion: "Expansions",
  core: "Core sets",
  masters: "Masters",
};

function readStoredStringList(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = window.localStorage.getItem(key);
    const parsed: unknown = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function readStoredHomeCatalogState(): HomeCatalogState {
  if (typeof window === "undefined") return { ...DEFAULT_HOME_CATALOG_STATE };
  try {
    return parseHomeCatalogState(
      window.sessionStorage.getItem(HOME_CATALOG_STATE_KEY)
    );
  } catch {
    return { ...DEFAULT_HOME_CATALOG_STATE };
  }
}

function persistHomeCatalogState(state: HomeCatalogState) {
  try {
    window.sessionStorage.setItem(
      HOME_CATALOG_STATE_KEY,
      serializeHomeCatalogState(state)
    );
  } catch {
    // Session storage may be unavailable in private browsing.
  }
}

export default function Home() {
  const {
    sets,
    precons,
    localDecklists,
    localDecklistsLoading,
    localDecklistError,
    loadLocalDecklists,
    loading,
    error,
  } = useScryfallSets();
  const [initialCatalogState] = useState(readStoredHomeCatalogState);
  const [catalogView, setCatalogView] = useState<CatalogView>(
    initialCatalogState.catalogView
  );
  const [query, setQuery] = useState(initialCatalogState.query);
  const [setType, setSetType] = useState<SetTypeFilter>(
    initialCatalogState.setType
  );
  const [sortMode, setSortMode] = useState<SortMode>(
    initialCatalogState.sortMode
  );
  const [showFavorites, setShowFavorites] = useState(
    initialCatalogState.showFavorites
  );
  const [setsPage, setSetsPage] = useState(initialCatalogState.setsPage);
  const [preconsPage, setPreconsPage] = useState(
    initialCatalogState.preconsPage
  );
  const [expandedSetCode, setExpandedSetCode] = useState<string | null>(
    initialCatalogState.expandedSetCode
  );
  const [includeCollectors, setIncludeCollectors] = useState(false); const [favoriteCodes, setFavoriteCodes] = useState<string[]>(() =>
    readStoredStringList("mtg-favorite-sets")
  );
  const [preconEquityByProduct, setPreconEquityByProduct] = useState<
    Map<string, DeckMarketValue>
  >(new Map());
  const [preconEquitySummary, setPreconEquitySummary] = useState<string | null>(
    null
  );
  const [preconEquitySummaryStatus, setPreconEquitySummaryStatus] = useState<
    "idle" | "loading" | "error"
  >("idle");
  const [marketPriceSnapshot, setMarketPriceSnapshot] = useState({
    source: "",
    asOf: "",
    refreshedAt: "",
  });
  const catalogStateRef = useRef<HomeCatalogState>(initialCatalogState);
  const [isHeroCollapsed, setIsHeroCollapsed] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      const saved = window.localStorage.getItem("mtg-hero-collapsed-v2");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });
  const needsLocalArchive = catalogView === "precons" || sortMode === "value";
  const archiveStatus = localArchiveDisplayStatus(
    localDecklists,
    localDecklistsLoading,
    localDecklistError
  );
  const marketDataStatus: MarketDataStatus = marketDataStatusFromIndex(
    preconEquitySummaryStatus,
    Boolean(preconEquitySummary)
  );

  catalogStateRef.current = {
    catalogView,
    query,
    setType,
    sortMode,
    showFavorites,
    setsPage,
    preconsPage,
    expandedSetCode,
    scrollY: catalogStateRef.current.scrollY,
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(
        "mtg-hero-collapsed-v2",
        String(isHeroCollapsed)
      );
    } catch {
      // Local storage may be unavailable in private browsing.
    }
  }, [isHeroCollapsed]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        "mtg-favorite-sets",
        JSON.stringify(favoriteCodes)
      );
    } catch {
      // Local storage may be unavailable in private browsing.
    }
  }, [favoriteCodes]);

  useEffect(() => {
    if (needsLocalArchive) void loadLocalDecklists();
  }, [needsLocalArchive, loadLocalDecklists]);

  useEffect(() => {
    if (expandedSetCode && localDecklists === null) void loadLocalDecklists();
  }, [expandedSetCode, localDecklists, loadLocalDecklists]);

  useEffect(() => {
    persistHomeCatalogState(catalogStateRef.current);
  }, [
    catalogView,
    query,
    setType,
    sortMode,
    showFavorites,
    setsPage,
    preconsPage,
    expandedSetCode,
  ]);

  useEffect(() => {
    const restoreFrame = window.requestAnimationFrame(() => {
      if (initialCatalogState.scrollY > 0)
        window.scrollTo({
          top: initialCatalogState.scrollY,
          left: 0,
          behavior: "auto",
        });
    });
    let scrollFrame = 0;
    const persistScroll = () => {
      catalogStateRef.current = {
        ...catalogStateRef.current,
        scrollY: window.scrollY,
      };
      persistHomeCatalogState(catalogStateRef.current);
    };
    const handleScroll = () => {
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
      scrollFrame = window.requestAnimationFrame(() => {
        scrollFrame = 0;
        persistScroll();
      });
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(restoreFrame);
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
      persistScroll();
      window.removeEventListener("scroll", handleScroll);
    };
  }, [initialCatalogState.scrollY]);

  useEffect(() => {
    if (!needsLocalArchive || localDecklists === null) return;

    let cancelled = false;
    setPreconEquitySummaryStatus("loading");
    void import("@/lib/marketPriceIndex")
      .then(async marketPriceIndex => {
        await marketPriceIndex.loadMarketPriceIndex();
        if (cancelled) return;
        const equityByProduct = new Map<string, DeckMarketValue>();
        for (const deck of localDecklists) {
          equityByProduct.set(
            homePreconProductKey(deck.set_code, deck.name),
            marketPriceIndex.resolveDeckMarketValue(deck)
          );
        }
        const summary = buildHomePreconSummary(
          localDecklists,
          marketPriceIndex.resolveDeckMarketValue
        );
        const summaryText = formatHomePreconSummary(
          summary,
          marketPriceIndex.commanderPriceSnapshotAsOf,
          marketPriceIndex.commanderPriceSnapshotSource
        );
        setPreconEquityByProduct(equityByProduct);
        setPreconEquitySummary(summaryText);
        setMarketPriceSnapshot({
          source: marketPriceIndex.commanderPriceSnapshotSource,
          asOf: marketPriceIndex.commanderPriceSnapshotAsOf,
          refreshedAt: marketPriceIndex.commanderPriceSnapshotRefreshedAt,
        });
        setPreconEquitySummaryStatus("idle");
      })
      .catch(() => {
        if (!cancelled) setPreconEquitySummaryStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [needsLocalArchive, catalogView, sortMode, localDecklists]);

  const toggleFavorite = (setCode: string) => {
    const normalizedCode = setCode.toLowerCase();
    setSetsPage(1);
    setFavoriteCodes(current =>
      current.includes(normalizedCode)
        ? current.filter(code => code !== normalizedCode)
        : [...current, normalizedCode]
    );
  };

  const decoratedSets = useMemo(
    () =>
      sets.map(set => {
        const setPrecons = precons.get(set.code) || [];
        const values = setPrecons
          .map(precon =>
            preconEquityByProduct.get(
              homePreconProductKey(precon.set_code, precon.name)
            )
          )
          .filter((value): value is DeckMarketValue => Boolean(value));
        return {
          set,
          precons: setPrecons,
          knownValue: values.reduce((sum, value) => sum + value.totalUsd, 0),
          pricedCardCopies: values.reduce(
            (sum, value) => sum + value.pricedCards,
            0
          ),
          totalCardCopies: values.reduce(
            (sum, value) => sum + value.pricedCards + value.unpricedCards,
            0
          ),
        };
      }),
    [sets, precons, preconEquityByProduct]
  );

  const indexedPrecons = useMemo(
    () => { const all = buildHomePreconIndex(localDecklists ?? [], precons, sets); return includeCollectors ? all : all.filter(d => !/collector'?s\s+edition/i.test(d.name)); },
    [localDecklists, precons, sets, includeCollectors]
  );
  const favoriteSet = useMemo(
    () => new Set(favoriteCodes.map(code => code.toLowerCase())),
    [favoriteCodes]
  );
  const normalizedQuery = query.trim().toLowerCase();

  const filteredSets = useMemo(
    () =>
      decoratedSets
        .filter(({ set, precons: setPrecons }) => {
          const matchesType = setType === "all" || set.set_type === setType;
          const matchesQuery =
            !normalizedQuery ||
            set.name.toLowerCase().includes(normalizedQuery) ||
            set.code.toLowerCase().includes(normalizedQuery) ||
            setPrecons.some(precon =>
              precon.name.toLowerCase().includes(normalizedQuery)
            );
          const matchesFavorites =
            !showFavorites || favoriteSet.has(set.code.toLowerCase());
          return matchesType && matchesQuery && matchesFavorites;
        })
        .sort((a, b) => {
          if (sortMode === "oldest")
            return (
              new Date(a.set.released_at).getTime() -
              new Date(b.set.released_at).getTime()
            );
          if (sortMode === "value")
            return (
              b.knownValue - a.knownValue ||
              new Date(b.set.released_at).getTime() -
                new Date(a.set.released_at).getTime()
            );
          if (sortMode === "cards") return b.set.card_count - a.set.card_count;
          return (
            new Date(b.set.released_at).getTime() -
            new Date(a.set.released_at).getTime()
          );
        }),
    [
      decoratedSets,
      favoriteSet,
      normalizedQuery,
      setType,
      showFavorites,
      sortMode,
    ]
  );

  const filteredPrecons = useMemo(
    () =>
      indexedPrecons.filter(deck => {
        if (!normalizedQuery) return true;
        return (
          deck.name.toLowerCase().includes(normalizedQuery) ||
          deck.set_code.toLowerCase().includes(normalizedQuery) ||
          (deck.set_name || "").toLowerCase().includes(normalizedQuery) ||
          (deck.parent_set_name || "")
            .toLowerCase()
            .includes(normalizedQuery) ||
          deck.commanderName.toLowerCase().includes(normalizedQuery)
        );
      }),
    [indexedPrecons, normalizedQuery]
  );

  const currentSetsPage = useMemo(
    () => getCatalogPage(filteredSets, setsPage),
    [filteredSets, setsPage]
  );
  const currentPreconsPage = useMemo(
    () => getCatalogPage(filteredPrecons, preconsPage),
    [filteredPrecons, preconsPage]
  );
  const [spoilerRadar, setSpoilerRadar] = useState<{ updatedAt?: string; quietDay?: boolean; highlights?: Array<{ name: string; set: string; set_name: string; mana_cost?: string; type_line?: string; colors?: string[]; usd?: string | null }> } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/data/spoiler-radar.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && !data.quietDay && Array.isArray(data.highlights) && data.highlights.length > 0) {
          setSpoilerRadar(data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  const publicSpoilerHighlights = useMemo(
    () => filterPublicSpoilerHighlights(spoilerRadar?.highlights),
    [spoilerRadar]
  );
  return (
    <div className="home-page min-h-screen bg-background text-foreground">

      <PageHeroBanner
        image="/images/decktune/hero-deck-crate-obsidian-16x9.jpg"
        imageZine="/images/decktune/hero-deck-crate-zine-16x9.jpg"
        eyebrow="DeckTune · MTG tracker"
        title="Browse Magic releases"
        subtitle="Honest decklists, 60-card battle boxes, and field notes from real games."
      >
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/blog/deal-7-to-game-night-test-any-deck-online-30-seconds"
            className="inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-4 py-2 font-mono text-xs font-black uppercase tracking-wider text-primary-foreground hover:opacity-90"
          >
            Deal 7
          </Link>
        </div>
      </PageHeroBanner>

      <main className="container py-4 sm:py-6">
        <section aria-label="Start here" className="mb-5 border-2 border-border bg-card p-3 shadow-sm sm:p-4">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2">
            <div>
              <p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">
                Welcome to the table
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                No hype, no ad clutter — just honest decklists, 60-card battle boxes, and field notes from real games.
              </p>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <Link
              href="/deck-gallery"
              className="group flex flex-col justify-between border border-border bg-background p-3 transition-colors hover:border-primary"
            >
              <div>
                <div className="font-mono text-[10px] font-black uppercase tracking-wider text-primary">
                  Deck Archive
                </div>
                <h2 className="mt-1 text-sm font-black tracking-tight text-foreground group-hover:text-primary">
                  Browse Chronological Precons &amp; Sets
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Walk through Commander precons and Magic sets in release order — see what aged well and what belongs on your shelf.
                </p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-primary">
                Open Deck Archive <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
            <Link
              href="/battle-box"
              className="group flex flex-col justify-between border border-border bg-background p-3 transition-colors hover:border-primary"
            >
              <div>
                <div className="font-mono text-[10px] font-black uppercase tracking-wider text-primary">
                  Kitchen Table Ready
                </div>
                <h2 className="mt-1 text-sm font-black tracking-tight text-foreground group-hover:text-primary">
                  Pull 60-Card Battle Boxes
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Grab balanced, sleeve-ready 60-card pods built to play straight out of the box with zero prep.
                </p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-primary">
                Open Battle Box <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
            <Link
              href="/blog"
              className="group flex flex-col justify-between border border-border bg-background p-3 transition-colors hover:border-primary"
            >
              <div>
                <div className="font-mono text-[10px] font-black uppercase tracking-wider text-primary">
                  Field Notes
                </div>
                <h2 className="mt-1 text-sm font-black tracking-tight text-foreground group-hover:text-primary">
                  Blog
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Candid essays on deckbuilding, reprints, and why certain cards actually feel great to cast.
                </p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-primary">
                Read Blog <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          </div>
        </section>
        <SignedInHomeAlerts spoilerRadar={spoilerRadar} />
        {spoilerRadar && !spoilerRadar.quietDay && publicSpoilerHighlights.length > 0 && (
          <section
            aria-label="Public spoiler radar"
            className="mb-4 border-2 border-border bg-card p-3 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">
                  Public Spoiler Radar
                </span>
                {spoilerRadar.updatedAt && (
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {spoilerRadar.updatedAt}
                  </span>
                )}
              </div>
              <span className="font-mono text-[10px] uppercase text-muted-foreground">
                Commander Spoiler Radar
              </span>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {publicSpoilerHighlights.slice(0, 4).map((card) => (
                <div
                  key={`${card.set}-${card.name}`}
                  className="flex items-baseline justify-between gap-2 border border-border/70 bg-background px-2.5 py-1.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-bold">{card.name}</div>
                    <div className="truncate font-mono text-[10px] text-muted-foreground">
                      {card.set?.toUpperCase()} · {card.type_line}
                    </div>
                  </div>
                  {card.usd && (
                    <span className="shrink-0 font-mono text-[11px] font-bold text-primary">
                      ${card.usd}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
        <div className="mb-3 flex flex-wrap items-baseline gap-2.5 border-b-2 border-border pb-2.5">
          <div>
            <p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">
              MTG tracker index
            </p>
            <h2 className="mt-1 text-xl font-black uppercase tracking-tight sm:text-2xl">
              Browse Magic releases
            </h2>
          </div>
          </div><div className="mb-4 flex flex-col gap-2 border-2 border-border bg-card p-2.5 shadow-sm lg:flex-row lg:items-center lg:justify-between"><div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:flex-nowrap"><div role="tablist"
            aria-label="Homepage catalog"
            className="inline-flex border-2 border-border bg-card p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={catalogView === "sets"}
              aria-controls="sets-catalog"
              onClick={() => {
                setCatalogView("sets");
                setSetsPage(1);
              }}
              className={`min-h-11 px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider transition-colors ${catalogView === "sets" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              Sets
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={catalogView === "precons"}
              aria-controls="precon-catalog"
              onClick={() => {
                setCatalogView("precons");
                setPreconsPage(1);
              }}
              className={`min-h-11 px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider transition-colors ${catalogView === "precons" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              All precons
              {localDecklists !== null ? (
                <span className="ml-1 opacity-80">{indexedPrecons.length}</span>
              ) : null}
            </button>
          </div>
        



        
        
          <div className="relative min-w-0 flex-1 sm:max-w-xl">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={event => {
                setQuery(event.target.value);
                setSetsPage(1);
                setPreconsPage(1);
              }}
              placeholder={
                catalogView === "sets"
                  ? "Search sets, precons, commanders..."
                  : "Search all precons, commanders, or sets..."
              }
              aria-label={`Search ${catalogView === "sets" ? "sets" : "all precons"}`}
              className="w-full border-2 border-border bg-background py-2.5 pl-9 pr-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          </div>
       <div className="flex flex-wrap items-center gap-2">
      <select aria-label="Filter by set type" value={setType} onChange={event => { setSetType(event.target.value as HomeSetTypeFilter); setSetsPage(1); }} className="min-h-11 border-2 border-border bg-background px-2.5 py-2 font-mono text-[11px] font-bold uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-primary">{(Object.entries(SET_TYPE_LABELS) as [HomeSetTypeFilter, string][]).map(([value, label]) => (<option key={value} value={value}>{label}</option>))}</select>
      <select aria-label="Sort sets" value={sortMode} onChange={event => { setSortMode(event.target.value as HomeSortMode); setSetsPage(1); }} className="min-h-11 border-2 border-border bg-background px-2.5 py-2 font-mono text-[11px] font-bold uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-primary"><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="value">Highest value</option><option value="cards">Most cards</option></select>
      <button type="button" aria-pressed={showFavorites} onClick={() => { setShowFavorites(!showFavorites); setSetsPage(1); }} className={`inline-flex min-h-11 items-center gap-1.5 border-2 px-3 py-2 font-mono text-[11px] font-black uppercase tracking-wider transition-colors ${showFavorites ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:bg-muted"}`}><Bookmark className="h-3.5 w-3.5" />Favorites ({favoriteCodes.length})</button>{catalogView === "precons" && (<button type="button" aria-pressed={includeCollectors} onClick={() => { setIncludeCollectors(prev => !prev); setPreconsPage(1); }} className={`inline-flex min-h-11 items-center gap-1.5 border-2 px-3 py-2 font-mono text-[11px] font-black uppercase tracking-wider transition-colors ${includeCollectors ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:bg-muted"}`}>Include Collector&apos;s</button>)}<span className="border-2 border-border bg-muted/50 px-2.5 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{catalogView === "sets" ? filteredSets.length : filteredPrecons.length}</span></div>
          </div>

        {catalogView === "precons" ? (
          <section
            id="precon-catalog"
            role="tabpanel"
            aria-label="All indexed Commander precons"
          >
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
              <div>
                <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                  Local decklist archive
                </p>
                <h2 className="mt-1 text-2xl font-black tracking-tight">
                  All local Commander decklists
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  This view uses the local Commander decklist archive as its
                  single product source, so the count and card-list equity share
                  the same scope. Scryfall-only product listings are
                  intentionally excluded. Card artwork loads as you scroll.
                </p>
              </div>
              <a
                href="/precons"
                className="font-mono text-xs font-black uppercase tracking-wider text-primary hover:underline"
              >
                Open full precon library →
              </a>
            </div>
            <p
              aria-label="Precon archive valuation summary"
              aria-live="polite"
              className="mb-5 border-l-4 border-primary bg-primary/5 px-4 py-3 text-xs leading-relaxed text-muted-foreground"
            >
              {preconEquitySummary ||
                (preconEquitySummaryStatus === "error" ? (
                  "Card-equity summary is unavailable; catalog counts and decklists remain available."
                ) : localDecklistError ? (
                  <>
                    <span>{localDecklistError}</span>{" "}
                    <button
                      type="button"
                      onClick={() => void loadLocalDecklists()}
                      className="ml-2 font-bold text-primary underline"
                    >
                      Retry archive load
                    </button>
                  </>
                ) : localDecklists === null ||
                  preconEquitySummaryStatus === "loading" ? (
                  "Loading the local decklist archive and dated card-equity index…"
                ) : (
                  "Card-equity summary will load when the archive is ready."
                ))}
            </p>
            {localDecklists === null ? (
              localDecklistError ? (
                <div
                  role="alert"
                  className="border border-destructive/40 bg-destructive/5 p-5 text-sm text-muted-foreground"
                >
                  {localDecklistError}
                  <button
                    type="button"
                    onClick={() => void loadLocalDecklists()}
                    className="ml-3 font-bold text-primary underline"
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <CatalogSkeleton
                  kind="catalog"
                  label="Loading the complete Commander precon index"
                />
              )
            ) : filteredPrecons.length === 0 ? (
              localDecklists.length === 0 ? (
                <div
                  role="status"
                  className="border-2 border-dashed border-border bg-card p-12 text-center"
                >
                  <p className="text-lg font-bold">
                    The local Commander archive loaded, but it is empty.
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    No decklists are currently available to index.
                  </p>
                </div>
              ) : (
                <div className="border-2 border-dashed border-border bg-card p-12 text-center">
                  <p className="text-lg font-bold">
                    No indexed precons match that search.
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="mt-3 border border-primary bg-primary px-4 py-2 font-mono text-xs font-black uppercase text-primary-foreground"
                  >
                    Clear search
                  </button>
                </div>
              )
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {currentPreconsPage.items.map(deck => (
                  <HomePreconCard
                    key={`${deck.set_code}:${deck.id}`}
                    deck={deck}
                    marketValue={preconEquityByProduct.get(
                      homePreconProductKey(deck.set_code, deck.name)
                    )}
                    marketDataStatus={marketDataStatus}
                  />
                ))}
              </div>
            )}
            <CatalogPagination
              label="Commander precons"
              {...currentPreconsPage}
              onPageChange={setPreconsPage}
              scrollTargetId="precon-catalog"
            />
          </section>
        ) : (
          <section
            id="sets-catalog"
            role="tabpanel"
            aria-label="Recent release sets"
          >
            {loading && (
              <CatalogSkeleton
                kind="timeline"
                label="Loading recent sets from Scryfall"
              />
            )}
            {error && (
              <div className="flex gap-4 border-2 border-destructive bg-destructive/10 p-6">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                <div>
                  <h2 className="mb-1 font-semibold text-destructive">
                    Error loading the recent-set index
                  </h2>
                  <p className="text-sm text-destructive/80">{error}</p>
                </div>
              </div>
            )}

            {!loading && !error && (
              <div className="space-y-6">
                 

                {filteredSets.length === 0 ? (
                  <div className="border-2 border-dashed border-border bg-card p-12 text-center">
                    <p className="text-lg font-bold">
                      No sets match your active filters.
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Try clearing the search or set-type filters.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setSetType("all");
                        setShowFavorites(false);
                      }}
                      className="mt-4 border border-primary bg-primary px-4 py-2 font-mono text-xs font-black uppercase text-primary-foreground"
                    >
                      Reset filters
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 sm:gap-6">
                    {currentSetsPage.items.map(
                      ({
                        set,
                        precons: setPrecons,
                        knownValue,
                        pricedCardCopies,
                        totalCardCopies,
                      }) => (
                        <SetCard
                          key={set.code}
                          set={set}
                          precons={setPrecons}
                          knownValue={knownValue}
                          pricedCardCopies={pricedCardCopies}
                          totalCardCopies={totalCardCopies}
                          archiveStatus={archiveStatus}
                          archiveError={localDecklistError}
                          onRetryArchive={() => void loadLocalDecklists()}
                          marketDataStatus={marketDataStatus}
                          marketPriceSource={marketPriceSnapshot.source}
                          marketPriceAsOf={marketPriceSnapshot.asOf}
                          marketPriceRefreshedAt={marketPriceSnapshot.refreshedAt}
                          isExpanded={expandedSetCode === set.code}
                          onToggleExpanded={expanded =>
                            setExpandedSetCode(expanded ? set.code : null)
                          }
                          isFavorite={favoriteSet.has(set.code.toLowerCase())}
                          onToggleFavorite={toggleFavorite}
                        />
                      )
                    )}
                  </div>
                )}
                <CatalogPagination
                  label="Recent sets"
                  {...currentSetsPage}
                  onPageChange={setSetsPage}
                  scrollTargetId="sets-catalog"
                />
              </div>
            )}
          </section>
        )}
        <section className="mb-8" aria-label="Recent Articles & Deck Releases">
       <div className="mb-3"><p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">Editorial &amp; Releases</p><h2 className="mt-1 text-lg font-black">Recent Articles &amp; Deck Releases</h2></div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="border border-border bg-card p-4"><div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-mono text-xs font-black uppercase tracking-[0.14em] text-foreground">Recent Articles</h3><a href="/blog" className="font-mono text-[11px] font-bold text-primary hover:underline">View all articles →</a></div><div className="space-y-2">{journalArticles.slice(0, 2).map((article) => (<a key={article.slug} href={`/blog/${article.slug}`} className="group block border border-border bg-background p-3 transition-colors hover:border-primary"><div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground"><span className="font-bold text-primary">{article.category}</span><span>{article.dateLabel}</span></div><p className="mt-1 text-sm font-bold leading-snug group-hover:text-primary">{article.title}</p></a>))}</div></div>
            <div className="border border-border bg-card p-4"><div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-mono text-xs font-black uppercase tracking-[0.14em] text-foreground">Featured Deck Releases</h3><a href="/deck-gallery" className="font-mono text-[11px] font-bold text-primary hover:underline">Browse all decks →</a></div><div className="space-y-2">{[{href: "/commander/borg-cube", tag: "Commander Dossier", title: "Borg Cube · Tactical Dossier & Play Paths"}, {href: "/deck-gallery/borg-cube-zero-dollar-collective", tag: "100-Card Decklist", title: "Borg Cube · 100-Card Visual Decklist"}, {href: "/battle-box/star-trek-zero-cut", tag: "Battle Box", title: "Star Trek Zero-Cut Battle Box (40 → 60 → 100)"}].slice(0, 2).map((release) => (<a key={release.href} href={release.href} className="group block border border-border bg-background p-3 transition-colors hover:border-primary"><span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-primary">{release.tag}</span><p className="mt-1 text-sm font-bold leading-snug group-hover:text-primary">{release.title}</p></a>))}</div></div>
            </div>
          </section>
      </main>
    </div>
  );
}
