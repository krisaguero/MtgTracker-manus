import { describe, expect, it } from 'vitest';
import { preconIsPreorder, preconMarketplaceLinks, tcgplayerCardSearchUrl } from './preconMarketplaceLinks';

describe('preconMarketplaceLinks', () => {
  it('recognizes a future release as preorder mode', () => {
    expect(preconIsPreorder('2099-01-01')).toBe(true);
    expect(preconIsPreorder('2020-01-01')).toBe(false);
  });

  it('prioritizes TCGplayer first without pretending to have an affiliate tag', () => {
    const links = preconMarketplaceLinks('Example Commander Deck', '2099-01-01');
    expect(links.map((link) => link.marketplace)).toEqual(['tcgplayer', 'amazon', 'cardkingdom', 'ebay']);
    expect(links.every((link) => link.href.startsWith('https://'))).toBe(true);
    expect(links.find((link) => link.marketplace === 'amazon')?.isAffiliate).toBe(false);
  });

  it('builds UTM-tagged TCGplayer searches for individual cards via affiliateLinks', () => {
    const url = new URL(tcgplayerCardSearchUrl('Doran, Besieged by Time'));
    expect(url.origin).toBe('https://www.tcgplayer.com');
    expect(url.pathname).toBe('/search/magic/product');
    expect(url.searchParams.get('productLineName')).toBe('magic');
    expect(url.searchParams.get('q')).toBe('Doran, Besieged by Time');
    expect(url.searchParams.get('utm_source')).toBe('mtgtracker');
    expect(url.searchParams.get('utm_campaign')).toBe('precon-card-search');
    expect(url.searchParams.has('affiliate')).toBe(false);
  });
});
