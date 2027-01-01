import { describe, expect, it } from 'vitest';
import {
  DEFAULT_OG_IMAGE,
  SITE_ORIGIN,
  absoluteSiteUrl,
  buildBlogAlertPayload,
  findChangedPublishedArticles,
  sanitizePublicText,
  validateBlogAlertPayload,
} from './notify-blog-discord.mjs';

const PUBLISHED = {
  slug: 'sample-post',
  title: 'Sample Post',
  summary: 'A short summary.',
  dek: 'A short summary.',
  category: 'Getting Started',
  series: 'New Player Field Guide',
  ogImage: '/og/blog-part01-learn-magic-free-arena-woodcut.jpg',
  tags: ['mtg-arena', 'new-players'],
  draft: false,
};

describe('Discord blog alert payload', () => {
  it('builds a rich embed with absolute cover image, live URL, fields, and footer', () => {
    const payload = buildBlogAlertPayload(PUBLISHED);
    const embed = payload.embeds[0];
    expect(embed.url).toBe(`${SITE_ORIGIN}/blog/sample-post`);
    expect(embed.image.url).toBe(`${SITE_ORIGIN}/og/blog-part01-learn-magic-free-arena-woodcut.jpg`);
    expect(embed.thumbnail.url).toBe(embed.image.url);
    expect(embed.fields).toContainEqual(expect.objectContaining({ name: 'Author' }));
    expect(embed.fields).toContainEqual(expect.objectContaining({ name: 'Series', value: 'New Player Field Guide' }));
    expect(embed.fields).toContainEqual(expect.objectContaining({ name: 'Category', value: 'Getting Started' }));
    expect(embed.fields).toContainEqual(expect.objectContaining({ name: 'Tags', value: 'mtg-arena, new-players' }));
    expect(embed.footer.text).toContain('DeckTune');
    expect(payload.allowed_mentions).toEqual({ parse: [] });
    expect(validateBlogAlertPayload(payload)).toEqual({ ok: true, errors: [] });
  });

  it('falls back to the default OG image when a post has no cover', () => {
    const payload = buildBlogAlertPayload({ ...PUBLISHED, ogImage: undefined });
    expect(payload.embeds[0].image.url).toBe(absoluteSiteUrl(DEFAULT_OG_IMAGE));
    expect(validateBlogAlertPayload(payload).ok).toBe(true);
  });

  it('scrubs emails, owner handle, inventory counts, and mass mentions', () => {
    const payload = buildBlogAlertPayload({
      ...PUBLISHED,
      title: 'krisaguero @everyone update',
      dek: 'Contact owner@example.com — 362 copies owned.',
    });
    const serialized = JSON.stringify(payload);
    expect(serialized).not.toMatch(/owner@example\.com/);
    expect(serialized).not.toMatch(/krisaguero/i);
    expect(serialized).not.toMatch(/362 copies/i);
    expect(serialized).not.toMatch(/@everyone/);
    expect(validateBlogAlertPayload(payload).ok).toBe(true);
    expect(sanitizePublicText('a@b.co 12 cards owned')).not.toMatch(/@|12 cards owned/);
  });

  it('only selects newly published or changed published articles', () => {
    const previous = [PUBLISHED, { ...PUBLISHED, slug: 'draft-post', draft: true }];
    const current = [
      { ...PUBLISHED, title: 'Sample Post Updated' },
      { ...PUBLISHED, slug: 'brand-new', draft: false },
      { ...PUBLISHED, slug: 'still-draft', draft: true },
    ];
    const changed = findChangedPublishedArticles(previous, current);
    expect(changed.map((article) => article.slug)).toEqual(['sample-post', 'brand-new']);
  });
});
