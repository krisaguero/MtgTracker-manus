import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8").replace(/\s+/g, " ");

describe("site-wide navigation and homepage catalogs", () => {
  it("keeps shared navigation accessible and market links grouped in the shared menus", () => {
    const navigation = read("client/src/components/InternalPageNav.tsx");
    const marketHub = read("client/src/pages/MarketHub.tsx");
    expect(navigation).toContain('aria-label="Primary navigation"');
    expect(navigation).toContain(
      "aria-label={openMobileMenu ? 'Close navigation menu' : 'Open navigation menu'}"
    );
    expect(navigation).toContain('aria-controls="mobile-site-nav"');
    expect(navigation).toContain("aria-expanded={openMobileMenu}");
    expect(navigation).toContain(
      "{ href: '/movers', label: 'Current Movers' }"
    );
    expect(navigation).toContain("id: 'collection'");
    expect(navigation).toContain("{ href: '/limited', label: 'Sealed & Draft Pool' }");
    expect(navigation).toContain("{ href: '/markets', label: 'All Market Tools' }");
    expect(marketHub).toContain("['/movers/confirmed', 'Imported report · confirmed']");
    expect(marketHub).toContain("['/signal-matrix-article', 'Featured signal matrix']");
    expect(navigation).toContain(
      "{ href: '/market-reports', label: 'Report Archive' }"
    );
    expect(navigation).toContain("event.key === 'Escape'");
  });

  it("exposes the single-source local decklist archive in a separate on-demand homepage view", () => {
    const home = read("client/src/pages/Home.tsx");
    expect(home).toContain("type CatalogView = HomeCatalogView");
    expect(home).toContain(
      "buildHomePreconIndex(localDecklists ?? [], precons, sets)"
    );
    expect(home).toContain("All local Commander decklists");
    expect(home).toContain(
      "Scryfall-only product listings are intentionally excluded"
    );
    expect(home).toContain("Card artwork loads as you scroll.");
    expect(home).toContain("currentPreconsPage.items.map");
    expect(home).toContain("currentSetsPage.items.map");
    expect(home).toContain('label="Commander precons"');
    expect(home).toContain('label="Recent sets"');
    expect(home).toContain('aria-label="Start here"');
    expect(home).toContain('href="/deck-gallery"');
    expect(home).toContain('href="/battle-box"');
    expect(home).toContain('href="/blog"');
    expect(home).toContain("Browse Chronological Precons &amp; Sets");
    expect(home).toContain("Pull 60-Card Battle Boxes");
  });

  it("keeps one Deck Archive entry in the homepage start section and dedicated Commander shelves", () => {
    const home = read("client/src/pages/Home.tsx");
    const commander = read("client/src/pages/CommanderLibrary.tsx");
    const startHere = home.match(/<section aria-label="Start here".*?<\/section>/)?.[0] ?? "";
    expect(startHere.match(/href="\/deck-gallery"/g) ?? []).toHaveLength(1);
    expect(startHere).toContain("Browse Chronological Precons &amp; Sets");
    expect(commander).toContain('aria-label="Public Commander deck shelves"');
    expect(commander).toContain('href="/deck-gallery"');
    expect(commander).toContain('href="/deck-brewery/reviews"');
    expect(commander).toContain('href="/deck-brewery/matchups"');
  });

  it("shares the lazy archive load with an expanded set and distinguishes archive loading, failure, and empty results", () => {
    const home = read("client/src/pages/Home.tsx");
    const setCard = read("client/src/components/SetCard.tsx");
    expect(home).toContain(
      "if (expandedSetCode && localDecklists === null) void loadLocalDecklists()"
    );
    expect(home).toContain("onRetryArchive={() => void loadLocalDecklists()}");
    expect(setCard).toContain("Loading the shared Commander decklist archive");
    expect(setCard).toContain('role="alert"');
    expect(setCard).toContain(
      "The Commander archive loaded successfully; no precons are indexed"
    );
    expect(home).toContain(
      "The local Commander archive loaded, but it is empty."
    );
  });

  it("persists archive/set filters, active page, expanded set, and scroll position for route returns", () => {
    const home = read("client/src/pages/Home.tsx");
    const state = read("client/src/lib/homeCatalogState.ts");
    expect(home).toContain("HOME_CATALOG_STATE_KEY");
    expect(home).toContain(
      "window.scrollTo({ top: initialCatalogState.scrollY"
    );
    expect(home).toContain("persistHomeCatalogState(catalogStateRef.current)");
    expect(state).toContain("expandedSetCode: string | null");
    expect(state).toContain("setsPage: number");
    expect(state).toContain("preconsPage: number");
  });

  it("uses shared market provenance cues and responsive, accessible set expansion controls", () => {
    const home = read("client/src/pages/Home.tsx");
    const setCard = read("client/src/components/SetCard.tsx");
    const cue = read("client/src/components/MarketDataCue.tsx");
    const preconCard = read("client/src/components/HomePreconCard.tsx");
    expect(home).toContain("marketDataStatus={marketDataStatus}");
    expect(home).toContain("marketDataStatusFromIndex(");
    expect(home).toContain("Boolean(preconEquitySummary)");
    expect(setCard).toContain("<MarketDataCue status={marketDataStatus}");
    expect(cue).toContain("quotes as of");
    expect(cue).toContain("last refreshed");
    expect(home).toContain("marketPriceRefreshedAt={marketPriceSnapshot.refreshedAt}");
    expect(setCard).toContain("aria-expanded={isExpanded}");
    expect(setCard).toContain("sm:text-right");
    expect(setCard).not.toContain("precon.approxValue");
    expect(home).toContain("grid gap-3 md:grid-cols-3");
    expect(home).toContain("marketValue={preconEquityByProduct.get(");
    expect(home).toContain("grid gap-5 sm:grid-cols-2");
    expect(preconCard).toContain("min-w-0 flex-col");
    expect(preconCard).toContain("USD coverage");
    expect(preconCard).toContain("missing");
  });

  it("keeps catalog controls responsive and starts the two-column set grid at tablet width", () => {
    const home = read("client/src/pages/Home.tsx");
    const setCard = read("client/src/components/SetCard.tsx");
    expect(home).toContain("flex flex-col gap-2 border-2 border-border bg-card p-2.5 shadow-sm lg:flex-row");
    expect(home).toContain('aria-label="Homepage catalog"');
    expect(home).toContain("flex flex-wrap items-center gap-2");
    expect(home).toContain("grid gap-4 md:grid-cols-2 xl:grid-cols-3");
    expect(setCard).toContain("h-11 w-11");
    expect(setCard).toContain("src={set.icon_svg_uri}");
  });
});
