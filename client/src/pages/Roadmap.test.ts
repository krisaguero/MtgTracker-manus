import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

describe('product roadmap page', () => {
  it('is registered as a route and shortened to status counters and queues', () => {
    expect(read('client/src/App.tsx')).toContain("<Route path={'/roadmap'} component={Roadmap} />");
    const page = read('client/src/pages/Roadmap.tsx');
    expect(page).toContain('Live Now');
    expect(page).toContain('Up Next');
    expect(page).toContain('Ecosystem Queue');
    expect(page).toContain('href="/privacy"');
    expect(page).toContain('href="/changelog"');
    expect(page).not.toContain('__PRODUCTION_GIT_COMMIT_SHA__');
    expect(page).not.toContain('Major Features &amp; Achievements Timeline');
    expect(page).not.toContain('mtgtracker-box-saved');
  });

  it('keeps roadmap copy concise', () => {
    const page = read('client/src/pages/Roadmap.tsx');
    const visibleCopy = page
      .replace(/^import .*$/gm, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\{[^}]*\}/g, ' ')
      .replace(/['"`;\->{}()=]/g, ' ');
    const words = visibleCopy.split(/\s+/).filter(Boolean);
    expect(words.length).toBeLessThan(700);
  });

  it('moves commit history, developer logs, and data Q&A to /changelog', () => {
    const changelog = read('client/src/pages/Changelog.tsx');
    const history = read('client/src/data/buildHistory.ts');
    expect(read('client/src/App.tsx')).toContain("<Route path={'/changelog'} component={Changelog} />");
    expect(read('client/src/components/SiteFooter.tsx')).toContain('href="/changelog"');
    expect(read('client/src/components/SiteFooter.tsx')).toContain('href="/sitemap"');
    expect(changelog).toContain('CSV import &amp; IndexedDB');
    expect(changelog).toContain('Developer log · Cue skills');
    expect(changelog).toContain('Commit history');
    expect(history).toContain('https://github.com/krisaguero/MtgTracker-manus/pull/50');
    expect(history).toContain('918 tests');
    expect(history).not.toMatch(/Parts? 9|Parts? 10|secret/i);
  });

  it('keeps shared navigation streamlined to five primary items with mobile tabs', () => {
    const navigation = read('client/src/components/InternalPageNav.tsx');
    expect(navigation).toContain("label: 'Decks'");
    expect(navigation).toContain("label: 'Battle Box'");
    expect(navigation).toContain("label: 'Market'");
    expect(navigation).toContain("{ type: 'link', href: '/blog', label: 'Blog' }");
    expect(navigation).toContain("label: 'My Shelf'");
    expect(navigation).toContain('aria-label="Mobile primary navigation"');
    expect(navigation).toContain("label: 'Shelf'");
    expect(navigation).toContain('href="/roadmap"');
    expect(navigation).toContain('href="/sitemap"');
  });
});
