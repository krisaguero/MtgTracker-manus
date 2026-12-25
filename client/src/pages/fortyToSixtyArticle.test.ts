import { describe, expect, it } from 'vitest';
import articles from '../data/journalArticles.json';

describe('public 40-to-60 Battle Box guide', () => {
  const article = articles.find(item => item.slug === 'the-40-to-60-card-battle-box');

  it('keeps the Core 40, Phase 2 packet, and Synergy 60 math aligned', () => {
    expect(article).toBeDefined();
    const body = article!.body;
    expect(body).toContain('24 spells / 16 lands');
    expect(body).toContain('12 higher-impact spells and 8 matching lands');
    expect(body).toContain('36/24 skeletons');
    expect(body).toContain('16/40 = 40%');
    expect(body).toContain('24/60 = 40%');
  });

  it('keeps the land-ratio statement from promising flood-free games', () => {
    const body = article!.body;
    expect(body).toContain('not proof of flood-free draws');
    expect(body).toContain('curve, color requirements, shuffle variance, and playtesting still matter');
  });
});
