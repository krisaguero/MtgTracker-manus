import { buildUnifiedBattleBox, type UnifiedDeckCard } from "@/lib/unifiedBattleBox";

export interface ShelfDeckOption {
  id: string;
  title: string;
  cards: UnifiedDeckCard[];
  sourceLabel?: string;
}

export type ShelfDeckCatalog = ShelfDeckOption[];
export type ShelfOwnedMap = Map<string, number> | null;

export interface ShelfDeckCardNeed {
  name: string;
  quantity: number;
}

export interface ShelfCardAllocation {
  key: string;
  name: string;
  deckANeed: number;
  deckAOwned: number;
  deckBNeed: number;
  deckBOwned: number;
  totalNeed: number;
  confirmedOwned: number;
  remaining: number;
  remainingUnknown: number;
}

export interface ShelfDeckCoverage {
  required: number;
  owned: number;
  unknown: number;
  coveragePercent: number | null;
}

export interface ShelfDeckPlan {
  deckA: ShelfDeckCoverage;
  deckB: ShelfDeckCoverage;
  cards: ShelfCardAllocation[];
  ownershipKnown: boolean;
}

/** Case/whitespace-insensitive key used for both decklists and name-only ownership maps. */
export function normalizeShelfCardName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function positiveQuantity(quantity: number): number {
  return Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 0;
}

function aggregateDeckCards(cards: readonly UnifiedDeckCard[]): Map<string, ShelfDeckCardNeed> {
  const aggregated = new Map<string, ShelfDeckCardNeed>();
  for (const card of cards) {
    const quantity = positiveQuantity(card.quantity);
    const key = normalizeShelfCardName(card.name);
    if (!key || quantity === 0) continue;
    const existing = aggregated.get(key);
    if (existing) existing.quantity += quantity;
    else aggregated.set(key, { name: card.name.trim().replace(/\s+/g, " "), quantity });
  }
  return aggregated;
}

/**
 * Allocates copies to deck A before deck B. A null map means the collection was
 * not scanned/available: no copies are confirmed owned, and all needs remain unknown.
 */
export function calculateShelfDeckPlan(
  deckA: Pick<ShelfDeckOption, "cards">,
  deckB: Pick<ShelfDeckOption, "cards">,
  ownedMap: ShelfOwnedMap,
): ShelfDeckPlan {
  const a = aggregateDeckCards(deckA.cards);
  const b = aggregateDeckCards(deckB.cards);
  const keys = new Set([...Array.from(a.keys()), ...Array.from(b.keys())]);
  const cards: ShelfCardAllocation[] = [];
  const normalizedOwned = new Map<string, number>();
  for (const [name, quantity] of Array.from(ownedMap ?? [])) {
    const key = normalizeShelfCardName(name);
    normalizedOwned.set(key, (normalizedOwned.get(key) ?? 0) + positiveQuantity(quantity));
  }

  for (const key of Array.from(keys)) {
    const aNeed = a.get(key)?.quantity ?? 0;
    const bNeed = b.get(key)?.quantity ?? 0;
    const totalNeed = aNeed + bNeed;
    const confirmedOwned = Math.min(totalNeed, normalizedOwned.get(key) ?? 0);
    const deckAOwned = Math.min(aNeed, confirmedOwned);
    const deckBOwned = Math.min(bNeed, Math.max(0, confirmedOwned - deckAOwned));
    const name = a.get(key)?.name ?? b.get(key)!.name;
    cards.push({
      key,
      name,
      deckANeed: aNeed,
      deckAOwned,
      deckBNeed: bNeed,
      deckBOwned,
      totalNeed,
      confirmedOwned,
      remaining: ownedMap === null ? 0 : totalNeed - confirmedOwned,
      remainingUnknown: totalNeed - confirmedOwned,
    });
  }

  const sum = (selector: (card: ShelfCardAllocation) => number) => cards.reduce((total, card) => total + selector(card), 0);
  const coverageA: ShelfDeckCoverage = {
    required: sum((card) => card.deckANeed),
    owned: sum((card) => card.deckAOwned),
    unknown: sum((card) => card.deckANeed - card.deckAOwned),
    coveragePercent: ownedMap === null ? null : coverage(sum((card) => card.deckANeed), sum((card) => card.deckAOwned)),
  };
  const coverageB: ShelfDeckCoverage = {
    required: sum((card) => card.deckBNeed),
    owned: sum((card) => card.deckBOwned),
    unknown: sum((card) => card.deckBNeed - card.deckBOwned),
    coveragePercent: ownedMap === null ? null : coverage(sum((card) => card.deckBNeed), sum((card) => card.deckBOwned)),
  };

  return { deckA: coverageA, deckB: coverageB, cards, ownershipKnown: ownedMap !== null };
}

function coverage(required: number, owned: number): number {
  return required === 0 ? 100 : Math.round((owned / required) * 100);
}

export function defaultShelfDeckCatalog(): ShelfDeckCatalog {
  return buildUnifiedBattleBox(null).defaultAll;
}

const DECKLIST_HEADERS = /^(?:commanders?|main\s?board|side\s?board|maybeboard|companion|deck|cards)(?:\s*\(?\d+\)?)?\s*:?$/i;

/** Parses manually authored current-deck text for in-browser comparisons only. */
export function parseShelfDecklist(text: string): UnifiedDeckCard[] {
  if (typeof text !== "string") return [];
  const cards: UnifiedDeckCard[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("//") || line.startsWith("#") || DECKLIST_HEADERS.test(line)) continue;
    const match = line.match(/^(\d+)\s*[xX×]?\s+(.+)$/);
    const quantity = match ? positiveQuantity(Number(match[1])) : 1;
    let name = (match ? match[2] : line).trim().replace(/^["']|["']$/g, "");
    name = name.replace(/\s+\([^)]+\)\s+\S+(?:\s+\*F\*)?$/i, "").trim();
    if (!name || quantity < 1 || /^\d/.test(name)) continue;
    cards.push({ name, quantity, role: "spell" });
  }
  return cards;
}

export function findShelfDeck(catalog: ShelfDeckCatalog, id: string): ShelfDeckOption | undefined {
  return catalog.find((deck) => deck.id === id);
}
