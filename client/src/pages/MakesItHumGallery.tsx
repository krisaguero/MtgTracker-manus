import React, { useEffect, useMemo, useState } from "react";
import { Link, type RouteComponentProps } from "wouter";
import { ArrowRight, Search, Sparkles } from "lucide-react";
import { PageHeroBanner } from "@/components/PageHeroBanner";
import { useDeckTuneTheme } from "@/contexts/DeckTuneThemeContext";
import { getDeckGalleryCardImageUri } from "@/lib/deckGalleryImageUris";
import { loadDeckGallery } from "@/lib/deckGallery";
import {
  buildMakesItHumRecords,
  groupMakesItHumByCard,
  type MakesItHumRecord,
} from "@/lib/makesItHumGallery";

const CARD_PAGE_SIZE = 18;
const BASE_COLOR_CHIPS = ["W", "U", "B", "R", "G", "WU", "WB", "WR", "WG", "UB", "UR", "UG", "BR", "BG", "RG"];
type MakesItHumGalleryProps = RouteComponentProps<{
  [param: number]: string | undefined;
}> & { initialRecords?: MakesItHumRecord[] };

function scryfallImage(name: string): string {
  return `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(name)}&format=image&version=normal`;
}

function initialCardQuery(): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("card")?.trim() ?? "";
}

