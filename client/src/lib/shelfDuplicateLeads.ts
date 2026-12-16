import { normalizeShelfCardName } from '@/lib/shelfDeckPlanner';

/** Names and quantities only; a lead does not imply availability or a trade. */
export function unmatchedNameCounts(cards: ReadonlyArray<{ name: string; quantity: number }>): Map<string, number> {
  const result = new Map<string, number>();
  for (const card of cards) {
    const key = normalizeShelfCardName(card.name);
    const count = Number.isFinite(card.quantity) ? Math.max(0, Math.floor(card.quantity)) : 0;
    if (key && count) result.set(key, (result.get(key) ?? 0) + count);
  }
  return result;
}

export function duplicateLeadCount(cardName: string, unmatched: ReadonlyMap<string, number>): number {
  return unmatched.get(normalizeShelfCardName(cardName)) ?? 0;
}
