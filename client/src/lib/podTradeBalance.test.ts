import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  adjustedCardValue,
  buildWishlistTradeMatches,
  computeMarketDrift,
  computePodPeerTabs,
  readFairnessMode,
  saveFairnessMode,
} from './podTradeBalance';
import type { PodTrade, SharedDuplicate } from './podPrivacy';

afterEach(() => vi.unstubAllGlobals());

const baseTrade = (overrides: Partial<PodTrade>): PodTrade => ({
  id: 't1',
  pod_id: 'pod-1',
  from_member_id: 'kris',
  to_member_id: 'clancey',
  card_name: 'Rhystic Study',
  set_code: 'PCY',
  quantity: 1,
  price_usd: 40,
  status: 'COMPLETED',
  note: '',
  created_at: '2026-12-16T00:00:00Z',
  from_approved_at: '2026-12-16T00:00:00Z',
  to_approved_at: '2026-12-16T00:00:00Z',
  from_completed_at: '2026-12-16T00:00:00Z',
  to_completed_at: '2026-12-16T00:00:00Z',
  ...overrides,
});

describe('podTradeBalance', () => {
  it('stores fairness mode separately for each signed-in account', () => {
    const values = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    });

    saveFairnessMode('account-1', 'on');
    saveFairnessMode('account-2', 'off');

    expect(readFairnessMode('account-1')).toBe('on');
    expect(readFairnessMode('account-2')).toBe('off');
    expect(values.size).toBe(2);
  });

  it('applies condition multipliers cleanly', () => {
    expect(adjustedCardValue(40, 'NM', 1)).toBe(40);
    expect(adjustedCardValue(40, 'LP', 1)).toBe(36);
    expect(adjustedCardValue(10, 'MP', 2)).toBe(15.6);
  });

  it('computes peer tab totals and neutrality label', () => {
    const trades = [
      baseTrade({ id: 't1', from_member_id: 'kris', to_member_id: 'clancey', price_usd: 40 }),
      baseTrade({ id: 't2', from_member_id: 'clancey', to_member_id: 'kris', price_usd: 45 }),
    ];
    const [tab] = computePodPeerTabs(trades, 'kris', { toleranceUsd: 5, tolerancePct: 0.1 });
    expect(tab.myGivenUsd).toBe(40);
    expect(tab.theirGivenUsd).toBe(45);
    expect(tab.netDeltaUsd).toBe(-5);
    expect(tab.isBalanced).toBe(true);
    expect(tab.statusLabel).toBe('Balanced');
  });

  it('flags imbalances beyond tolerance band', () => {
    const trades = [
      baseTrade({ id: 't1', from_member_id: 'kris', to_member_id: 'robert', price_usd: 50 }),
      baseTrade({ id: 't2', from_member_id: 'robert', to_member_id: 'kris', price_usd: 30 }),
    ];
    const [tab] = computePodPeerTabs(trades, 'kris', { toleranceUsd: 5, tolerancePct: 0.1 });
    expect(tab.isBalanced).toBe(false);
    expect(tab.statusLabel).toBe('+$20.00 toward you');
  });

  it('detects 20% market drift spikes', () => {
    const drift = computeMarketDrift(40, 50);
    expect(drift.deltaUsd).toBe(10);
    expect(drift.isSpikeWarning).toBe(true);
  });

  it('matches wishlist cards against friend duplicates and separates buy remainder', () => {
    const duplicates: SharedDuplicate[] = [
      { pod_id: 'pod-1', member_id: 'clancey', member_name: 'Clancey', card_name: 'Arcane Signet', copies: 2, updated_at: '' },
      { pod_id: 'pod-1', member_id: 'kris', member_name: 'Kris', card_name: 'Sol Ring', copies: 5, updated_at: '' },
    ];
    const result = buildWishlistTradeMatches(
      [{ cardName: 'Arcane Signet', quantity: 1 }, { cardName: 'Dockside Extortionist', quantity: 1 }],
      duplicates,
      'kris',
    );
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].matches[0].memberName).toBe('Clancey');
    expect(result.buyRemainder).toEqual([{ cardName: 'Dockside Extortionist', quantity: 1 }]);
  });
});
