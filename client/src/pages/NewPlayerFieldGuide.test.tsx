import React from 'react';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router, Route } from 'wouter';
import { describe, expect, it } from 'vitest';
import BlogJournal from './BlogJournal';
import articles from '@/data/journalArticles.json';
import { createBlogArticleSeo, renderBlogSeoTags } from '../../../shared/blogSeo';

const slugs = [
  'learn-magic-free-on-mtg-arena-before-buying-cards',
  'five-magic-playstyles-explained-arena-and-in-person',
  'from-screen-to-kitchen-table-digital-habits-vs-paper-magic',
];
const siteOrigin = 'https://mtg-tracker-manus-current.vercel.app';
function page(path: string) {
  return renderToStaticMarkup(<Router ssrPath={path}><Route path="/blog/:slug?" component={BlogJournal} /></Router>);
}

describe('New Player Field Guide public articles', () => {
  const fieldGuide = articles.filter(article => slugs.includes(article.slug));

  it('has three standalone Lane A public records with matching YAML-frontmatter source files', () => {
    expect(fieldGuide.map(article => article.slug)).toEqual(slugs);
    expect(fieldGuide.map(article => article.part)).toEqual([1, 2, 3]);
    for (const article of fieldGuide) {
      expect(article.title).not.toMatch(/^New Player Field Guide\s+Part\s+\d+:/);
      expect(article.series).toBe('New Player Field Guide');
      expect(article.date).toBe('2026-12-31');
      expect(article.publishedAt).toBe(article.date);
      expect(article.lane).toBe('A');
      expect(article.draft).toBe(false);
      expect(article.status).toBe('published');
      expect(article.dateLabel).toContain('Published');
      expect(article.canonical).toBe(`/blog/${article.slug}`);
      expect(article.tags).toBeDefined();
      expect(article.tags?.length ?? 0).toBeGreaterThan(0);
      expect(article.dek).toBe(article.summary);

      const source = readFileSync(resolve(process.cwd(), 'docs/blog-drafts', `${article.slug}.md`), 'utf8');
      const match = source.match(/^---\n([\s\S]*?)\n---\n\n([\s\S]*)$/);
      expect(match).not.toBeNull();
      const frontmatter = match![1];
      const body = match![2].trim();
      for (const key of ['title', 'dek', 'slug', 'series', 'part', 'date', 'canonical', 'tags', 'og_image', 'status']) {
        expect(frontmatter).toMatch(new RegExp(`^${key}:`, 'm'));
      }
      expect(frontmatter).toContain(`slug: "${article.slug}"`);
      expect(frontmatter).toContain(`canonical: "${article.canonical}"`);
      expect(frontmatter).toContain(`og_image: "${article.ogImage}"`);
      expect(frontmatter).toContain('status: "published"');
      expect(body).toBe(article.body.trim());
      const ogImage = article.ogImage;
      expect(ogImage).toBeDefined();
      expect(ogImage ? existsSync(resolve(process.cwd(), 'client/public', ogImage.slice(1))) : false).toBe(true);
    }
  });

  it('lists the articles publicly and includes each canonical URL in sitemap and RSS', () => {
    const hub = page('/blog');
    const sitemap = readFileSync(resolve(process.cwd(), 'client/public/sitemap.xml'), 'utf8');
    const rss = readFileSync(resolve(process.cwd(), 'client/public/rss.xml'), 'utf8');
    for (const article of fieldGuide) {
      expect(hub).toContain(article.title);
      expect(hub).toContain(`/blog/${article.slug}`);
      expect(hub).toContain(`src="${article.ogImage}"`);
      expect(sitemap).toContain(`/blog/${article.slug}`);
      expect(rss).toContain(article.title);
      expect(rss).toContain(`/blog/${article.slug}`);

      const html = page(`/blog/${article.slug}`);
      expect(html).toContain(article.title);
      expect(html).toContain('Published article / journal');
      expect(html).toContain('Field Notes · No Login Required');
      expect(html).not.toContain('Owner-review draft');
      expect(html).toContain('Fan Content Policy Notice');
      expect(html).not.toContain('journal-cover');
      expect(html).not.toContain('google.com/search?q=%2Fbattle-box');
      expect(article.body.trim()).toMatch(/© Wizards of the Coast LLC\.$/);
      expect(article.body).not.toMatch(/\$\s*\d/);
    }
  });

  it('adds a decorative, ungated Zine header to each published guide without price or affiliate links', () => {
    const flareByPart: Record<number, string> = {
      1: '/images/zine/flare-tabletop-coffee-mug-320.webp',
      2: '/images/zine/flare-starburst-spark-320.webp',
      3: '/images/zine/flare-fanned-deck-badge-320.webp',
    };
    for (const article of fieldGuide) {
      const src = flareByPart[article.part ?? 0];
      if (!src) throw new Error(`Missing flare mapping for published part ${article.part}`);
      const html = page(`/blog/${article.slug}`);
      expect(html).toContain('journal-hero--new-player');
      expect(html).toContain(`src="${src}"`);
      expect(html).toContain(`New Player Field Guide · Part ${article.part}`);
      expect(html).toContain('alt=""');
      expect(html).not.toMatch(/href="[^"]*(?:tcgplayer|affiliate)/i);
      expect(existsSync(resolve(process.cwd(), 'client/public', src.slice(1)))).toBe(true);
    }
  });

  it('emits unique canonical, indexable, Open Graph, and Twitter image metadata for each public article', () => {
    const metadata = fieldGuide.map(article => createBlogArticleSeo(article));
    expect(new Set(metadata.map(item => item.title)).size).toBe(3);
    expect(new Set(metadata.map(item => item.description)).size).toBe(3);
    expect(new Set(metadata.map(item => item.canonicalUrl)).size).toBe(3);
    expect(new Set(metadata.map(item => item.imageUrl)).size).toBe(3);
    for (let i = 0; i < fieldGuide.length; i += 1) {
      const article = fieldGuide[i];
      const item = metadata[i];
      expect(item.canonicalUrl).toBe(`${siteOrigin}${article.canonical}`);
      expect(item.publishedAt).toBe(article.date);
      expect(item.robots).toBe('index,follow,max-image-preview:large');
      expect(item.imageUrl).toBe(`${siteOrigin}${article.ogImage}`);
      const tags = renderBlogSeoTags(item);
      expect(tags).toContain(`property="og:title" content="${article.title} | MTG Tracker"`);
      expect(tags).toContain(`property="og:description" content="${article.dek}"`);
      expect(tags).toContain(`property="og:image" content="${siteOrigin}${article.ogImage}"`);
      expect(tags).toContain(`name="twitter:image" content="${siteOrigin}${article.ogImage}"`);
      expect(tags).toContain('name="twitter:card" content="summary_large_image"');
      expect(tags).not.toContain('Owner-review draft');
    }
  });

  it('uses the verified internal Battle Box route and never links private Parts 9–10', () => {
    for (const slug of [slugs[0], slugs[2]]) {
      const html = page(`/blog/${slug}`);
      expect(html).toContain('href="/battle-box"');
      expect(html).not.toMatch(/Part(?:s)?\s*9(?:–|-)10/i);
    }
    for (const article of fieldGuide) {
      expect(article.body).not.toContain('google.com/search');
      expect(article.body).not.toMatch(/\/blog\/[^\s)]*(?:part-9|part-10)/i);
    }
  });
});
