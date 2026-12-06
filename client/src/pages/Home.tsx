import { useEffect, useMemo, useRef, useState } from "react";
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
  const [favoriteCodes, setFavoriteCodes] = useState<string[]>(() =>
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
    () => buildHomePreconIndex(localDecklists ?? [], precons, sets),
    [localDecklists, precons, sets]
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

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-background">
        <div
          id="mobile-hero"
          className={`container relative flex items-center justify-center transition-[min-height] duration-200 ${isHeroCollapsed ? "min-h-[50px]" : "min-h-[45vh]"} sm:min-h-[16vh]`}
        >
          <a
            href="/"
            aria-label="MTG Sets Tracker home"
            className="group inline-flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <img
              src="/mtg-mark.svg"
              alt="MTG Sets Tracker"
              decoding="async"
              className={`transition-[height,width,transform] duration-200 group-hover:scale-105 ${isHeroCollapsed ? "h-8 w-8" : "h-16 w-16"} sm:h-14 sm:w-14`}
            />
          </a>
          <button
            type="button"
            onClick={() => setIsHeroCollapsed(collapsed => !collapsed)}
            aria-expanded={!isHeroCollapsed}
            aria-controls="mobile-hero"
            aria-label={
              isHeroCollapsed ? "Expand hero banner" : "Minimize hero banner"
            }
            title={
              isHeroCollapsed ? "Expand hero banner" : "Minimize hero banner"
            }
            className="absolute bottom-3 right-3 inline-flex h-11 w-11 items-center justify-center border border-border bg-card text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:hidden"
          >
            {isHeroCollapsed ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </header>

      <main className="container py-6 sm:py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b-2 border-border pb-4">
          <div>
            <p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">
              MTG tracker index
            </p>
            <h1 className="mt-1 text-xl font-black uppercase tracking-tight sm:text-2xl">
              Browse Magic releases
            </h1>
          </div>
          <div
            role="tablist"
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
        </div>

        <details className="mb-8 border-2 border-border bg-card shadow-sm group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 bg-primary/5 px-5 py-4 font-mono text-xs font-black uppercase tracking-wider hover:bg-primary/10 sm:px-7">
            <span><span className="text-primary">Featured builds</span> · Battle Box + Brawlternatives</span>
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <div className="grid gap-px border-t border-border bg-border lg:grid-cols-2">
            <article className="bg-card p-5 sm:p-7" aria-labelledby="featured-battle-box-heading">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">Shared build</p>
                <span className="border border-primary/40 bg-background px-2 py-1 font-mono text-[9px] font-black uppercase tracking-wider text-primary">9 decks · no sign-in</span>
              </div>
              <h2 id="featured-battle-box-heading" className="mt-3 text-2xl font-black tracking-tight">2026 Retro Battle Box</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Nine ready-to-play, non-Commander 60-card lists for a shared table.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href="/battle-box#deck-library" className="inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-3 py-2 font-mono text-xs font-black uppercase text-primary-foreground hover:opacity-90">Explore decks <ArrowRight className="h-4 w-4" /></a>
                <a href="/battle-box-method" className="inline-flex min-h-11 items-center border-2 border-border bg-background px-3 py-2 font-mono text-xs font-black uppercase hover:border-primary">Build record</a>
              </div>
              <details className="mt-4 border-t border-border pt-3">
                <summary className="cursor-pointer list-none font-mono text-[10px] font-black uppercase tracking-wider text-primary">How shared builds work</summary>
                <p className="mt-2 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-primary" />Personal inventory, proxy status, and order queues stay local. <Users className="ml-2 mr-1 inline h-3.5 w-3.5 text-primary" />Shared lists preserve visible author and source credit.</p>
              </details>
            </article>
            <article className="bg-card p-5 sm:p-7" aria-labelledby="featured-brawl-box-heading">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">Custom Commander previews</p>
                <span className="border border-border bg-background px-2 py-1 font-mono text-[9px] font-black uppercase tracking-wider text-muted-foreground">Not official Brawl</span>
              </div>
              <h2 id="featured-brawl-box-heading" className="mt-3 text-2xl font-black tracking-tight">Brawlternatives</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Precon-themed and custom 60-card Commander-preview decks for casual testing.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href="/brawl-box" className="inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-3 py-2 font-mono text-xs font-black uppercase text-primary-foreground hover:opacity-90">Open shelf <ArrowRight className="h-4 w-4" /></a>
                <a href="/battle-box" className="inline-flex min-h-11 items-center border-2 border-border bg-background px-3 py-2 font-mono text-xs font-black uppercase hover:border-primary">Retro Battle Box</a>
              </div>
            </article>
          </div>
        </details>

        <section className="mb-7" aria-label="Start by player goal">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">Start by your goal</p>
              <h2 className="mt-1 text-lg font-black">What are you here to do?</h2>
            </div>
            <p className="text-xs text-muted-foreground">Choose a play or collection workflow, or browse sets below.</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { href: "/precon-studio", title: "Build / tune Commander", detail: "Upgrade a precon, check legality, and plan the next purchase." },
              { href: "/collection", title: "Manage my collection", detail: "Import printings, track goals, and find cards already in reach." },
              { href: "/deck-gallery", title: "Explore Commander ideas", detail: "Browse public lists, Brewery reviews, and matchup experiments.", related: true },
              { href: "/limited", title: "Build from a pool", detail: "Track a sealed or draft pool, choose your 40, and export." },
            ].map((goal) => (
              <a key={goal.href} href={goal.href} className="group min-h-24 border border-border bg-card p-3 transition-colors hover:border-primary hover:bg-primary/5">
                <span className="font-bold group-hover:text-primary">{goal.title}</span>
                <span className="mt-1 block text-xs leading-5 text-muted-foreground">{goal.detail}</span>
                {goal.related && (
                  <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[9px] font-black uppercase tracking-wide text-primary">
                    <span>Archive</span><span>Brewery reviews</span><span>Showdowns</span>
                  </span>
                )}
              </a>
            ))}
          </div>
        </section>
        <section className="mb-8" aria-label="Recent Articles & Deck Releases">
       <div className="mb-3"><p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">Editorial &amp; Releases</p><h2 className="mt-1 text-lg font-black">Recent Articles &amp; Deck Releases</h2></div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="border border-border bg-card p-4"><div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-mono text-xs font-black uppercase tracking-[0.14em] text-foreground">Recent Articles</h3><a href="/blog" className="font-mono text-[11px] font-bold text-primary hover:underline">View all articles →</a></div><div className="space-y-2">{journalArticles.slice(0, 3).map((article) => (<a key={article.slug} href={`/blog/${article.slug}`} className="group block border border-border bg-background p-3 transition-colors hover:border-primary"><div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground"><span className="font-bold text-primary">{article.category}</span><span>{article.dateLabel}</span></div><p className="mt-1 text-sm font-bold leading-snug group-hover:text-primary">{article.title}</p></a>))}</div></div>
            <div className="border border-border bg-card p-4"><div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-mono text-xs font-black uppercase tracking-[0.14em] text-foreground">Featured Deck Releases</h3><a href="/deck-gallery" className="font-mono text-[11px] font-bold text-primary hover:underline">Browse all decks →</a></div><div className="space-y-2">{[{href: "/commander/borg-cube", tag: "Commander Dossier", title: "Borg Cube · Tactical Dossier & Play Paths"}, {href: "/deck-gallery/borg-cube-zero-dollar-collective", tag: "100-Card Decklist", title: "Borg Cube · 100-Card Visual Decklist"}, {href: "/battle-box/star-trek-zero-cut", tag: "Battle Box", title: "Star Trek Zero-Cut Battle Box (40 → 60 → 100)"}].map((release) => (<a key={release.href} href={release.href} className="group block border border-border bg-background p-3 transition-colors hover:border-primary"><span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-primary">{release.tag}</span><p className="mt-1 text-sm font-bold leading-snug group-hover:text-primary">{release.title}</p></a>))}</div></div>
            </div>
          </section>
        
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
          <div className="min-w-0 text-left sm:text-right">
            <p
              aria-live="polite"
              className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
            >
              {catalogView === "sets"
                ? `${sets.length} released main sets · ${localDecklists === null ? (localDecklistError ? "local archive unavailable" : localDecklistsLoading || needsLocalArchive ? "loading local archive" : "local archive loads on demand") : `${localDecklists.length} local decklists`}`
                : localDecklists === null
                  ? localDecklistError
                    ? "local archive unavailable"
                    : "loading local archive"
                  : formatHomePreconCatalogSummary(
                      filteredPrecons.length,
                      indexedPrecons.length,
                      localDecklists.length,
                      error ? "unavailable" : loading ? "loading" : "available"
                    )}
            </p>
            <MarketDataCue
              status={marketDataStatus}
              source={marketPriceSnapshot.source}
              asOf={marketPriceSnapshot.asOf}
              lastRefreshedAt={marketPriceSnapshot.refreshedAt}
              className="mt-1 max-w-full break-words font-mono text-[9px] font-bold uppercase tracking-wide"
            />
          </div>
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
                <div className="border-2 border-border bg-card p-4 shadow-sm sm:p-6">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <h2 className="text-lg font-black uppercase tracking-tight">
                        Chronological set &amp; precon hub
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Browse every released expansion, core, and masters set in reverse chronology. Associated Commander products appear inside each set card; use{" "}
                        <strong className="text-foreground">All precons</strong>{" "}
                        above for the local Commander decklist archive.
                      </p>
                    </div>
                    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-3">
                      <select
                        aria-label="Filter sets by type"
                        value={setType}
                        onChange={event => {
                          setSetType(event.target.value as SetTypeFilter);
                          setSetsPage(1);
                        }}
                        className="min-h-11 w-full min-w-0 border border-border bg-background px-3 py-2 font-mono text-xs font-bold uppercase focus:outline-none focus:ring-1 focus:ring-primary sm:w-auto"
                      >
                        {Object.entries(SET_TYPE_LABELS).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Sort sets"
                        value={sortMode}
                        onChange={event => {
                          setSortMode(event.target.value as SortMode);
                          setSetsPage(1);
                        }}
                        className="min-h-11 w-full min-w-0 border border-border bg-background px-3 py-2 font-mono text-xs font-bold uppercase focus:outline-none focus:ring-1 focus:ring-primary sm:w-auto"
                      >
                        <option value="newest">Newest released</option>
                        <option value="oldest">Oldest released</option>
                        <option value="value">
                          Highest indexed card equity
                        </option>
                        <option value="cards">Largest card count</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          setShowFavorites(favorite => !favorite);
                          setSetsPage(1);
                        }}
                        aria-pressed={showFavorites}
                        className={`col-span-2 inline-flex min-h-11 items-center justify-center gap-1.5 border px-3 py-2 font-mono text-xs font-bold uppercase transition-colors sm:col-auto ${showFavorites ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary"}`}
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                        Favorites ({favoriteCodes.length})
                      </button>
                    </div>
                  </div>
                </div>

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
      </main>
    </div>
  );
}
