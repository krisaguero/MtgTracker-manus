import type { PodTrade, SharedDuplicate } from '@/lib/podPrivacy';

export type FairnessMode = 'on' | 'soft' | 'off';
export type CardCondition = 'NM' | 'LP' | 'MP' | 'HP' | 'DMG';
export type TradeEntryKind = 'TRADE' | 'LOAN' | 'GIFT' | 'IOU';

export const CONDITION_MULTIPLIERS: Record<CardCondition, number> = {
  NM: 1.0,
  LP: 0.9,
  MP: 0.78,
  HP: 0.65,
  DMG: 0.5,
};

export const FAIRNESS_MODE_STORAGE_KEY = 'mtgtracker:pod-fairness-mode';

function fairnessModeKey(accountId: string): string {
  return `${FAIRNESS_MODE_STORAGE_KEY}:${encodeURIComponent(accountId.trim())}`;
}

export function readFairnessMode(accountId: string): FairnessMode {
  if (!accountId.trim() || typeof window === 'undefined') return 'soft';
  try {
    const stored = window.localStorage.getItem(fairnessModeKey(accountId));
    return stored === 'on' || stored === 'soft' || stored === 'off' ? stored : 'soft';
  } catch {
    return 'soft';
  }
}

export function saveFairnessMode(accountId: string, mode: FairnessMode): void {
  if (!accountId.trim() || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(fairnessModeKey(accountId), mode);
  } catch {
    // Storage may be blocked; the control still applies for this page session.
  }
}

export function adjustedCardValue(marketUsd: number, condition: CardCondition = 'NM', quantity = 1): number {
  const safePrice = Number.isFinite(marketUsd) && marketUsd > 0 ? marketUsd : 0;
  const safeQty = Number.isFinite(quantity) && quantity > 0 ? quantity : 0;
  const mult = CONDITION_MULTIPLIERS[condition] ?? 1;
  return roundCurrency(safePrice * mult * safeQty);
}

export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export interface PodPeerTab {
  peerMemberId: string;
  myGivenUsd: number;
  theirGivenUsd: number;
  /** Positive means peer owes/leans toward you; negative means you lean toward peer. */
  netDeltaUsd: number;
  isBalanced: boolean;
  tradeCount: number;
  statusLabel: string;
}

export function computePodPeerTabs(
  trades: PodTrade[],
  myMemberId: string,
  options: { toleranceUsd?: number; tolerancePct?: number; includeProposed?: boolean } = {},
): PodPeerTab[] {
  const toleranceUsd = options.toleranceUsd ?? 5;
  const tolerancePct = options.tolerancePct ?? 0.1;
  const includeProposed = options.includeProposed ?? true;

  const buckets = new Map<string, { myGiven: number; theirGiven: number; count: number }>();

  for (const trade of trades) {
    if (trade.status === 'DECLINED') continue;
    if (!includeProposed && trade.status !== 'COMPLETED') continue;
    const isFromMe = trade.from_member_id === myMemberId;
    const isToMe = trade.to_member_id === myMemberId;
    if (!isFromMe && !isToMe) continue;

    const peerId = isFromMe ? trade.to_member_id : trade.from_member_id;
    const lineValue = adjustedCardValue(Number(trade.price_usd) || 0, 'NM', trade.quantity);
    const bucket = buckets.get(peerId) ?? { myGiven: 0, theirGiven: 0, count: 0 };

    if (isFromMe) bucket.myGiven += lineValue;
    else bucket.theirGiven += lineValue;
    bucket.count += 1;
    buckets.set(peerId, bucket);
  }

  return Array.from(buckets.entries()).map(([peerMemberId, bucket]) => {
    const myGivenUsd = roundCurrency(bucket.myGiven);
    const theirGivenUsd = roundCurrency(bucket.theirGiven);
    const netDeltaUsd = roundCurrency(myGivenUsd - theirGivenUsd);
    const maxSide = Math.max(myGivenUsd, theirGivenUsd, 0);
    const allowedDelta = Math.max(toleranceUsd, maxSide * tolerancePct);
    const isBalanced = Math.abs(netDeltaUsd) <= allowedDelta;

    let statusLabel = 'Balanced';
    if (!isBalanced) {
      const absDelta = Math.abs(netDeltaUsd).toFixed(2);
      statusLabel = netDeltaUsd > 0
        ? `+$${absDelta} toward you`
        : `+$${absDelta} toward them`;
    }

    return {
      peerMemberId,
      myGivenUsd,
      theirGivenUsd,
      netDeltaUsd,
      isBalanced,
      tradeCount: bucket.count,
      statusLabel,
    };
  });
}

export interface MarketDriftResult {
  snapshotUsd: number;
  currentUsd: number;
  deltaUsd: number;
  deltaPct: number;
  isSpikeWarning: boolean;
}

export function computeMarketDrift(snapshotUsd: number, currentUsd: number, spikeThresholdPct = 0.2): MarketDriftResult {
  const safeSnap = roundCurrency(Math.max(0, Number(snapshotUsd) || 0));
  const safeCurr = roundCurrency(Math.max(0, Number(currentUsd) || 0));
  const deltaUsd = roundCurrency(safeCurr - safeSnap);
  const deltaPct = safeSnap > 0 ? deltaUsd / safeSnap : 0;
  return {
    snapshotUsd: safeSnap,
    currentUsd: safeCurr,
    deltaUsd,
    deltaPct,
    isSpikeWarning: Math.abs(deltaPct) >= spikeThresholdPct && Math.abs(deltaUsd) >= 1,
  };
}

export interface WishlistTradeMatch {
  cardName: string;
  wantedCopies: number;
  matches: Array<{ memberId: string; memberName: string; availableCopies: number }>;
  remainingToBuy: number;
}

export function buildWishlistTradeMatches(
  wishlist: Array<{ cardName: string; quantity?: number }>,
  sharedDuplicates: SharedDuplicate[],
  myMemberId: string,
): { matches: WishlistTradeMatch[]; buyRemainder: Array<{ cardName: string; quantity: number }> } {
  const index = new Map<string, SharedDuplicate[]>();
  for (const dup of sharedDuplicates) {
    if (dup.member_id === myMemberId || dup.copies <= 0) continue;
    const key = dup.card_name.trim().toLowerCase();
    const list = index.get(key) ?? [];
    list.push(dup);
    index.set(key, list);
  }

  const matches: WishlistTradeMatch[] = [];
  const buyRemainder: Array<{ cardName: string; quantity: number }> = [];

  for (const item of wishlist) {
    const cleanName = item.cardName.trim();
    if (!cleanName) continue;
    const wantedCopies = Math.max(1, Math.floor(item.quantity ?? 1));
    const found = index.get(cleanName.toLowerCase()) ?? [];
    const totalAvailable = found.reduce((sum, row) => sum + row.copies, 0);
    const remainingToBuy = Math.max(0, wantedCopies - totalAvailable);

    if (found.length > 0) {
      matches.push({
        cardName: cleanName,
        wantedCopies,
        matches: found.map(row => ({
          memberId: row.member_id,
          memberName: row.member_name,
          availableCopies: row.copies,
        })),
        remainingToBuy,
      });
    }

    if (remainingToBuy > 0) {
      buyRemainder.push({ cardName: cleanName, quantity: remainingToBuy });
    }
  }

  return { matches, buyRemainder };
}
