export const OWNED_PRECON_BUDGET_CAP_USD = 3;
export const OWNED_PRECON_MARKET_MAX_AGE_MS = 36 * 60 * 60 * 1000;
export const OWNED_PRECON_SPOILER_MAX_AGE_MS = 10 * 24 * 60 * 60 * 1000;

export interface OwnedPreconAlertOwner {
  deckSlug: string;
  setCode: string;
  setName?: string;
}

export interface UpgradePickForAlert {
  name: string;
  reason?: string;
  sourceUrls?: string[];
}

export interface UpgradeGuideForAlert {
  setCode: string;
  deckName: string;
  picks?: UpgradePickForAlert[];
  sourceUrls?: string[];
}

export interface PublicMarketSignalForAlert {
  id?: string;
  name: string;
  setCode: string;
  setName?: string;
  collectorNumber?: string | null;
  currentUsd: number;
  percentChange: number;
  sourceCount?: number;
  lastUpdated?: string;
  scryfallSearchUrl?: string;
  reason?: string;
}

export interface PublicMarketFeedForAlert {
  generatedAt?: string;
  categories?: Array<{ items?: PublicMarketSignalForAlert[] }>;
}

export interface SpoilerHighlightForAlert {
  name: string;
  set?: string;
  set_name?: string;
  type_line?: string;
  usd?: string | null;
}

export interface SpoilerRadarForAlert {
  updatedAt?: string;
  quietDay?: boolean;
  highlights?: SpoilerHighlightForAlert[];
}

export type OwnedPreconAlertKind = 'budget-add' | 'mechanic' | 'spoiler';

export interface OwnedPreconAlert {
  id: string;
  kind: OwnedPreconAlertKind;
  title: string;
  detail: string;
  deckName: string;
  deckHref: string;
  dateLabel: string;
  sourceLabel: string;
  sourceHref?: string;
  cardHref?: string;
  priceUsd?: number;
  percentChange?: number;
  setCode?: string;
  collectorNumber?: string;
}

function normalized(value: string) {
  return value.toLocaleLowerCase('en-US').replace(/[^a-z0-9]+/g, ' ').trim();
}

export function preconSlug(value: string) {
  return normalized(value).replace(/\s+/g, '-');
}

function dateKey(value?: string) {
  const timestamp = value ? Date.parse(value) : Number.NaN;
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString().slice(0, 10) : '';
}

function isFresh(value: string | undefined, now: Date, maxAgeMs: number, dateOnly = false) {
  if (!value) return false;
  const timestamp = dateOnly ? Date.parse(`${value}T23:59:59.999Z`) : Date.parse(value);
  if (!Number.isFinite(timestamp)) return false;
  const age = now.getTime() - timestamp;
  return age >= -5 * 60 * 1000 && age <= maxAgeMs;
}

function flattenSignals(feed: PublicMarketFeedForAlert) {
  const rows = (Array.isArray(feed.categories) ? feed.categories : [])
    .flatMap(category => Array.isArray(category?.items) ? category.items : []);
  const byPrinting = new Map<string, PublicMarketSignalForAlert>();
  for (const row of rows) {
    if (!row || typeof row.name !== 'string' || !row.name.trim()) continue;
    if (typeof row.setCode !== 'string' || !row.setCode.trim()) continue;
    if (typeof row.collectorNumber !== 'string' || !row.collectorNumber.trim()) continue;
    if (!Number.isFinite(row.currentUsd) || row.currentUsd <= 0) continue;
    if (!Number.isFinite(row.percentChange) || row.percentChange > 15) continue;
    const key = `${row.setCode.toLowerCase()}::${row.collectorNumber.toLowerCase()}`;
    const previous = byPrinting.get(key);
    if (!previous || (row.lastUpdated || '').localeCompare(previous.lastUpdated || '') > 0) {
      byPrinting.set(key, row);
    }
  }
  return Array.from(byPrinting.values());
}

function normalizedDeckSlug(value: string) {
  const parts = value.split('/').filter(Boolean);
  return preconSlug(parts.at(-1) || value);
}

function deckHref(owner: OwnedPreconAlertOwner) {
  return `/precon/${encodeURIComponent(owner.setCode.toLowerCase())}/${encodeURIComponent(normalizedDeckSlug(owner.deckSlug))}`;
}

