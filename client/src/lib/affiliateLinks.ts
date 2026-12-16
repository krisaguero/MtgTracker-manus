export interface AffiliateLink {
  href: string;
  isTracked: boolean;
}

export interface AffiliateLinkEnv {
  VITE_TCGPLAYER_AFFILIATE_ID?: string;
  VITE_TCGPLAYER_AFFILIATE_BASE?: string;
}

const TCGPLAYER_HOSTS = new Set(['tcgplayer.com', 'www.tcgplayer.com']);
const IMPACT_HOST_SUFFIXES = ['.sjv.io', '.svj.io', '.pxf.io'];
const DEFAULT_TCGPLAYER_SEARCH = 'https://www.tcgplayer.com/search/magic/product';
const DEFAULT_TCGPLAYER_MASS_ENTRY = 'https://www.tcgplayer.com/massentry';

function configuredEnv(env: AffiliateLinkEnv = import.meta.env as AffiliateLinkEnv): { affiliateBase: string } {
  return {
    affiliateBase: typeof env.VITE_TCGPLAYER_AFFILIATE_BASE === 'string' ? env.VITE_TCGPLAYER_AFFILIATE_BASE.trim() : '',
  };
}

function safeTcgplayerUrl(raw: string | URL): URL {
  const url = new URL(raw.toString(), DEFAULT_TCGPLAYER_SEARCH);
  if (url.protocol !== 'https:' || !TCGPLAYER_HOSTS.has(url.hostname.toLowerCase()) || url.username || url.password || url.port) {
    throw new Error('Only HTTPS TCGplayer URLs are supported');
  }
  return url;
}

function isImpactHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return IMPACT_HOST_SUFFIXES.some(suffix => host.endsWith(suffix) && host.length > suffix.length);
}

/**
 * Impact's `u` parameter is the percent-encoded deep-link target. Only accept
 * an explicitly configured, partner-provided template; never infer tracking
 * from an ID or manufacture tracking parameters ourselves.
 */
function applyImpactTemplate(template: string, target: URL): string | null {
  if ((template.match(/\{url\}/g) ?? []).length !== 1) return null;
  if (template.replace('{url}', '').includes('{') || template.replace('{url}', '').includes('}')) return null;

  try {
    const trackingUrl = new URL(template);
    if (
      trackingUrl.protocol !== 'https:' ||
      !isImpactHost(trackingUrl.hostname) ||
      trackingUrl.username ||
      trackingUrl.password ||
      trackingUrl.port ||
      trackingUrl.hash ||
      trackingUrl.searchParams.getAll('u').length !== 1 ||
      trackingUrl.searchParams.get('u') !== '{url}'
    ) {
      return null;
    }

    // URLSearchParams.set performs the required percent-encoding of the deep link.
    trackingUrl.searchParams.set('u', target.toString());
    return trackingUrl.toString();
  } catch {
    return null;
  }
}

function applyTracking(target: URL, route: string, env: AffiliateLinkEnv): AffiliateLink {
  const { affiliateBase } = configuredEnv(env);
  target.searchParams.set('utm_source', 'mtgtracker');
  target.searchParams.set('utm_medium', 'web');
  target.searchParams.set('utm_campaign', route.trim() || 'unknown');

  if (affiliateBase) {
    const trackedUrl = applyImpactTemplate(affiliateBase, target);
    if (trackedUrl) return { href: trackedUrl, isTracked: true };
  }

  // A bare affiliate ID is not sufficient to activate Impact tracking.
  return { href: target.toString(), isTracked: false };
}

export function buildTcgplayerUrl(target: string | URL, route = 'unknown', env: AffiliateLinkEnv = import.meta.env as AffiliateLinkEnv): AffiliateLink {
  return applyTracking(safeTcgplayerUrl(target), route, env);
}

export function buildTcgplayerCardSearchUrl(cardName: string, route = 'card-search', env: AffiliateLinkEnv = import.meta.env as AffiliateLinkEnv): AffiliateLink {
  const url = new URL(DEFAULT_TCGPLAYER_SEARCH);
  url.searchParams.set('productLineName', 'magic');
  url.searchParams.set('q', cardName.trim());
  return buildTcgplayerUrl(url, route, env);
}

export function buildTcgplayerMassEntryUrl(route = 'mass-entry', env: AffiliateLinkEnv = import.meta.env as AffiliateLinkEnv): AffiliateLink {
  return buildTcgplayerUrl(DEFAULT_TCGPLAYER_MASS_ENTRY, route, env);
}
