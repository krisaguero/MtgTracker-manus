import { describe, expect, it } from 'vitest';
import { duplicateLeadCount, unmatchedNameCounts } from './shelfDuplicateLeads';

describe('private friend duplicate leads', () => {
  it('matches locally by normalized name while aggregating plan gaps', () => {
    const needs = unmatchedNameCounts([{ name: ' Lightning   Bolt ', quantity: 2 }, { name: 'lightning bolt', quantity: 1 }, { name: 'Forest', quantity: 0 }]);
    expect(duplicateLeadCount('LIGHTNING BOLT', needs)).toBe(3);
    expect(duplicateLeadCount('Forest', needs)).toBe(0);
    expect(duplicateLeadCount('Island', needs)).toBe(0);
  });
  it('ignores invalid names and counts', () => {
    const needs = unmatchedNameCounts([{ name: '  ', quantity: 1 }, { name: 'Sol Ring', quantity: NaN }, { name: 'Mountain', quantity: -2 }]);
    expect(needs.size).toBe(0);
  });
});
