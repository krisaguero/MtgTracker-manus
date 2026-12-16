import { describe, expect, it } from 'vitest';
import { findPrivateMoverHighlights, type ShelfMoverSnapshot } from './shelfMoverHighlights';
import type { OwnedCard } from './manaboxParser';

const snapshot: ShelfMoverSnapshot = {
  generatedAt: '2026-11-30T20:59:47.566Z',
  categories: [
    { label: 'Top gainers', items: [
      { name: 'Sol Ring', setCode: 'cmm', collectorNumber: '396', currentUsd: 3.25, percentChange: 19.4, rank: 1 },
      { name: 'Counterspell', setCode: '2xm', collectorNumber: '52', currentUsd: 1.5, percentChange: 13, rank: 2 },
      { name: 'Island', setCode: 'lea', collectorNumber: '289', currentUsd: 1, percentChange: 10, rank: 3 },
      { name: 'Proxy Example', setCode: 'tst', collectorNumber: '1', currentUsd: 1, percentChange: 99, rank: 4 },
    ] },
  ],
};

const inventory: OwnedCard[] = [
  { name: 'Sol Ring', quantity: 2, setCode: 'CMM', collectorNumber: '396' },
  { name: 'Sol Ring', quantity: 1, setCode: 'CMM', collectorNumber: '395' },
  { name: 'Counterspell', quantity: 4 },
  { name: 'Island', quantity: 1, setCode: 'M21', collectorNumber: '310' },
  { name: 'Proxy Example', quantity: 3, setCode: 'TST', collectorNumber: '1', proxy: true },
];

describe('private shelf mover highlights', () => {
  it('matches exact printings and labels metadata-free name matches as uncertain', () => {
    expect(findPrivateMoverHighlights(snapshot, inventory)).toEqual([
      expect.objectContaining({ name: 'Sol Ring', ownedCopies: 2, printMatch: 'set', category: 'Top gainers' }),
      expect.objectContaining({ name: 'Counterspell', ownedCopies: 4, printMatch: 'name-only' }),
    ]);
  });

  it('does not send inventory matches anywhere, count proxies, or match conflicting print metadata', () => {
    expect(findPrivateMoverHighlights(snapshot, inventory).map((item) => item.name)).not.toContain('Island');
    expect(findPrivateMoverHighlights(snapshot, inventory).map((item) => item.name)).not.toContain('Proxy Example');
    expect(findPrivateMoverHighlights(snapshot, null)).toEqual([]);
  });

  it('deduplicates printing rows, sorts by absolute move, and honors a bounded limit', () => {
    const combined: ShelfMoverSnapshot = {
      ...snapshot,
      categories: [
        ...(snapshot.categories ?? []),
        { label: 'Top losers', items: [{ name: 'Sol Ring', setCode: 'CMM', collectorNumber: '396', currentUsd: 3.2, percentChange: -25, rank: 1 }] },
      ],
    };
    const result = findPrivateMoverHighlights(combined, inventory, 1);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ name: 'Sol Ring', percentChange: -25, ownedCopies: 2 });
  });
});
