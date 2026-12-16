import type {
  RawCommanderDeck,
  RawDeckCard,
} from "@/data/commanderDecklistsData";
import type { OwnedPreconEntry } from "@/lib/preconInventory";

export type OwnedPreconMatchStatus = "matched" | "missing" | "ambiguous";

export interface ShelfOwnedPreconProjection {
  entry: OwnedPreconEntry;
  declaredUnits: number;
  matchStatus: OwnedPreconMatchStatus;
  matchedDeck?: RawCommanderDeck;
  cards: RawDeckCard[];
  publicDecklistHref?: string;
}

export interface ShelfOwnedPreconSummary {
  entries: ShelfOwnedPreconProjection[];
  ownedMarkerCount: number;
  matchedContentsCount: number;
  missingOrAmbiguousCount: number;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function normalized(value: string): string {
  return value.trim().toLowerCase();
}

function declaredUnits(entry: OwnedPreconEntry): number {
  return Number.isInteger(entry.quantity) && (entry.quantity ?? 0) > 0
    ? entry.quantity!
    : 1;
}

/**
 * Projects browser-local precon markers onto public decklists.
 *
 * Contents are exposed only when exactly one public decklist has both the
 * marker's slugified name and set code. This is deliberately not a card
 * inventory calculation: it never multiplies, sums, or merges cards into a
 * scanned shelf or trade availability.
 */
export function projectShelfOwnedPrecons(
  ownedPrecons: OwnedPreconEntry[],
  publicDecklists: RawCommanderDeck[]
): ShelfOwnedPreconSummary {
  const entries = ownedPrecons.map((entry): ShelfOwnedPreconProjection => {
    const slug = normalized(entry.deckSlug);
    const setCode = normalized(entry.setCode);
    const matches = publicDecklists.filter(
      deck =>
        slugify(deck.name) === slug && normalized(deck.set_code) === setCode
    );

    if (matches.length === 1) {
      const matchedDeck = matches[0]!;
      return {
        entry,
        declaredUnits: declaredUnits(entry),
        matchStatus: "matched",
        matchedDeck,
        cards: matchedDeck.cards,
        publicDecklistHref: matchedDeck.source_url,
      };
    }

    return {
      entry,
      declaredUnits: declaredUnits(entry),
      matchStatus: matches.length === 0 ? "missing" : "ambiguous",
      cards: [],
    };
  });

  return {
    entries,
    ownedMarkerCount: entries.length,
    matchedContentsCount: entries.filter(
      entry => entry.matchStatus === "matched"
    ).length,
    missingOrAmbiguousCount: entries.filter(
      entry => entry.matchStatus !== "matched"
    ).length,
  };
}
