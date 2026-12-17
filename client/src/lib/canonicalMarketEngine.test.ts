import { describe, expect, it } from 'vitest';
import dailyMarketSnapshot from '@/data/dailyMarketSnapshot.json';
import { canonicalMarketRows, canonicalRowsFromSnapshot, loadCanonicalSnapshots } from './canonicalMarketEngine';

describe('canonical market engine', () => {
  it('uses only source-dated rows from the checked-in market snapshot', () => {
    const snapshots = loadCanonicalSnapshots();
    const sourceRowsById = new Map(dailyMarketSnapshot.signals.map((signal) => [signal.id, signal]));

    expect(snapshots.length).toBeGreaterThan(0);
    expect(snapshots[0]).toMatchObject({
      signalSource: 'MTGJSON Aggregate',
      priceSource: 'MTGJSON',
      lastUpdated: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      sourceCount: expect.any(Number),
    });
    expect(snapshots.every((snapshot) => snapshot.currentUsd > 0 && snapshot.lastUpdated.length > 0 && snapshot.priceSource.length > 0)).toBe(true);
    expect(snapshots.every((snapshot) => {
      const source = sourceRowsById.get(snapshot.id);
      return Boolean(source &&
        source.currentUsd === snapshot.currentUsd &&
        source.previousUsd === snapshot.previousUsd &&
        source.source === snapshot.priceSource &&
        source.lastUpdated === snapshot.lastUpdated &&
        source.sourceCount === snapshot.sourceCount);
    })).toBe(true);
  });

  it('exposes dated canonical rows with their source and quote coverage', () => {
    expect(canonicalMarketRows.length).toBeGreaterThan(0);
    const firstRow = canonicalMarketRows[0];
    const sourceRow = dailyMarketSnapshot.signals.find((signal) =>
      signal.name === firstRow.name &&
      signal.setCode === firstRow.setCode &&
      signal.currentUsd === firstRow.price &&
      signal.lastUpdated === firstRow.lastUpdated
    );
    expect(sourceRow).toBeDefined();
    expect(canonicalMarketRows[0]).toMatchObject({
      setCode: expect.any(String),
      price: expect.any(Number),
      reason: expect.stringContaining('observation'),
      priceSource: 'MTGJSON',
      lastUpdated: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      sourceCount: expect.any(Number),
    });
    expect(firstRow.priceSource).toBe(sourceRow?.source);
    expect(firstRow.sourceCount).toBe(sourceRow?.sourceCount);
  });

  it('returns no invented price rows when the source feed is empty', () => {
    expect(canonicalRowsFromSnapshot({ signalCount: 0, signals: [] })).toEqual([]);
  });
});
