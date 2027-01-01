import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { commanderDecklists } from "@/data/commanderDecklists";
import type { RawCommanderDeck } from "@/data/commanderDecklistsData";
import {
  loadOwnedPrecons,
  OWNED_PRECONS_CHANGED_EVENT,
  type OwnedPreconEntry,
} from "@/lib/preconInventory";
import {
  projectShelfOwnedPrecons,
  type ShelfOwnedPreconProjection,
} from "@/lib/shelfOwnedPrecons";

export interface ShelfOwnedPreconsProps {
  /** Override for deterministic embedding and tests; defaults to browser-local markers. */
  ownedPrecons?: OwnedPreconEntry[];
  /** Override the public catalog; defaults to the existing public commander archive. */
  publicDecklists?: RawCommanderDeck[];
  checklistHref?: string;
}

function markerLabel(entry: ShelfOwnedPreconProjection): string {
  if (entry.matchStatus === "matched") return "Public decklist matched";
  if (entry.matchStatus === "ambiguous")
    return "Contents withheld: public match is ambiguous";
  return "Contents unavailable: no matching public decklist";
}

function cardTotal(cards: ShelfOwnedPreconProjection["cards"]): number {
  return cards.reduce((total, card) => total + Math.max(0, card.count), 0);
}

function OwnedRow({
  projection,
  checklistHref,
}: {
  projection: ShelfOwnedPreconProjection;
  checklistHref: string;
}) {
  const { entry } = projection;
  const label = entry.setName || entry.setCode || "Unknown release";
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 border border-border bg-background p-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">
          {entry.setName || entry.deckSlug}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {label} · {projection.declaredUnits} declared unit
          {projection.declaredUnits === 1 ? "" : "s"}
        </p>
        <p className="mt-1 text-[11px] text-muted-foreground">
          {markerLabel(projection)}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2 text-xs">
        {projection.matchedDeck && (
          <a
            href={
              projection.publicDecklistHref ||
              projection.matchedDeck.source_url ||
              "/commander"
            }
            target="_blank"
            rel="noreferrer"
            className="border border-border px-2.5 py-1.5 font-semibold text-primary hover:border-primary"
          >
            Open public decklist
          </a>
        )}
        <Link
          href={checklistHref}
          className="border border-border px-2.5 py-1.5 font-semibold text-primary hover:border-primary"
        >
          Open checklist
        </Link>
      </div>
    </li>
  );
}

function ContentsLane({
  projection,
}: {
  projection: ShelfOwnedPreconProjection;
}) {
  const deck = projection.matchedDeck;
  if (!deck || projection.matchStatus !== "matched") return null;
  const total = cardTotal(projection.cards);
  return (
    <details className="border border-cyan-500/50 bg-cyan-500/5 p-4">
      <summary className="cursor-pointer text-sm font-semibold text-cyan-800 dark:text-cyan-200">
        PRECONS ON YOUR SHELF · {deck.name} · {total} indexed cards per
        unit
      </summary>
      <div className="mt-3 space-y-3 border-t border-cyan-500/30 pt-3">
        <p className="text-xs leading-5 text-muted-foreground">
          Public decklist projection only. {projection.declaredUnits} unit
          {projection.declaredUnits === 1 ? "" : "s"} marked in this browser;
          cards are shown per declared unit and are not added to scanned counts,
          trade availability, or the signed-in shelf. This does not claim the
          contents are still intact.
        </p>
        <ul className="grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2 lg:grid-cols-3">
          {projection.cards.map(card => (
            <li
              key={`${card.name}-${card.number}`}
              className="flex justify-between gap-2"
            >
              <span className="truncate">{card.name}</span>
              <span className="shrink-0 font-mono text-muted-foreground">
                {card.count}×
              </span>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

export function ShelfOwnedPrecons({
  ownedPrecons,
  publicDecklists = commanderDecklists,
  checklistHref = "/precons",
}: ShelfOwnedPreconsProps) {
  const [localMarkers, setLocalMarkers] = useState<OwnedPreconEntry[]>(() =>
    loadOwnedPrecons()
  );
  const controlled = ownedPrecons !== undefined;

  useEffect(() => {
    if (controlled) return;
    const refresh = () => setLocalMarkers(loadOwnedPrecons());
    window.addEventListener("storage", refresh);
    window.addEventListener(OWNED_PRECONS_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(OWNED_PRECONS_CHANGED_EVENT, refresh);
    };
  }, [controlled]);

  const projection = useMemo(
    () =>
      projectShelfOwnedPrecons(ownedPrecons ?? localMarkers, publicDecklists),
    [ownedPrecons, localMarkers, publicDecklists]
  );

  if (projection.ownedMarkerCount === 0) {
    return (
      <section
        className="rounded-lg border border-border bg-card p-5"
        aria-labelledby="shelf-owned-precons-heading"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2
              id="shelf-owned-precons-heading"
              className="text-base font-semibold"
            >
              Owned precons
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              No browser-local precon markers are checked yet.
            </p>
          </div>
          <Link
            href={checklistHref}
            className="border border-border px-3 py-2 text-xs font-semibold text-primary hover:border-primary"
          >
            Open precon checklist →
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section
      className="rounded-lg border border-border bg-card p-5 space-y-4"
      aria-labelledby="shelf-owned-precons-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="shelf-owned-precons-heading"
            className="text-base font-semibold"
          >
            Owned precons · {projection.ownedMarkerCount}
          </h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Browser-local checklist markers only; separate from the signed-in
            shelf. They are not transmitted, published, or synced between users.
          </p>
        </div>
        <Link
          href={checklistHref}
          className="border border-border px-3 py-2 text-xs font-semibold text-primary hover:border-primary"
        >
          Open precon checklist →
        </Link>
      </div>
      <ul className="space-y-2">
        {projection.entries.map(entry => (
          <OwnedRow
            key={`${entry.entry.deckSlug}-${entry.entry.setCode}`}
            projection={entry}
            checklistHref={checklistHref}
          />
        ))}
      </ul>
      {projection.matchedContentsCount > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-800 dark:text-cyan-200">
            PRECONS ON YOUR SHELF
          </h3>
          <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
            Checked off by you—edit or swap cards anytime.
          </p>
          {projection.entries.map(entry => (
            <ContentsLane
              key={`contents-${entry.entry.deckSlug}-${entry.entry.setCode}`}
              projection={entry}
            />
          ))}
        </div>
      )}
      {projection.missingOrAmbiguousCount > 0 && (
        <p className="text-xs text-amber-700 dark:text-amber-300">
          {projection.missingOrAmbiguousCount} marker
          {projection.missingOrAmbiguousCount === 1 ? "" : "s"} has no reliable
          unique public decklist match, so contents remain hidden.
        </p>
      )}
    </section>
  );
}

export default ShelfOwnedPrecons;
