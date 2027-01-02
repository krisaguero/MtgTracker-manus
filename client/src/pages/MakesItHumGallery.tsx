import React, { useEffect, useMemo, useState } from "react";
import { Link, type RouteComponentProps } from "wouter";
import { ArrowRight, Search, Sparkles } from "lucide-react";
import { loadDeckGallery } from "@/lib/deckGallery";
import { useDeckTuneTheme } from "@/contexts/DeckTuneThemeContext";
import {
  buildMakesItHumRecords,
  extractMakesItHumScryfallArt,
  filterMakesItHumRecords,
  loadCuratedMakesItHum,
  MAKES_IT_HUM_FORMATS,
  MAKES_IT_HUM_ROLES,
  mergeMakesItHumRecords,
  makesItHumRoleForRecord,
  parseMakesItHumFilters,
  serializeMakesItHumFilters,
  type MakesItHumFilters,
  type MakesItHumScryfallArt,
  type MakesItHumRecord,
} from "@/lib/makesItHumGallery";

const CARD_PAGE_SIZE = 18;
type MakesItHumGalleryProps = RouteComponentProps<{
  [param: number]: string | undefined;
}> & { initialRecords?: MakesItHumRecord[] };

const artistLookups = new Map<
  string,
  Promise<MakesItHumScryfallArt | undefined>
>();
let nextScryfallRequestAt = 0;

function scryfallCardUrl(name: string): string {
  return `https://scryfall.com/search?q=${encodeURIComponent(`!"${name}"`)}`;
}

function readFiltersFromLocation(): MakesItHumFilters {
  if (typeof window === "undefined") {
    return {
      role: "all",
      format: "all",
      sort: "most-used",
      excludeGenericStaples: true,
      query: "",
    };
  }
  return parseMakesItHumFilters(window.location.search);
}

function fetchCardArt(
  name: string
): Promise<MakesItHumScryfallArt | undefined> {
  const key = name.trim().toLocaleLowerCase();
  const cached = artistLookups.get(key);
  if (cached) return cached;
  const now = Date.now();
  const scheduledAt = Math.max(now, nextScryfallRequestAt);
  nextScryfallRequestAt = scheduledAt + 150;
  const lookup = new Promise<void>(resolve =>
    setTimeout(resolve, scheduledAt - now)
  )
    .then(async () => {
      const response = await fetch(
        `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(name)}`,
        {
          headers: { Accept: "application/json" },
        }
      );
      if (!response.ok) return undefined;
      return extractMakesItHumScryfallArt(await response.json());
    })
    .catch(() => undefined);
  artistLookups.set(key, lookup);
  return lookup;
}

