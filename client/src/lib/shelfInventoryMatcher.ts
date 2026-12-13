export const SHELF_INVENTORY_KEY = "mtgtracker-inventory-summary";

export interface ShelfInventoryRow {
  name: string;
  setCode?: string;
  finish?: string;
  quantity?: number;
}

export interface OwnedDeckMatch {
  owned: number;
  total: number;
}

export interface MissingCardEntry {
  name: string;
  quantity: number;
}

export function loadShelfOwnedMap(): Map<string, number> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SHELF_INVENTORY_KEY);
    if (!raw) return null;
    const rows = JSON.parse(raw) as ShelfInventoryRow[];
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const map = new Map<string, number>();
    for (const row of rows) {
      const key = String(row?.name ?? "").trim().toLowerCase();
      if (!key) continue;
      const qty = Math.max(1, Number(row?.quantity ?? 1) || 1);
      map.set(key, (map.get(key) ?? 0) + qty);
    }
    return map.size > 0 ? map : null;
  } catch {
    return null;
  }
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

export function computeMissingCards(
  cards: Array<{ name: string; quantity?: number }>,
  ownedMap: Map<string, number> | null
): MissingCardEntry[] {
  if (!cards || cards.length === 0) return [];
  const remaining = ownedMap ? new Map(ownedMap) : null;
  const missingByKey = new Map<string, MissingCardEntry>();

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
      const existing = missingByKey.get(key);
      if (existing) {
        existing.quantity += need;
      } else {
        missingByKey.set(key, { name: trimmedName, quantity: need });
      }
    }
  }

  return Array.from(missingByKey.values());
}

export function formatTcgplayerMassEntry(
  missingCards: Array<{ name: string; quantity?: number }>
): string {
  return missingCards
    .filter((c) => c.name.trim().length > 0 && (Number(c.quantity ?? 1) || 0) > 0)
    .map(
      (c) =>
        `${Math.max(1, Math.floor(Number(c.quantity ?? 1) || 1))} ${c.name.trim()}`
    )
    .join("\n");
}
