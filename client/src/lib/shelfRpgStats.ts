import type { OwnedPreconEntry } from "@/lib/preconInventory";

export const RPG_ARCHETYPES = [
  "Mardu",
  "Abzan",
  "Jeskai",
  "Sultai",
  "Temur",
  "Esper",
  "Grixis",
  "Jund",
  "Naya",
  "Bant",
  "Five-Color",
] as const;

export type RpgArchetype = (typeof RPG_ARCHETYPES)[number];

export interface PreconColorIdentityRecord {
  category: string;
}

export interface ShelfPreconAchievements {
  total: number;
  mardu: number;
  abzan: number;
}

export interface ShelfCollectionStats {
  totalCopies: number;
  uniqueNames: number;
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function units(entry: OwnedPreconEntry): number {
  return Number.isInteger(entry.quantity) && (entry.quantity ?? 0) > 0
    ? entry.quantity!
    : 1;
}

/** Summarize only the browser-local owned-precon checklist, never scan rows. */
export function summarizeOwnedPreconAchievements(
  entries: OwnedPreconEntry[],
  records: Record<string, PreconColorIdentityRecord>,
): ShelfPreconAchievements {
  let total = 0;
  let mardu = 0;
  let abzan = 0;

  for (const entry of entries) {
    const count = units(entry);
    total += count;
    const key = `${slugify(entry.deckSlug)}-${entry.setCode.trim().toLowerCase()}`;
    const category = records[key]?.category;
    if (category === "TRI-WBR") mardu += count;
    if (category === "TRI-WBG") abzan += count;
  }

  return { total, mardu, abzan };
}

export function isRpgArchetype(value: unknown): value is RpgArchetype {
  return typeof value === "string" && (RPG_ARCHETYPES as readonly string[]).includes(value);
}

export function isNonNegativeInteger(value: unknown): value is number {
  return Number.isInteger(value) && typeof value === "number" && value >= 0;
}

export function collectionLevel(totalPreconUnits: number, currentDecks: number): number {
  const units = Math.max(0, Math.floor(totalPreconUnits));
  const decks = Math.max(0, Math.floor(currentDecks));
  return 1 + Math.floor((units + decks) / 3);
}