function slugifyCardName(name: string): string {
  return name
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function MakesItHumGallery({
  initialRecords,
}: MakesItHumGalleryProps) {
  const { theme } = useDeckTuneTheme();
  const [records, setRecords] = useState<MakesItHumRecord[]>(
    () => initialRecords ?? buildMakesItHumRecords()
  );
  const [loading, setLoading] = useState(!initialRecords);
  const [filters, setFilters] = useState<MakesItHumFilters>(
    readFiltersFromLocation
  );
  const [visibleCount, setVisibleCount] = useState(CARD_PAGE_SIZE);
  const [expandedCards, setExpandedCards] = useState<Set<string>>(
    () => new Set()
  );
  const [cardArt, setCardArt] = useState<Record<string, MakesItHumScryfallArt>>(
    {}
  );
  const [artistLookupsComplete, setArtistLookupsComplete] = useState<
    Set<string>
  >(() => new Set());

  useEffect(() => {
    if (initialRecords) return;
    let active = true;
    const load = async () => {
      const [galleryResult, curatedResult] = await Promise.allSettled([
        loadDeckGallery(),
        loadCuratedMakesItHum(),
      ]);
      if (!active) return;
      const archiveRecords =
        galleryResult.status === "fulfilled"
          ? buildMakesItHumRecords(galleryResult.value.entries)
          : buildMakesItHumRecords();
      const curatedRecords =
        curatedResult.status === "fulfilled" ? curatedResult.value : [];
      setRecords(mergeMakesItHumRecords(archiveRecords, curatedRecords));
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [initialRecords]);

  useEffect(() => {
    const onPopState = () => setFilters(readFiltersFromLocation());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const query = serializeMakesItHumFilters(window.location.search, filters);
    const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
    window.history.replaceState(window.history.state, "", nextUrl);
  }, [filters]);

  useEffect(() => {
    setVisibleCount(CARD_PAGE_SIZE);
  }, [filters]);

  const filteredGroups = useMemo(
    () => filterMakesItHumRecords(records, filters),
    [records, filters]
  );
  const visibleGroups = filteredGroups.slice(0, visibleCount);

  useEffect(() => {
    let active = true;
    const cardsToLoad = visibleGroups.filter(
      group => !cardArt[group.card] && !artistLookupsComplete.has(group.card)
    );
    if (cardsToLoad.length === 0) return;
    let nextIndex = 0;
    const worker = async () => {
      while (active) {
        const index = nextIndex++;
        if (index >= cardsToLoad.length) return;
        const cardName = cardsToLoad[index].card;
        const art = await fetchCardArt(cardName);
        if (active) {
          if (art) setCardArt(current => ({ ...current, [cardName]: art }));
          setArtistLookupsComplete(current => new Set(current).add(cardName));
        }
      }
    };
    // Scryfall's public API is queried conservatively and only for currently visible cards.
    void Promise.all(
      Array.from({ length: Math.min(4, cardsToLoad.length) }, () => worker())
    );
    return () => {
      active = false;
    };
  }, [visibleGroups, cardArt, artistLookupsComplete]);

  const updateFilter = <K extends keyof MakesItHumFilters>(
    key: K,
    value: MakesItHumFilters[K]
  ) => {
    setFilters(current => ({ ...current, [key]: value }));
  };

  const toggleExpanded = (card: string) => {
    setExpandedCards(current => {
      const next = new Set(current);
      if (next.has(card)) next.delete(card);
      else next.add(card);
      return next;
    });
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-8">
      <header className="border-2 border-primary/40 bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 font-mono text-[10px] font-black uppercase tracking-[0.22em] text-primary">
              <Sparkles className="h-4 w-4" aria-hidden="true" /> Deck engines ·
              card to strategy
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">
              Makes It Hum
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
              A card can be more than a strong standalone pick: it can make a
              deck’s plan click. Explore the payoffs, enablers, and loops behind
              public decklists, then follow the link to each deck’s tailored
              explanation.
            </p>
          </div>
          <div
            className="min-w-32 border border-primary/30 bg-background/80 p-4 text-center"
            aria-live="polite"
          >
            <span className="block font-mono text-2xl font-black text-primary">
              {filteredGroups.length}
            </span>
            <span className="mt-1 block font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
              engine cards match
            </span>
          </div>
        </div>
        <div className="mt-5 grid gap-3 border-t border-border/80 pt-4 sm:grid-cols-3">
          <p className="text-xs leading-5 text-muted-foreground">
            <strong className="text-foreground">Card → role:</strong> See a
            card’s functional job, not just its popularity.
          </p>
          <p className="text-xs leading-5 text-muted-foreground">
            <strong className="text-foreground">Role → deck:</strong> Open a
            card to read why it matters in each deck.
          </p>
          <p className="text-xs leading-5 text-muted-foreground">
            <strong className="text-foreground">Public lists only:</strong>{" "}
            Pairings come from public decklists and authored strategy notes.
          </p>
        </div>
      </header>

      <section className="mt-7" aria-label="Makes It Hum engine-card gallery">
        <div className="grid gap-4 border-2 border-border bg-card p-4 sm:grid-cols-2 xl:grid-cols-5">
          <div>
            <label
              htmlFor="makes-it-hum-role"
              className="mb-2 block font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground"
            >
              Functional role
            </label>
            <select
              id="makes-it-hum-role"
              value={filters.role}
              onChange={event =>
                updateFilter(
                  "role",
                  event.target.value as MakesItHumFilters["role"]
                )
              }
              className="min-h-11 w-full border border-border bg-background px-3 text-sm"
            >
              <option value="all">All roles</option>
              {MAKES_IT_HUM_ROLES.map(role => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="makes-it-hum-format"
              className="mb-2 block font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground"
            >
              Format / collection
            </label>
            <select
              id="makes-it-hum-format"
              value={filters.format}
              onChange={event =>
                updateFilter(
                  "format",
                  event.target.value as MakesItHumFilters["format"]
                )
              }
              className="min-h-11 w-full border border-border bg-background px-3 text-sm"
            >
              <option value="all">All formats / collections</option>
              {MAKES_IT_HUM_FORMATS.map(format => (
                <option key={format} value={format}>
                  {format}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="makes-it-hum-search"
              className="mb-2 block font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground"
            >
              Search cards, decks, commanders, or mechanics
            </label>
            <div className="flex min-h-11 items-center gap-3 border border-border bg-background px-3 focus-within:border-primary">
              <Search
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-primary"
              />
              <input
                id="makes-it-hum-search"
                type="search"
                value={filters.query}
                onChange={event => updateFilter("query", event.target.value)}
                placeholder="Try ‘tokens’, ‘Arahbo’, or a card name"
                className="min-h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              {filters.query && (
                <button
                  type="button"
                  onClick={() => updateFilter("query", "")}
                  className="min-h-10 px-2 font-mono text-[10px] font-bold uppercase text-primary hover:underline"
                >
                  Clear search
                </button>
              )}
            </div>
          </div>
          <div>
            <label
              htmlFor="makes-it-hum-sort"
              className="mb-2 block font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground"
            >
              Sort cards by
            </label>
            <select
              id="makes-it-hum-sort"
              value={filters.sort}
              onChange={event =>
                updateFilter(
                  "sort",
                  event.target.value as MakesItHumFilters["sort"]
                )
              }
              className="min-h-11 w-full border border-border bg-background px-3 text-sm"
            >
              <option value="most-used">Most used</option>
              <option value="least-used">Least used</option>
              <option value="card-name">Card name (A–Z)</option>
              <option value="effect">Effect / role (A–Z)</option>
            </select>
          </div>
          <label className="flex min-h-11 items-center gap-3 font-mono text-xs font-bold sm:col-span-2 xl:col-span-5">
            <input
              type="checkbox"
              checked={filters.excludeGenericStaples}
              onChange={event =>
                updateFilter("excludeGenericStaples", event.target.checked)
              }
              className="h-5 w-5 accent-primary"
            />
            Exclude Generic Staples
            <span className="font-sans font-normal text-muted-foreground">
              (on by default)
            </span>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          <span>
            {filteredGroups.length} engine{" "}
            {filteredGroups.length === 1 ? "card" : "cards"} ·{" "}
            {filteredGroups.reduce(
              (sum, group) => sum + group.records.length,
              0
            )}{" "}
            matching card-to-deck pairings
          </span>
          {loading && (
            <span role="status">Loading public deck and curated sources…</span>
          )}
        </div>

        {visibleGroups.length > 0 ? (
          <div className="mt-4 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleGroups.map(group => {
              const art = cardArt[group.card];
              const creditedArt = art?.artist && art.imageUri ? art : undefined;
              const isExpanded = expandedCards.has(group.card);
              const panelId = `makes-it-hum-panel-${slugifyCardName(group.card)}`;
              const artist = creditedArt?.artist;
              const role = makesItHumRoleForRecord(group.records[0]?.role);
              return (
                <article
                  key={group.card}
                  className="overflow-hidden border-2 border-border bg-card transition-colors hover:border-primary/70"
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={panelId}
                    aria-label={`${isExpanded ? "Hide" : "Show"} decks for ${group.card}; used in ${group.records.length} ${group.records.length === 1 ? "deck" : "decks"}`}
                    onClick={() => toggleExpanded(group.card)}
                    className="flex min-h-24 w-full items-center gap-4 bg-background/70 p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {creditedArt ? (
                      <img
                        src={creditedArt.imageUri}
                        alt={`${group.card} card artwork, illustrated by ${artist}`}
                        loading="lazy"
                        decoding="async"
                        className="h-28 w-20 shrink-0 border border-border bg-muted object-cover"
                        onError={event => {
                          event.currentTarget.style.visibility = "hidden";
                        }}
                      />
                    ) : (
                      <span className="flex h-28 w-20 shrink-0 items-center justify-center border border-dashed border-border bg-muted px-1 text-center text-[9px] leading-4 text-muted-foreground">
                        Artwork hidden until artist credit is available
                      </span>
                    )}
                    <span className="min-w-0 flex-1 self-center">
                      <span className="inline-block border border-primary/40 bg-primary/5 px-2 py-1 font-mono text-[9px] font-black uppercase tracking-widest text-primary">
                        Used in {group.records.length}{" "}
                        {group.records.length === 1 ? "deck" : "decks"}
                      </span>
                      <span className="mt-2 block break-words text-left text-lg font-black leading-6">
                        {group.card}
                      </span>
                      <span className="mt-3 inline-flex max-w-full border border-primary/40 bg-primary/5 px-2 py-1 font-mono text-[9px] font-bold uppercase leading-4 text-primary">
                        {role || "Utility Staple"}
                      </span>
                    </span>
                    <span className="sr-only">
                      {isExpanded
                        ? "Collapse explanations"
                        : "Expand deck explanations"}
                    </span>
                  </button>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2 text-[10px] text-muted-foreground">
                    <span>
                      {artist ? (
                        <>
                          Illustration by{" "}
                          <span className="font-semibold text-foreground">
                            {artist}
                          </span>
                        </>
                      ) : (
                        <>
                          Artist credit via{" "}
                          <a
                            href={scryfallCardUrl(group.card)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-primary underline"
                          >
                            Scryfall
                          </a>
                        </>
                      )}
                    </span>
                    <Link
                      href={`/card/${encodeURIComponent(group.card)}`}
                      className="inline-flex min-h-9 items-center gap-1 font-mono text-[9px] font-bold uppercase text-primary hover:underline"
                    >
                      Card profile{" "}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                  <div
                    id={panelId}
                    hidden={!isExpanded}
                    className="border-t border-border"
                  >
                    <h3 className="px-4 pt-4 font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                      Why it hums here
                    </h3>
                    <ul className="mt-2 divide-y divide-border">
                      {group.records.map(record => (
                        <li
                          key={`${record.deckId}|${record.card}`}
                          className="p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <Link
                              href={record.deckHref}
                              className="font-bold leading-5 hover:text-primary hover:underline"
                            >
                              {record.deckTitle}
                            </Link>
                            <span className="border border-border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-muted-foreground">
                              {record.deckFormat}
                            </span>
                          </div>
                          {record.commander && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              Commander:{" "}
                              <span className="font-semibold text-foreground">
                                {record.commander}
                              </span>
                            </p>
                          )}
                          {record.deckStatus && (
                            <span className="mt-2 inline-block border border-primary/30 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-primary">
                              {record.deckStatus}
                            </span>
                          )}
                          <p className="mt-2 text-xs leading-5 text-muted-foreground">
                            {record.reason}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 border-2 border-dashed border-border bg-card p-8 text-center">
            <img
              src={theme === "obsidian" ? "/images/decktune/sprite-404-empty-hand-obsidian-dark.jpg" : "/images/decktune/sprite-404-empty-hand-zine-light.jpg"}
              alt="An empty hand of cards"
              className="mx-auto mb-4 aspect-[4/3] w-full max-w-xs border border-border object-cover"
              loading="lazy"
            />
            <h2 className="text-lg font-bold">
              No engine cards match these filters
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Try a different role or format, a shorter search, or include
              generic staples.
            </p>
          </div>
        )}

        {visibleCount < filteredGroups.length && (
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount(count => count + CARD_PAGE_SIZE)}
              className="min-h-11 border-2 border-primary px-5 font-mono text-xs font-black uppercase tracking-wider text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              Load{" "}
              {Math.min(CARD_PAGE_SIZE, filteredGroups.length - visibleCount)}{" "}
              more engine cards
            </button>
          </div>
        )}
      </section>

      <footer className="mt-10 border-t border-border pt-5 text-center text-xs leading-6 text-muted-foreground">
        <p>
          Card art and artist credits are provided through{" "}
          <a
            href="https://scryfall.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary underline"
          >
            Scryfall
          </a>
          . Unofficial Fan Content permitted under the Wizards of the Coast Fan
          Content Policy. Not approved/endorsed by Wizards. Portions of the
          materials used are property of Wizards of the Coast. © Wizards of the
          Coast LLC.
        </p>
      </footer>
      <details className="mt-5 border border-border bg-card px-4 py-3 text-sm">
        <summary className="min-h-10 cursor-pointer py-2 font-mono text-xs font-black uppercase tracking-wider">
          Methodology &amp; source notes
        </summary>
        <p className="pb-3 text-xs leading-5 text-muted-foreground">
          This index combines public decklist card rows with curated,
          card-specific notes. Repeat counts reflect the public deck pairings
          available to this page and do not indicate ownership or performance.
          Deck format and status labels are shown as supplied by their public
          sources; inferred classifications are editorial filters for discovery.
        </p>
      </details>
    </main>
  );
}
