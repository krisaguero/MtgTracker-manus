import { describe, expect, it } from 'vitest';
import type { OwnedCard } from '@/lib/manaboxParser';
import type { ScryfallPrint } from '@/lib/setCollectionDirectory';
import { calculateShelfSetCoverage } from './shelfSetCoverage';

const print = (id: string, collector_number: string, set = 'abc'): ScryfallPrint => ({
  id,
  name: `Card ${collector_number}`,
  set,
  set_name: 'Synthetic Set',
  collector_number,
});
const card = (setCode?: string, collectorNumber?: string, quantity = 1, extra: Partial<OwnedCard> = {}): OwnedCard => ({
  name: 'Synthetic card',
  quantity,
  setCode,
  collectorNumber,
  ...extra,
});

describe('calculateShelfSetCoverage', () => {
  it('counts only exact set and collector-number matches and leaves the rest unknown', () => {
    const result = calculateShelfSetCoverage('ABC', [print('one', '1'), print('two', '2')], [
      card('abc', '1'),
      card('abc'),
      card('abc', '9'),
      card('xyz', '1'),
    ]);
    expect(result).toMatchObject({ totalPrints: 2, ownedPrints: 1, unknownPrints: 1, percentage: 50, matchedSnapshotEntries: 1, scanUnmatchedEntries: 1, incompleteMetadataEntries: 1 });
  });

  it('deduplicates repeated catalog rows and aggregates duplicate snapshot rows safely', () => {
    const result = calculateShelfSetCoverage('abc', [print('one', '1'), print('one', '1'), print('two', '2')], [card('abc', '1', 1), card('ABC', '1', 3)]);
    expect(result.totalPrints).toBe(2);
    expect(result.ownedPrints).toBe(1);
    expect(result.percentage).toBe(50);
  });

  it('excludes proxies and invalid quantities from ownership', () => {
    const result = calculateShelfSetCoverage('abc', [print('one', '1')], [
      card('abc', '1', 2, { proxy: true }),
      card('abc', '1', 0),
      card('abc', '1', -1),
    ]);
    expect(result).toMatchObject({ totalPrints: 1, ownedPrints: 0, unknownPrints: 1, percentage: 0 });
  });

  it('returns a safe zero state for empty or invalid catalogs', () => {
    expect(calculateShelfSetCoverage('abc', [], [card('abc', '1')])).toEqual({
      totalPrints: 0,
      ownedPrints: 0,
      unknownPrints: 0,
      percentage: 0,
      matchedSnapshotEntries: 0,
      scanUnmatchedEntries: 0,
      incompleteMetadataEntries: 0,
    });
    expect(calculateShelfSetCoverage('abc', [print('', '1'), print('one', '')], [card('abc', '1')]).totalPrints).toBe(0);
  });
});