export default function MakesItHumGallery({ initialRecords }: MakesItHumGalleryProps) {
  const { theme } = useDeckTuneTheme();
  const [records, setRecords] = useState<MakesItHumRecord[]>(() =>
    initialRecords ?? buildMakesItHumRecords()
  );
  const [loading, setLoading] = useState(!initialRecords);
  const [query, setQuery] = useState(initialCardQuery);
  const [visibleCount, setVisibleCount] = useState(CARD_PAGE_SIZE);
  const [category, setCategory] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("category") ?? "";
  });
  const [colors, setColors] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    const raw = new URLSearchParams(window.location.search).get("colors");
    return raw ? raw.split(",").map((value) => value.trim()).filter(Boolean) : [];
  });

  useEffect(() => {
    if (initialRecords) return;
    let active = true;
    loadDeckGallery()
      .then((payload) => {
        if (active) setRecords(buildMakesItHumRecords(payload.entries));
      })
      .catch(() => {
        // Static public Battle Box decks remain available if the archive is offline.
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialRecords]);

  useEffect(() => setVisibleCount(CARD_PAGE_SIZE), [query]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (category) params.set("category", category);
    else params.delete("category");
    if (colors.length > 0) params.set("colors", colors.join(","));
    else params.delete("colors");
    const queryString = params.toString();
    const nextUrl = queryString
      ? `${window.location.pathname}?${queryString}`
      : window.location.pathname;
    window.history.replaceState(null, "", nextUrl);
  }, [category, colors]);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(records.map((record) => record.role).filter(Boolean))
      ).sort((a, b) => String(a).localeCompare(String(b))) as string[],
    [records]
  );

  const colorKey = (value?: string[]) =>
    (value ?? []).map((color) => color.toUpperCase()).sort().join("");

  const populatedThreeColorCombos = useMemo(() => {
    const combos = new Set<string>();
    for (const record of records) {
      const key = colorKey(record.colors);
      if (key.length === 3) combos.add(key);
    }
    return Array.from(combos).sort();
  }, [records]);

  const colorChips = useMemo(
    () => Array.from(new Set([...BASE_COLOR_CHIPS, ...populatedThreeColorCombos])).sort(),
    [populatedThreeColorCombos]
  );

  const chipFilteredRecords = useMemo(() => {
    return records.filter((record) => {
      if (category && record.role !== category) return false;
      if (colors.length > 0) {
        const key = colorKey(record.colors);
        if (!colors.includes(key)) return false;
      }
      return true;
    });
  }, [records, category, colors]);

  const filteredGroups = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    const filtered = needle
      ? chipFilteredRecords.filter((record) =>
          [record.card, record.deckTitle, record.deckFormat, record.role, record.reason]
            .filter(Boolean)
            .join(" ")
            .toLocaleLowerCase()
            .includes(needle)
        )
      : chipFilteredRecords;
    return groupMakesItHumByCard(filtered);
  }, [chipFilteredRecords, query]);

  const visibleGroups = filteredGroups.slice(0, visibleCount);
  const engineCardCount = groupMakesItHumByCard(records).length;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-8">
      <PageHeroBanner
        image="/images/decktune/hero-makes-it-hum-obsidian-16x9.jpg"
        imageZine="/images/decktune/hero-makes-it-hum-zine-16x9.jpg"
        eyebrow={<span className="inline-flex items-center gap-2"><Sparkles className="h-4 w-4" /> Deck engines · card to strategy</span>}
        title="Makes It Hum"
        subtitle="A card can be more than a strong standalone pick: it can make a deck’s plan click. Browse the engine cards named in public decklists, see the job each one does, then follow the links to the card profile or the full deck."
      >
        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border/80 pt-4">
          <span className="font-mono text-2xl font-black text-primary">{engineCardCount}</span>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">engine cards indexed</span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <p className="text-xs leading-5 text-muted-foreground"><strong className="text-foreground">Card → role:</strong> Each card is linked to an explained engine role or payoff.</p>
          <p className="text-xs leading-5 text-muted-foreground"><strong className="text-foreground">Role → deck:</strong> Open the deck to see the rest of the plan around that card.</p>
          <p className="text-xs leading-5 text-muted-foreground"><strong className="text-foreground">Public lists only:</strong> Pairings come from public decklists and their published strategy notes.</p>
        </div>
      </PageHeroBanner>

      <section className="mt-7" aria-label="Makes It Hum engine-card gallery">
        <label htmlFor="makes-it-hum-search" className="mb-2 block font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">
          Find a card, deck, or strategy
        </label>
        <div className="flex max-w-3xl items-center gap-3 border-2 border-border bg-card px-3 py-2 focus-within:border-primary">
          <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
          <input
            id="makes-it-hum-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try ‘tokens’, ‘Arahbo’, or a card name"
            className="min-h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          {query && <button type="button" onClick={() => setQuery("")} className="min-h-10 px-2 font-mono text-[10px] font-bold uppercase text-primary hover:underline">Clear</button>}
        </div>
        <div className="mt-4 space-y-3" aria-label="Quick filters">
          <div>
            <p className="mb-2 font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">Engine / playstyle</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCategory("")}
                aria-pressed={category === ""}
                className={`min-h-11 border px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider transition-colors ${category === "" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-primary hover:text-primary"}`}
              >
                All engines
              </button>
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory((current) => (current === item ? "" : (item ?? "")))}
                  aria-pressed={category === item}
                  className={`min-h-11 border px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider transition-colors ${category === item ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-primary hover:text-primary"}`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">Colors</p>
            <div className="flex flex-wrap gap-2">
              {colorChips.map((chip) => {
                const selected = colors.includes(chip);
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() =>
                      setColors((current) =>
                        current.includes(chip)
                          ? current.filter((value) => value !== chip)
                          : [...current, chip]
                      )
                    }
                    aria-pressed={selected}
                    className={`min-h-11 border px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider transition-colors ${selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-primary hover:text-primary"}`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          <span>{filteredGroups.length} engine {filteredGroups.length === 1 ? "card" : "cards"} · {records.length} card-to-deck pairings</span>
          {loading && <span role="status">Loading public deck archive…</span>}
        </div>

        {visibleGroups.length > 0 ? (
          <div className="mt-4 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleGroups.map((group) => {
              const image = getDeckGalleryCardImageUri(group.card, "normal") ?? scryfallImage(group.card);
              const fallback = scryfallImage(group.card);
              const shownRecords = group.records.slice(0, 3);
              return (
                <article key={group.card} className="overflow-hidden border-2 border-border bg-card transition-colors hover:border-primary/70">
                  <div className="flex gap-4 border-b border-border bg-background/70 p-4">
                    <img
                      src={image}
                      alt={`${group.card} card artwork`}
                      loading="lazy"
                      decoding="async"
                      className="h-28 w-20 shrink-0 border border-border bg-muted object-cover"
                      onError={(event) => {
                        if (event.currentTarget.src !== fallback) event.currentTarget.src = fallback;
                        else event.currentTarget.style.visibility = "hidden";
                      }}
                    />
                    <div className="min-w-0 self-center">
                      <p className="font-mono text-[9px] font-black uppercase tracking-widest text-primary">Makes it hum in {group.records.length} {group.records.length === 1 ? "deck" : "decks"}</p>
                      <h2 className="mt-2 break-words text-lg font-black leading-6">
                        <Link href={`/card/${encodeURIComponent(group.card)}`} className="hover:text-primary hover:underline">{group.card}</Link>
                      </h2>
                      <Link href={`/card/${encodeURIComponent(group.card)}`} className="mt-2 inline-flex min-h-9 items-center gap-1 font-mono text-[9px] font-bold uppercase text-primary hover:underline">
                        Open card profile <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                  <ul className="divide-y divide-border">
                    {shownRecords.map((record) => (
                      <li key={`${record.deckHref}|${record.card}`} className="p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <Link href={record.deckHref} className="font-bold leading-5 hover:text-primary hover:underline">{record.deckTitle}</Link>
                          <span className="border border-border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-muted-foreground">{record.deckFormat}</span>
                        </div>
                        {record.role && <p className="mt-2 font-mono text-[9px] font-black uppercase tracking-wider text-primary">{record.role}</p>}
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">{record.reason}</p>
                      </li>
                    ))}
                  </ul>
                  {group.records.length > shownRecords.length && (
                    <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
                      + {group.records.length - shownRecords.length} more. <Link href={`/card/${encodeURIComponent(group.card)}`} className="font-bold text-primary hover:underline">Open all {group.card} pairings</Link>
                    </div>
                  )}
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
            <h2 className="text-lg font-bold">No engine cards match that search</h2>
            <p className="mt-2 text-sm text-muted-foreground">Try a shorter card name, deck name, or strategy term.</p>
          </div>
        )}

        {visibleCount < filteredGroups.length && (
          <div className="mt-6 text-center">
            <button type="button" onClick={() => setVisibleCount((count) => count + CARD_PAGE_SIZE)} className="min-h-11 border-2 border-primary px-5 font-mono text-xs font-black uppercase tracking-wider text-primary transition-colors hover:bg-primary hover:text-primary-foreground">
              Load {Math.min(CARD_PAGE_SIZE, filteredGroups.length - visibleCount)} more engine cards
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
