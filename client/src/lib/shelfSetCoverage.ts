import type { OwnedCard } from '@/lib/manaboxParser';
import type { ScryfallPrint } from '@/lib/setCollectionDirectory';

export interface ShelfSetCoverage {
  totalPrints: number;
  ownedPrints: number;
  unknownPrints: number;
  percentage: number;
  matchedSnapshotEntries: number;
  scanUnmatchedEntries: number;
  incompleteMetadataEntries: number;
}

function key(setCode: unknown, collectorNumber: unknown): string | null {
  if (typeof setCode !== 'string' || typeof collectorNumber !== 'string') return null;
  const set = setCode.trim().toLowerCase();
  const number = collectorNumber.trim().toLowerCase();
  return set && number ? `${set}\u0000${number}` : null;
}

function quantity(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

/**
 * Calculates coverage entirely in memory. A snapshot row is reliable only when
 * it has both exact set code and collector number; names and Scryfall IDs are
 * intentionally not used as fallback identity signals.
 */
export function calculateShelfSetCoverage(
  setCode: string,
  prints: ScryfallPrint[],
  cards: OwnedCard[],
): ShelfSetCoverage {
  const normalizedSet = setCode.trim().toLowerCase();
  const catalogKeys = new Set<string>();
  const uniquePrintIds = new Set<string>();

  for (const print of prints) {
    const id = typeof print?.id === 'string' ? print.id.trim().toLowerCase() : '';
    if (!id || uniquePrintIds.has(id)) continue;
    const printKey = key(print.set, print.collector_number);
    if (!printKey || !printKey.startsWith(`${normalizedSet}\u0000`)) continue;
    uniquePrintIds.add(id);
    catalogKeys.add(printKey);
  }

  if (catalogKeys.size === 0) {
    return { totalPrints: 0, ownedPrints: 0, unknownPrints: 0, percentage: 0, matchedSnapshotEntries: 0, scanUnmatchedEntries: 0, incompleteMetadataEntries: 0 };
  }

  const ownedKeys = new Set<string>();
  let scanUnmatchedEntries = 0;
  let incompleteMetadataEntries = 0;
  for (const card of cards) {
    if (card.proxy) continue;
    const printKey = key(card.setCode, card.collectorNumber);
    if (!printKey) {
      incompleteMetadataEntries += quantity(card.quantity) > 0 ? 1 : 0;
      continue;
    }
    if (!printKey.startsWith(`${normalizedSet}\u0000`)) continue;
    if (!catalogKeys.has(printKey)) {
      scanUnmatchedEntries += quantity(card.quantity) > 0 ? 1 : 0;
      continue;
    }
    if (quantity(card.quantity) > 0) ownedKeys.add(printKey);
  }

  const totalPrints = catalogKeys.size;
  const ownedPrints = Array.from(ownedKeys).filter((printKey) => catalogKeys.has(printKey)).length;
  return {
    totalPrints,
    ownedPrints,
    unknownPrints: Math.max(0, totalPrints - ownedPrints),
    percentage: totalPrints > 0 ? Math.round((ownedPrints / totalPrints) * 100) : 0,
    matchedSnapshotEntries: ownedPrints,
    scanUnmatchedEntries,
    incompleteMetadataEntries,
  };
}
