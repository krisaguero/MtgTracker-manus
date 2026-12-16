import { describe, expect, it } from 'vitest';
import {
  buildOwnedPreconAlerts,
  filterPublicSpoilerHighlights,
  isPreconTargetedSpoiler,
  matchOwnedPreconBudgetAlerts,
  matchOwnedPreconSpoilerAlerts,
  type PublicMarketFeedForAlert,
  type SpoilerRadarForAlert,
  type UpgradeGuideForAlert,
} from './ownedPreconAlerts';

const owned = [{ deckSlug: 'doom-prevails', setCode: 'msc', setName: 'Marvel Super Heroes' }];
const guides: UpgradeGuideForAlert[] = [{
  setCode: 'msc',
  deckName: 'Doom Prevails',
  picks: [{ name: 'Mysterio, Master of Illusion', reason: 'Adds Villain bodies to the deck.' }],
  sourceUrls: ['https://example.test/upgrade-guide'],
}];
const feed: PublicMarketFeedForAlert = {
  generatedAt: '2026-12-15T20:00:00.000Z',
  categories: [{ items: [{
    id: 'signal-1',
    name: 'Mysterio, Master of Illusion',
    setCode: 'spm',
    setName: 'Marvel Spider-Man',
    collectorNumber: '37',
    currentUsd: 0.32,
    percentChange: 2.5,
    sourceCount: 2,
    lastUpdated: '2026-12-15T20:00:00.000Z',
    scryfallSearchUrl: 'https://scryfall.com/search?q=mysterio',
  }] }],
};
const radar: SpoilerRadarForAlert = {
  updatedAt: '2026-12-15',
  highlights: [{
    name: 'Flow: zero-cost filtering',
    set: 'sos',
    set_name: 'Secrets of Strixhaven',
    type_line: 'Old Deck New Mechanic · Pair with Doom Prevails [MSC]',
  }],
};

const now = new Date('2026-12-16T08:00:00.000Z');

describe('owned precon homepage alerts', () => {
  it('matches an affordable, guide-backed market signal only to the owned precon', () => {
    const alerts = matchOwnedPreconBudgetAlerts(owned, guides, feed, now);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      kind: 'budget-add',
      title: 'Mysterio, Master of Illusion',
      deckName: 'Doom Prevails',
      priceUsd: 0.32,
      dateLabel: '2026-12-15',
      sourceHref: 'https://example.test/upgrade-guide',
    });
  });

  it('requires the exact owned precon identity and a market price at or below the cap', () => {
    const wrongDeck = [{ deckSlug: 'avengers-assemble', setCode: 'msc' }];
    const overBudget: PublicMarketFeedForAlert = {
      ...feed,
      categories: [{ items: [{ ...feed.categories![0].items![0], currentUsd: 3.01 }] }],
    };
    const wrongDeckAlerts = matchOwnedPreconBudgetAlerts(wrongDeck, guides, feed, now);
    const overBudgetAlerts = matchOwnedPreconBudgetAlerts(owned, guides, overBudget, now);
    expect(wrongDeckAlerts).toEqual([]);
    expect(overBudgetAlerts).toEqual([]);
  });

  it('filters sharp upward spikes and stale daily market data', () => {
    const spiking: PublicMarketFeedForAlert = {
      ...feed,
      categories: [{ items: [{ ...feed.categories![0].items![0], percentChange: 15.01 }] }],
    };
    const stale: PublicMarketFeedForAlert = { ...feed, generatedAt: '2026-12-12T08:00:00.000Z' };
    expect(matchOwnedPreconBudgetAlerts(owned, guides, spiking, now)).toEqual([]);
    expect(matchOwnedPreconBudgetAlerts(owned, guides, stale, now)).toEqual([]);
  });

  it('shows a tailored mechanic only when the explicitly targeted precon is marked owned', () => {
    const alerts = matchOwnedPreconSpoilerAlerts(owned, radar, now);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      kind: 'mechanic',
      title: 'Flow: zero-cost filtering',
      deckName: 'Doom Prevails',
      sourceHref: '/spoiler-calendar',
    });
    expect(matchOwnedPreconSpoilerAlerts([], radar, now)).toEqual([]);
  });

  it('identifies targeted spoiler labels so the public homepage can omit deck-specific text', () => {
    expect(isPreconTargetedSpoiler(radar.highlights?.[0])).toBe(true);
    expect(isPreconTargetedSpoiler({ name: 'Generic preview', type_line: 'Creature — Wizard' })).toBe(false);
    expect(filterPublicSpoilerHighlights([
      radar.highlights![0],
      { name: 'Generic preview', type_line: 'Creature — Wizard' },
    ])).toEqual([{ name: 'Generic preview', type_line: 'Creature — Wizard' }]);
  });

  it('combines spoiler and daily market matches into a compact homepage stack', () => {
    const alerts = buildOwnedPreconAlerts({ ownedPrecons: owned, guides, marketFeed: feed, spoilerRadar: radar, now });
    expect(alerts.map(alert => alert.kind)).toEqual(['mechanic', 'budget-add']);
  });
});