export function matchOwnedPreconBudgetAlerts(
  ownedPrecons: OwnedPreconAlertOwner[],
  guides: UpgradeGuideForAlert[],
  feed: PublicMarketFeedForAlert | null | undefined,
  now = new Date(),
  budgetCapUsd = OWNED_PRECON_BUDGET_CAP_USD,
): OwnedPreconAlert[] {
  if (!feed || !isFresh(feed.generatedAt, now, OWNED_PRECON_MARKET_MAX_AGE_MS)) return [];
  const signals = flattenSignals(feed);
  const feedDate = dateKey(feed.generatedAt);
  const alerts: OwnedPreconAlert[] = [];

  for (const owner of ownedPrecons) {
    const ownerSlug = normalizedDeckSlug(owner.deckSlug);
    const guide = guides.find(candidate =>
      candidate.setCode.toLowerCase() === owner.setCode.toLowerCase()
      && preconSlug(candidate.deckName) === ownerSlug,
    );
    if (!guide) continue;
    const picks = new Map((guide.picks || []).map(pick => [normalized(pick.name), pick]));

    for (const signal of signals) {
      if (signal.currentUsd > budgetCapUsd) continue;
      const pick = picks.get(normalized(signal.name));
      if (!pick) continue;
      const printing = `${signal.setCode.toLowerCase()}::${signal.collectorNumber}`;
      const sourceHref = pick.sourceUrls?.[0] || guide.sourceUrls?.[0];
      const movement = `${signal.percentChange >= 0 ? '+' : ''}${signal.percentChange.toFixed(1)}%`;
      alerts.push({
        id: `budget:${feedDate}:${ownerSlug}:${printing}`,
        kind: 'budget-add',
        title: signal.name,
        detail: `${pick.reason || `Listed as an upgrade for ${guide.deckName}.`} Market watch shows $${signal.currentUsd.toFixed(2)} (${movement}) for ${signal.setCode.toUpperCase()} #${signal.collectorNumber}. Price is a snapshot estimate, not a checkout quote.`,
        deckName: guide.deckName,
        deckHref: deckHref(owner),
        dateLabel: feedDate,
        sourceLabel: 'Daily market watch + upgrade guide',
        sourceHref,
        cardHref: signal.scryfallSearchUrl,
        priceUsd: signal.currentUsd,
        percentChange: signal.percentChange,
        setCode: signal.setCode,
        collectorNumber: signal.collectorNumber ?? undefined,
      });
    }
  }

  return alerts.sort((a, b) => (a.priceUsd || 0) - (b.priceUsd || 0) || a.title.localeCompare(b.title)).slice(0, 3);
}

function explicitPreconTarget(label: string | undefined) {
  if (!label) return null;
  const match = label.match(/(?:^|[·|;])\s*(?:pair with|upgrade for|target(?:ed)? precon:?|for precon)\s+(.+?)\s*\[([a-z0-9]+)\]/i);
  if (!match) return null;
  return { deckName: match[1].trim(), setCode: match[2].trim().toLowerCase() };
}

/** True when a public spoiler label contains an explicit deck-targeted match. */
export function isPreconTargetedSpoiler(highlight: SpoilerHighlightForAlert | null | undefined) {
  return Boolean(explicitPreconTarget(highlight?.type_line));
}

export function filterPublicSpoilerHighlights(highlights: SpoilerHighlightForAlert[] | null | undefined) {
  return (highlights || []).filter(highlight => !isPreconTargetedSpoiler(highlight));
}

export function matchOwnedPreconSpoilerAlerts(
  ownedPrecons: OwnedPreconAlertOwner[],
  radar: SpoilerRadarForAlert | null | undefined,
  now = new Date(),
): OwnedPreconAlert[] {
  if (!radar || radar.quietDay || !isFresh(radar.updatedAt, now, OWNED_PRECON_SPOILER_MAX_AGE_MS, true)) return [];
  const updatedAt = radar.updatedAt || '';
  const alerts: OwnedPreconAlert[] = [];

  for (const highlight of radar.highlights || []) {
    const target = explicitPreconTarget(highlight.type_line);
    if (!target || !highlight.name) continue;
    const owner = ownedPrecons.find(entry =>
      entry.setCode.toLowerCase() === target.setCode
      && normalizedDeckSlug(entry.deckSlug) === preconSlug(target.deckName),
    );
    if (!owner) continue;
    const kind: OwnedPreconAlertKind = /mechanic/i.test(highlight.type_line || '') ? 'mechanic' : 'spoiler';
    const label = kind === 'mechanic' ? 'New mechanic' : 'Tailored spoiler';
    alerts.push({
      id: `${kind}:${updatedAt}:${normalizedDeckSlug(owner.deckSlug)}:${normalized(highlight.name)}`,
      kind,
      title: highlight.name,
      detail: `${label} flagged for ${target.deckName} (${target.setCode.toUpperCase()}) in the public spoiler radar. The match was checked against precons marked owned in this browser.`,
      deckName: target.deckName,
      deckHref: deckHref(owner),
      dateLabel: updatedAt,
      sourceLabel: 'Spoiler radar',
      sourceHref: '/spoiler-calendar',
      priceUsd: highlight.usd && Number.isFinite(Number(highlight.usd)) ? Number(highlight.usd) : undefined,
      setCode: highlight.set,
    });
  }

  return alerts.slice(0, 3);
}

export function buildOwnedPreconAlerts(input: {
  ownedPrecons: OwnedPreconAlertOwner[];
  guides: UpgradeGuideForAlert[];
  marketFeed?: PublicMarketFeedForAlert | null;
  spoilerRadar?: SpoilerRadarForAlert | null;
  now?: Date;
}) {
  const now = input.now || new Date();
  const budgetAlerts = matchOwnedPreconBudgetAlerts(input.ownedPrecons, input.guides, input.marketFeed, now);
  const spoilerAlerts = matchOwnedPreconSpoilerAlerts(input.ownedPrecons, input.spoilerRadar, now);
  return [...spoilerAlerts, ...budgetAlerts].slice(0, 6);
}
