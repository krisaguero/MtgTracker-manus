import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isLookupForRequestedRoute, matchesRequestedCardIdentity, requestedCardFaceIndex } from './cardIdentity';

describe('CardDetail primary artwork layout', () => {
  it('keeps the artwork column self-aligned instead of centering it in the full grid row', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/pages/CardDetail.tsx'), 'utf8');

    expect(source).toContain('self-start border-2 p-6 flex flex-col items-center justify-center');
    expect(source).toContain('fetchPriority="high"');
    expect(source).toContain('decoding="async"');
    expect(source).toContain('card.image_uris?.png || card.image_uris?.large');
    expect(source).toContain('className="block h-full w-full object-contain"');
    expect(source).not.toContain('min-h-[500px] w-full object-contain');
  });

  it('uses only exact set-index data as the indexed fallback for a selected printing', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/pages/CardDetail.tsx'), 'utf8');
    expect(source).toContain("activeIndexedPriceRecord?.match === 'exact-set'");
    expect(source).toContain('Set + name index ·');
    expect(source).toContain('Scryfall USD for selected printing');
  });

  it('accepts exact full card and double-faced card-face identities only', () => {
    const doubleFaced = {
      name: 'Delver of Secrets // Insectile Aberration',
      card_faces: [{ name: 'Delver of Secrets' }, { name: 'Insectile Aberration' }],
    };

    expect(matchesRequestedCardIdentity(doubleFaced, 'Delver of Secrets // Insectile Aberration')).toBe(true);
    expect(matchesRequestedCardIdentity(doubleFaced, 'Insectile Aberration')).toBe(true);
    expect(matchesRequestedCardIdentity(doubleFaced, 'delver of secrets')).toBe(true);
    expect(matchesRequestedCardIdentity(doubleFaced, 'Delver of Secrets // Insectile')).toBe(false);
    expect(matchesRequestedCardIdentity({ name: 'Lightning Bolt' }, 'Lightning')).toBe(false);
    expect(requestedCardFaceIndex(doubleFaced, 'Insectile Aberration')).toBe(1);
    expect(requestedCardFaceIndex(doubleFaced, 'Delver of Secrets // Insectile Aberration')).toBe(null);
    const resolvedLookup = { requestedName: 'Lightning Bolt', status: 'resolved' };
    expect(isLookupForRequestedRoute(resolvedLookup, 'Lightning Bolt')).toBe(true);
    expect(isLookupForRequestedRoute(resolvedLookup, 'Black Lotus')).toBe(false);
  });

  it('keeps unresolved routes blank and validates the first Scryfall result before accepting printings', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/pages/CardDetail.tsx'), 'utf8');

    expect(source).not.toContain('Lightning Bolt deals 3 damage to any target.');
    expect(source).toContain('isLookupForRequestedRoute(cardLookup, cardNameParam)');
    expect(source).toContain('if (!firstResult || !matchesRequestedCardIdentity(firstResult, cardNameParam))');
    expect(source).toContain('json.data.filter((card: any) => matchesRequestedCardIdentity(card, cardNameParam))');
    expect(source).toContain('requestedCardFaceIndex(primaryCard, cardNameParam)');
    expect(source).toContain('if (!currentLookup || currentLookup.status === \'loading\')');
    expect(source).toContain('isMounted = false');
    expect(source).not.toContain('...prev');
  });
});
