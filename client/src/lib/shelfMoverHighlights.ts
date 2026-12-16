import type { OwnedCard } from '@/lib/manaboxParser';

export interface ShelfMoverObservation {
  name: string;
  setCode: string;
  collectorNumber: string;
  currentUsd: number;
  percentChange: number;
  reason: string;
  lastUpdated: string;
  category: string;
  rank: number;
}

export interface ShelfMoverSnapshot {
  generatedAt?: string;
  categories?: Array<{
    label?: string;
    items?: Array<Partial<ShelfMoverObservation>>;
  }>;
}

export interface PrivateMoverHighlight extends ShelfMoverObservation {
  ownedCopies: number;
  printMatch: 'set' | 'name-only';
}

function normalized(value: unknown): string {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').toLocaleLowerCase() : '';
}

function validObservation(
  value: Partial<ShelfMoverObservation>,
  category: string,
): value is Partial<ShelfMoverObservation> & Pick<ShelfMoverObservation, 'name' | 'setCode' | 'currentUsd' | 'percentChange'> {
  return typeof value.name === 'string' && Boolean(value.name.trim())
    && typeof value.setCode === 'string' && Boolean(value.setCode.trim())
    && Number.isFinite(value.currentUsd) && Number(value.currentUsd) > 0
    && Number.isFinite(value.percentChange)
    && Boolean(category);
}

function moverKey(mover: Partial<ShelfMoverObservation>): string {
  return [normalized(mover.name), normalized(mover.setCode), normalized(mover.collectorNumber)].join('::');
}

/**
 * Matches source-dated public mover rows to a private inventory in memory only.
 * Exact set/collector metadata wins; a name-only inventory row is labeled as
 * uncertain. Rows with conflicting printing metadata never match by name alone.
 */
export function findPrivateMoverHighlights(
  snapshot: ShelfMoverSnapshot,
  inventory: readonly OwnedCard[] | null,
  limit = 8,
): PrivateMoverHighlight[] {
  if (!inventory?.length || !Array.isArray(snapshot.categories)) return [];

  const byName = new Map<string, OwnedCard[]>();
  for (const card of inventory) {
    const key = normalized(card.name);
    const quantity = Number.isSafeInteger(card.quantity) && card.quantity > 0 ? card.quantity : 0;
    if (!key || !quantity || card.proxy) continue;
    byName.set(key, [...(byName.get(key) ?? []), card]);
  }

  const unique = new Map<string, ShelfMoverObservation>();
  for (const group of snapshot.categories) {
    const category = typeof group.label === 'string' ? group.label : '';
    for (const raw of Array.isArray(group.items) ? group.items : []) {
      if (!validObservation(raw, category)) continue;
      const row: ShelfMoverObservation = {
        name: raw.name.trim(),
        setCode: raw.setCode.trim(),
        collectorNumber: typeof raw.collectorNumber === 'string' ? raw.collectorNumber.trim() : '',
        currentUsd: Number(raw.currentUsd),
        percentChange: Number(raw.percentChange),
        reason: typeof raw.reason === 'string' ? raw.reason : 'Source-dated market observation.',
        lastUpdated: typeof raw.lastUpdated === 'string' ? raw.lastUpdated : (snapshot.generatedAt ?? ''),
        category,
        rank: Number.isFinite(raw.rank) ? Number(raw.rank) : Number.MAX_SAFE_INTEGER,
      };
      const key = moverKey(row);
      const existing = unique.get(key);
      if (!existing || Math.abs(row.percentChange) > Math.abs(existing.percentChange)) unique.set(key, row);
    }
  }

  const matches: PrivateMoverHighlight[] = [];
  for (const mover of Array.from(unique.values())) {
    const candidates = byName.get(normalized(mover.name)) ?? [];
    const setCode = normalized(mover.setCode);
    const collectorNumber = normalized(mover.collectorNumber);
    const setMatches = candidates.filter((card) => {
      if (normalized(card.setCode) !== setCode) return false;
      return !collectorNumber || !normalized(card.collectorNumber) || normalized(card.collectorNumber) === collectorNumber;
    });
    if (setMatches.length) {
      matches.push({ ...mover, ownedCopies: setMatches.reduce((sum, card) => sum + card.quantity, 0), printMatch: 'set' });
      continue;
    }
    const nameOnlyMatches = candidates.filter((card) => !normalized(card.setCode) && !normalized(card.collectorNumber));
    if (nameOnlyMatches.length) {
      matches.push({ ...mover, ownedCopies: nameOnlyMatches.reduce((sum, card) => sum + card.quantity, 0), printMatch: 'name-only' });
    }
  }

  const safeLimit = Number.isFinite(limit) ? Math.max(0, Math.min(25, Math.floor(limit))) : 8;
  return matches
    .sort((a, b) => Math.abs(b.percentChange) - Math.abs(a.percentChange) || a.rank - b.rank || a.name.localeCompare(b.name))
    .slice(0, safeLimit);
}
