import { describe, expect, it } from 'vitest';
import {
  availableQty,
  buildSpares,
  findDirectMatches,
  findMutualSwaps,
  findQueueCandidates,
  findFunctionalAlternatives,
} from './podTradeMatcher';

describe('pod trade matcher', () => {
  it('computes available_qty spare math', () => {
    expect(availableQty(4, 1)).toBe(3);
    expect(availableQty(2, 5)).toBe(0);
    expect(availableQty(0, 0)).toBe(0);
    const spares = buildSpares([
      { memberId: 'a', cardName: 'Sol Ring', ownedQty: 3, reservedInDecksQty: 1 },
      { memberId: 'b', cardName: 'Arcane Signet', ownedQty: 1, reservedInDecksQty: 1 },
    ]);
    expect(spares).toHaveLength(1);
    expect(spares[0].availableQty).toBe(2);
  });

  it('groups mutual and asymmetric matches', () => {
    const spares = buildSpares([
      { memberId: 'a', cardName: 'Sol Ring', ownedQty: 2, reservedInDecksQty: 0 },
      { memberId: 'b', cardName: 'Arcane Signet', ownedQty: 2, reservedInDecksQty: 0 },
    ]);
    const wishlists = [
      { memberId: 'a', cardName: 'Arcane Signet' },
      { memberId: 'b', cardName: 'Sol Ring' },
    ];
    const mutual = findMutualSwaps(spares, wishlists);
    expect(mutual).toHaveLength(1);
    const queue = findQueueCandidates(spares, wishlists);
    expect(queue).toHaveLength(0);

    const oneWaySpares = buildSpares([
      { memberId: 'a', cardName: 'Sol Ring', ownedQty: 2, reservedInDecksQty: 0 },
    ]);
    const oneWayWish = [{ memberId: 'b', cardName: 'Sol Ring' }];
    const direct = findDirectMatches(oneWaySpares, oneWayWish);
    expect(direct).toHaveLength(1);
    const q = findQueueCandidates(oneWaySpares, oneWayWish);
    expect(q).toHaveLength(1);
  });

  it('matches functional alternatives by oracle tags and color identity', () => {
    const spares = buildSpares([
      {
        memberId: 'b',
        cardName: 'Mind Stone',
        ownedQty: 2,
        reservedInDecksQty: 0,
        colorIdentity: 'C',
        manaValue: 2,
        speed: 'sorcery',
        oracleTags: ['mana-rock', 'card-draw'],
      },
    ]);
    const wishlists = [
      {
        memberId: 'a',
        cardName: 'Sol Ring',
        colorIdentity: 'C',
        manaValue: 1,
        speed: 'instant',
        oracleTags: ['mana-rock'],
      },
    ];
    const alts = findFunctionalAlternatives(wishlists, spares);
    expect(alts).toHaveLength(1);
    expect(alts[0].alternativeCard).toBe('Mind Stone');
    expect(alts[0].sharedTags).toContain('mana-rock');
    expect(alts[0].comparisonNote).toContain('Functional Alternative');
  });
});
