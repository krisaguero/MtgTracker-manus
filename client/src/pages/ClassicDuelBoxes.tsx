import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, Search, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import {
  CLASSIC_DUEL_DECKS,
  type ClassicDuelDeck,
} from "@/data/classicDuelDecks";

type FormatFilter = "all" | 40 | 60;
type VariantFilter = "all" | ClassicDuelDeck["variant"];

function formatPairTitle(pairId: string): string {
  return pairId
    .replace(/^pair-\d+[a-z]?-/i, "")
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function matchesSearch(deck: ClassicDuelDeck, query: string): boolean {
  if (!query) return true;
  const searchable = [
    deck.name,
    deck.pairId,
    deck.colorIdentity,
    deck.strategy,
    deck.sourceDocTitle,
    ...deck.cards.map((card) => card.name),
    ...deck.validationNotes,
  ]
    .join(" ")
    .toLowerCase();
  return searchable.includes(query);
}

export default function ClassicDuelBoxes() {
  const [formatFilter, setFormatFilter] = useState<FormatFilter>("all");
  const [variantFilter, setVariantFilter] = useState<VariantFilter>("all");
  const [query, setQuery] = useState("");

  const visibleDecks = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return CLASSIC_DUEL_DECKS.filter((deck) => {
      if (formatFilter !== "all" && deck.formatSize !== formatFilter) return false;
      if (variantFilter !== "all" && deck.variant !== variantFilter) return false;
      return matchesSearch(deck, normalizedQuery);
    });
  }, [formatFilter, query, variantFilter]);

  const groups = useMemo(() => {
    const byPair = new Map<string, ClassicDuelDeck[]>();
    for (const deck of visibleDecks) {
      const current = byPair.get(deck.pairId) ?? [];
      current.push(deck);
      byPair.set(deck.pairId, current);
    }
    return Array.from(byPair.entries());
  }, [visibleDecks]);

  useEffect(() => {
    const deckId = window.location.hash.slice(1);
    if (deckId) document.getElementById(deckId)?.scrollIntoView({ block: "start" });
  }, []);

  const fortyCardCount = CLASSIC_DUEL_DECKS.filter((deck) => deck.formatSize === 40).length;
  const sixtyCardCount = CLASSIC_DUEL_DECKS.filter((deck) => deck.formatSize === 60).length;

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-7 sm:px-8 sm:py-10">
      <header className="border-2 border-border bg-card p-5 sm:p-8">
        <Link
          href="/battle-box"
          className="inline-flex min-h-10 items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-primary underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Battle Box
        </Link>
        <div className="mt-5 flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="font-mono text-xs font-black uppercase tracking-[0.2em] text-primary">
              Classic Duel Deck Library
            </p>
            <h1 className="mt-2 text-4xl font-black leading-tight tracking-tight sm:text-6xl">
              Classic Duel Boxes
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground sm:text-base">
              Browse {CLASSIC_DUEL_DECKS.length} Scryfall-verified, non-Commander duel lists: {fortyCardCount} 40-card decks and {sixtyCardCount} 60-card decks. Compare paired themes, strategies, card counts, and validation notes.
            </p>
          </div>
          <div className="flex items-center gap-2 border border-emerald-700/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Static, read-only lists
          </div>
        </div>
        <p className="mt-4 max-w-4xl border-l-2 border-primary pl-3 text-xs leading-5 text-muted-foreground">
          This companion browser does not load collection scans, infer ownership, or populate trade and bulk-pull queues. Sealed C17 Dragons and Vampires remain outside those workflows.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/battle-box"
            className="inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-4 py-2 font-mono text-xs font-black uppercase text-primary-foreground hover:opacity-90"
          >
            Open the unified Battle Box <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section aria-label="Filter classic duel decks" className="border-2 border-border bg-card p-4 sm:p-6">
        <label htmlFor="classic-duel-search" className="block text-xs font-bold uppercase tracking-wider">
          Search decks and cards
        </label>
        <div className="mt-2 flex flex-wrap gap-3">
          <div className="relative min-w-[min(100%,18rem)] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              id="classic-duel-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name, theme, card, or strategy"
              className="min-h-11 w-full border border-border bg-background pl-10 pr-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <div role="group" aria-label="Filter by deck size" className="flex flex-wrap gap-2">
            {(["all", 40, 60] as const).map((format) => (
              <button
                key={format}
                type="button"
                aria-pressed={formatFilter === format}
                onClick={() => setFormatFilter(format)}
                className={`min-h-11 border px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider ${formatFilter === format ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary"}`}
              >
                {format === "all" ? "All sizes" : `${format} cards`}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Filter by variant" className="flex flex-wrap gap-2">
            {(["all", "standard", "budget"] as const).map((variant) => (
              <button
                key={variant}
                type="button"
                aria-pressed={variantFilter === variant}
                onClick={() => setVariantFilter(variant)}
                className={`min-h-11 border px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider ${variantFilter === variant ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary"}`}
              >
                {variant === "all" ? "All variants" : variant}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground" role="status" aria-live="polite">
          Showing {visibleDecks.length} of {CLASSIC_DUEL_DECKS.length} decks
        </p>
      </section>

      <div className="space-y-8">
        {groups.map(([pairId, decks]) => (
          <section key={pairId} aria-labelledby={`classic-pair-${pairId}`}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-border pb-2">
              <h2 id={`classic-pair-${pairId}`} className="text-xl font-black sm:text-2xl">
                {formatPairTitle(pairId)}
              </h2>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {decks.length} {decks.length === 1 ? "deck" : "decks"}
              </span>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              {decks.map((deck) => (
                <article key={deck.id} id={deck.id} className="scroll-mt-6 border-2 border-border bg-card p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-black leading-tight">{deck.name}</h3>
                      <p className="mt-1 font-mono text-xs font-bold text-primary">
                        {deck.formatSize} cards · {deck.colorIdentity || "Colorless"} · {deck.variant}
                      </p>
                    </div>
                    <a
                      href={deck.sourceDocUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-9 items-center gap-1 border border-border px-2 py-1 text-[10px] font-bold uppercase tracking-wider hover:border-primary"
                      aria-label={`Open source: ${deck.sourceDocTitle}`}
                    >
                      Source <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">{deck.strategy}</p>
                  <details className="mt-4 border-t border-border pt-3">
                    <summary className="min-h-9 cursor-pointer font-mono text-xs font-black uppercase tracking-wider">
                      View card list ({deck.formatSize})
                    </summary>
                    <ul className="mt-2 divide-y divide-border text-sm">
                      {deck.cards.map((card, index) => (
                        <li key={`${card.name}-${index}`} className="flex justify-between gap-4 py-1.5">
                          <span>{card.name}<span className="ml-2 text-[10px] uppercase text-muted-foreground">{card.cardType}</span></span>
                          <span className="shrink-0 font-mono font-bold">{card.count}×</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                  {deck.validationNotes.length > 0 && (
                    <details className="mt-3 border-t border-border pt-3 text-xs">
                      <summary className="min-h-8 cursor-pointer font-bold">Validation notes ({deck.validationNotes.length})</summary>
                      <ul className="mt-2 list-disc space-y-1 pl-5 leading-5 text-muted-foreground">
                        {deck.validationNotes.map((note) => <li key={note}>{note}</li>)}
                      </ul>
                    </details>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}
        {visibleDecks.length === 0 && (
          <p className="border border-border bg-card p-6 text-sm text-muted-foreground">
            No decks match those filters. Try another search or reset the filters.
          </p>
        )}
      </div>
    </main>
  );
}
