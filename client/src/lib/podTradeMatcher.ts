// Browser-local, privacy-first pod trade matching helpers.
// These helpers operate only on caller-provided, RLS-scoped summaries.
// They never load or expose full inventories, costs, scans, or member names.

export interface OwnershipInput {
  memberId: string;
  cardName: string;
  ownedQty: number;
  reservedInDecksQty: number;
  colorIdentity?: string;
  manaValue?: number;
  speed?: string;
  oracleTags?: string[];
}

export interface WishlistInput {
  memberId: string;
  cardName: string;
  quantity?: number;
  colorIdentity?: string;
  manaValue?: number;
  speed?: string;
  oracleTags?: string[];
}

export interface SpareCard extends OwnershipInput {
  availableQty: number;
}

export interface DirectMatch {
  cardName: string;
  fromMemberId: string;
  toMemberId: string;
  quantity: number;
}

export interface MutualSwap {
  memberAId: string;
  memberBId: string;
  aGivesCard: string;
  bGivesCard: string;
}

export interface FunctionalAlternative {
  wantedCard: string;
  wantedByMemberId: string;
  alternativeCard: string;
  spareOwnerMemberId: string;
  sharedTags: string[];
  colorIdentity: string;
  comparisonNote: string;
}

export function availableQty(ownedQty: number, reservedInDecksQty: number): number {
  const owned = Number.isFinite(ownedQty) ? ownedQty : 0;
  const reserved = Number.isFinite(reservedInDecksQty) ? reservedInDecksQty : 0;
  return Math.max(0, owned - reserved);
}

export function buildSpares(rows: OwnershipInput[]): SpareCard[] {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => ({
      ...row,
      ownedQty: Math.max(0, Number(row?.ownedQty) || 0),
      reservedInDecksQty: Math.max(0, Number(row?.reservedInDecksQty) || 0),
      availableQty: availableQty(row?.ownedQty ?? 0, row?.reservedInDecksQty ?? 0),
    }))
    .filter((row) => row.availableQty > 0);
}

function normalizeName(value: string): string {
  return String(value ?? '').trim().toLowerCase();
}

function normalizeTags(tags?: string[]): string[] {
  return Array.isArray(tags) ? tags.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean) : [];
}

export function findDirectMatches(spares: SpareCard[], wishlists: WishlistInput[]): DirectMatch[] {
  const spareList = Array.isArray(spares) ? spares : [];
  const wishlistList = Array.isArray(wishlists) ? wishlists : [];
  const matches: DirectMatch[] = [];
  for (const wish of wishlistList) {
    const wanted = normalizeName(wish?.cardName);
    if (!wanted) continue;
    const requested = Math.max(1, Number(wish?.quantity) || 1);
    for (const spare of spareList) {
      if (spare.memberId === wish.memberId) continue;
      if (normalizeName(spare.cardName) !== wanted) continue;
      if (spare.availableQty <= 0) continue;
      matches.push({
        cardName: spare.cardName,
        fromMemberId: spare.memberId,
        toMemberId: wish.memberId,
        quantity: Math.min(spare.availableQty, requested),
      });
    }
  }
  return matches;
}

export function findMutualSwaps(spares: SpareCard[], wishlists: WishlistInput[]): MutualSwap[] {
  const direct = findDirectMatches(spares, wishlists);
  const swaps: MutualSwap[] = [];
  const seen = new Set<string>();
  for (const first of direct) {
    const reverse = direct.find(
      (match) =>
        match.fromMemberId === first.toMemberId &&
        match.toMemberId === first.fromMemberId &&
        normalizeName(match.cardName) !== normalizeName(first.cardName)
    );
    if (!reverse) continue;
    const members = [first.fromMemberId, first.toMemberId].sort();
    const cards = [normalizeName(first.cardName), normalizeName(reverse.cardName)].sort();
    const key = `${members.join('|')}|${cards.join('|')}`;
    if (seen.has(key)) continue;
    seen.add(key);
    swaps.push({
      memberAId: first.fromMemberId,
      memberBId: first.toMemberId,
      aGivesCard: first.cardName,
      bGivesCard: reverse.cardName,
    });
  }
  return swaps;
}

export function findQueueCandidates(spares: SpareCard[], wishlists: WishlistInput[]): DirectMatch[] {
  const direct = findDirectMatches(spares, wishlists);
  const mutual = findMutualSwaps(spares, wishlists);
  const mutualKeys = new Set(
    mutual.flatMap((swap) => [
      `${swap.memberAId}|${swap.memberBId}|${normalizeName(swap.aGivesCard)}`,
      `${swap.memberBId}|${swap.memberAId}|${normalizeName(swap.bGivesCard)}`,
    ])
  );
  return direct.filter((match) => !mutualKeys.has(`${match.fromMemberId}|${match.toMemberId}|${normalizeName(match.cardName)}`));
}

export function findFunctionalAlternatives(wishlists: WishlistInput[], spares: SpareCard[]): FunctionalAlternative[] {
  const wishlistList = Array.isArray(wishlists) ? wishlists : [];
  const spareList = Array.isArray(spares) ? spares : [];
  const results: FunctionalAlternative[] = [];
  for (const wish of wishlistList) {
    const wantedTags = normalizeTags(wish?.oracleTags);
    const wantedColor = String(wish?.colorIdentity ?? '').trim().toUpperCase();
    if (wantedTags.length === 0 && !wantedColor) continue;
    for (const spare of spareList) {
      if (spare.memberId === wish.memberId) continue;
      if (spare.availableQty <= 0) continue;
      const spareTags = normalizeTags(spare.oracleTags);
      const sharedTags = wantedTags.filter((tag) => spareTags.includes(tag));
      if (sharedTags.length === 0) continue;
      const spareColor = String(spare.colorIdentity ?? '').trim().toUpperCase();
      if (wantedColor && spareColor && wantedColor !== spareColor) continue;
      const mvWanted = Number.isFinite(wish?.manaValue) ? Number(wish.manaValue) : null;
      const mvSpare = Number.isFinite(spare.manaValue) ? Number(spare.manaValue) : null;
      const mvNote =
        mvWanted !== null && mvSpare !== null
          ? `mana value ${mvSpare} vs ${mvWanted}`
          : 'mana value unavailable';
      const speedNote =
        wish?.speed || spare.speed
          ? `${spare.speed ?? 'unknown speed'} vs ${wish?.speed ?? 'unknown speed'}`
          : 'speed unavailable';
      results.push({
        wantedCard: wish.cardName,
        wantedByMemberId: wish.memberId,
        alternativeCard: spare.cardName,
        spareOwnerMemberId: spare.memberId,
        sharedTags,
        colorIdentity: spareColor || wantedColor,
        comparisonNote: `Functional Alternative: ${mvNote}; ${speedNote}.`,
      });
    }
  }
  return results;
}
