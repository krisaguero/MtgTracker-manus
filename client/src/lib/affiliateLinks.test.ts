import { describe, expect, it } from 'vitest';
import {
  buildTcgplayerCardSearchUrl,
  buildTcgplayerMassEntryUrl,
  buildTcgplayerProductUrl,
  buildTcgplayerUrl,
} from './affiliateLinks';

const validImpactBase = 'https://track.sjv.io/click?u={url}';

function directUrl(link: { href: string }) {
  return new URL(link.href);
}

describe('affiliateLinks', () => {
  it('builds an encoded, untracked fallback with consistent UTMs', () => {
    const link = buildTcgplayerCardSearchUrl("Mishra's // Workshop/Æther 漢", 'market-card', {});
    const url = directUrl(link);
    expect(link.isTracked).toBe(false);
    expect(url.origin).toBe('https://www.tcgplayer.com');
    expect(url.searchParams.get('q')).toBe("Mishra's // Workshop/Æther 漢");
    expect(url.searchParams.get('utm_source')).toBe('mtgtracker');
    expect(url.searchParams.get('utm_medium')).toBe('web');
    expect(url.searchParams.get('utm_campaign')).toBe('market-card');
    expect(url.searchParams.has('affiliateId')).toBe(false);
  });

  it('does not claim tracking or alter the URL for a bare affiliate ID', () => {
    const link = buildTcgplayerMassEntryUrl('shopping-list', { VITE_TCGPLAYER_AFFILIATE_ID: 'real-partner-id' });
    const url = directUrl(link);
    expect(link.isTracked).toBe(false);
    expect(url.origin).toBe('https://www.tcgplayer.com');
    expect(url.searchParams.has('affiliateId')).toBe(false);
  });

  it('builds exact-printing product URLs when given a valid numeric tcgplayer_id', () => {
    const link = buildTcgplayerProductUrl(123456, 'Sol Ring', 'card-detail', {
      VITE_TCGPLAYER_AFFILIATE_BASE: validImpactBase,
    });
    expect(link.isTracked).toBe(true);
    expect(link.href).toContain('https%3A%2F%2Fwww.tcgplayer.com%2Fproduct%2F123456');
    expect(link.href).toContain('utm_campaign%3Dcard-detail');
  });

  it('falls back to tracked card search when tcgplayer_id is missing or invalid', () => {
    const link = buildTcgplayerProductUrl('abc', 'Sol Ring', 'card-detail', {});
    const url = directUrl(link);
    expect(link.isTracked).toBe(false);
    expect(url.pathname).toBe('/search/magic/product');
    expect(url.searchParams.get('q')).toBe('Sol Ring');
  });

  it('rejects unsafe numeric product IDs and falls back to card search', () => {
    const link = buildTcgplayerProductUrl('999999999999999999999999', 'Sol Ring', 'card-detail', {});
    const url = directUrl(link);
    expect(url.pathname).toBe('/search/magic/product');
    expect(url.searchParams.get('q')).toBe('Sol Ring');
  });

  it('tracks only with a validated Impact URL template using the u placeholder', () => {
    const link = buildTcgplayerUrl('https://www.tcgplayer.com/massentry', 'next-best-purchases', {
      VITE_TCGPLAYER_AFFILIATE_BASE: validImpactBase,
    });
    const url = directUrl(link);
    expect(link.isTracked).toBe(true);
    expect(url.hostname).toBe('track.sjv.io');
    expect(url.href).toContain('https%3A%2F%2Fwww.tcgplayer.com%2Fmassentry');
    expect(url.href).toContain('utm_campaign%3Dnext-best-purchases');
  });

  it.each([
    ['wrong host', 'https://not-impact.example/click?u={url}'],
    ['lookalike host', 'https://track.sjv.io.evil.example/click?u={url}'],
    ['unusual port', 'https://track.sjv.io:8443/click?u={url}'],
    ['credentials', 'https://user:pass@track.sjv.io/click?u={url}'],
    ['missing placeholder', 'https://track.sjv.io/click'],
    ['wrong parameter', 'https://track.sjv.io/click?url={url}'],
    ['duplicate placeholder', 'https://track.sjv.io/click?u={url}&copy={url}'],
    ['duplicate u parameter', 'https://track.sjv.io/click?u={url}&u=other'],
    ['ambiguous u value', 'https://track.sjv.io/click?u=before-{url}'],
    ['malformed URL', 'not a URL'],
  ])('falls back untracked for %s Impact configuration', (_case, template) => {
    const link = buildTcgplayerMassEntryUrl('test', { VITE_TCGPLAYER_AFFILIATE_BASE: template });
    expect(link.isTracked).toBe(false);
    expect(directUrl(link).origin).toBe('https://www.tcgplayer.com');
  });

  it('accepts the other actual Impact domain suffix', () => {
    const link = buildTcgplayerMassEntryUrl('test', { VITE_TCGPLAYER_AFFILIATE_BASE: 'https://click.pxf.io/redirect?u={url}' });
    expect(link.isTracked).toBe(true);
    expect(directUrl(link).hostname).toBe('click.pxf.io');
  });

  it('supports the Impact documentation example domain', () => {
    const link = buildTcgplayerMassEntryUrl('test', { VITE_TCGPLAYER_AFFILIATE_BASE: 'https://acme.svj.io/c/1416144/674249/8882?u={url}' });
    expect(link.isTracked).toBe(true);
    expect(directUrl(link).hostname).toBe('acme.svj.io');
  });

  it('rejects unsafe targets instead of creating an open redirect', () => {
    expect(() => buildTcgplayerUrl('https://evil.example/?next=https://www.tcgplayer.com', 'test', { VITE_TCGPLAYER_AFFILIATE_BASE: validImpactBase })).toThrow();
    expect(() => buildTcgplayerUrl('https://user:pass@www.tcgplayer.com/', 'test', {})).toThrow();
    expect(() => buildTcgplayerUrl('https://www.tcgplayer.com:8443/', 'test', {})).toThrow();
  });
});
