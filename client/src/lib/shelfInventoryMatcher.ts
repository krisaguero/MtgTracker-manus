export interface OwnedDeckMatch {
  owned: number;
  total: number;
}

export interface UnmatchedCardEntry {
  name: string;
  quantity: number;
}

export function computeOwnedDeckCount(
  cards: Array<{ name: string; quantity?: number }>,
  ownedMap: Map<string, number> | null
): OwnedDeckMatch | null {
  if (!ownedMap || ownedMap.size === 0 || cards.length === 0) return null;
  const remaining = new Map(ownedMap);
  let owned = 0;
  let total = 0;
  for (const card of cards) {
    const qty = Math.max(1, Number(card.quantity ?? 1) || 1);
    total += qty;
    const key = card.name.trim().toLowerCase();
    const avail = remaining.get(key) ?? 0;
    if (avail > 0) {
      const used = Math.min(qty, avail);
      owned += used;
      remaining.set(key, avail - used);
    }
  }
  return total > 0 ? { owned, total } : null;
}

export function computeUnmatchedCards(
  cards: Array<{ name: string; quantity?: number }>,
  ownedMap: Map<string, number> | null
): UnmatchedCardEntry[] {
  if (!cards || cards.length === 0) return [];
  const remaining = ownedMap ? new Map(ownedMap) : null;
  const unmatchedByKey = new Map<string, UnmatchedCardEntry>();

  for (const card of cards) {
    const qty = Math.max(1, Number(card.quantity ?? 1) || 1);
    const trimmedName = card.name.trim();
    if (!trimmedName) continue;
    const key = trimmedName.toLowerCase();
    let need = qty;
    if (remaining) {
      const avail = remaining.get(key) ?? 0;
      if (avail > 0) {
        const used = Math.min(qty, avail);
        need = qty - used;
        remaining.set(key, avail - used);
      }
    }
    if (need > 0) {
      const existing = unmatchedByKey.get(key);
      if (existing) {
        existing.quantity += need;
      } else {
        unmatchedByKey.set(key, { name: trimmedName, quantity: need });
      }
    }
  }

  return Array.from(unmatchedByKey.values());
}

export function formatTcgplayerMassEntry(
  unmatchedCards: Array<{ name: string; quantity?: number }>
): string {
  return unmatchedCards
    .filter((c) => c.name.trim().length > 0 && (Number(c.quantity ?? 1) || 0) > 0)
    .map(
      (c) =>
        `${Math.max(1, Math.floor(Number(c.quantity ?? 1) || 1))} ${c.name.trim()}`
    )
    .join("\n");
}
