import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

describe('product roadmap page', () => {
  it('is registered as a route and linked from shared navigation', () => {
    expect(read('client/src/App.tsx')).toContain("<Route path={'/roadmap'} component={Roadmap} />");
    const navigation = read('client/src/components/InternalPageNav.tsx');
    expect(navigation).toContain('href="/roadmap"');
    expect(navigation).toContain('>Roadmap</Link>');
  });

  it('separates shipped features, the privacy boundary, staging, and planned work', () => {
    const page = read('client/src/pages/Roadmap.tsx');
    expect(page).toContain('Implemented surfaces');
    expect(page).toContain('Production privacy boundary');
    expect(page).toContain('Production schema · staging checks remain separate');
    expect(page).toContain('Not implemented · proposals');
    expect(page).toContain('__PRODUCTION_GIT_COMMIT_SHA__');
    expect(page).not.toContain('75a8455');
    expect(page).toContain('reported 38');
    expect(page).toContain('primary Supabase project');
    expect(page).toContain('order/proxy queues');
    expect(page).toContain('BYOK keys');
    expect(page).toContain('duplicate card names and counts only');
    expect(page).toContain('This page does not claim those source milestones are deployed.');
  });

  it('records the shipped My Shelf features and remaining account-linking prerequisite', () => {
    const page = read('client/src/pages/Roadmap.tsx');
    expect(page).toContain('Private inventory snapshots and safe pod access/trades');
    expect(page).toContain('ecfca46');
    expect(page).toContain('changed-CSV replacement confirmation');
    expect(page).toContain('two-party trade approval/completion');
    expect(page).toContain('true single sign-on');
    expect(page).toContain('not active for sharing');
    expect(page).toContain('scan-derived holdings');
    expect(page).toContain('href: "/shelf"');
  });

  it('explains CSV scale and proposes an opt-in aggregate community watchlist', () => {
    const page = read('client/src/pages/Roadmap.tsx');
    expect(page).toContain('IndexedDB locally');
    expect(page).toContain('handle quota errors explicitly');
    expect(page).toContain('aggregate card-level watcher counts and changes over time—not usernames, personal watchlists, collection contents, or who owns a card');
    expect(page).toContain('Names, account IDs, collection ownership, and each person’s');
    expect(page).toContain('private watchlist would never appear in the public view.');
    expect(page).toContain('not currently shared with other users');
  });

  it('links the public Deck Matrix from Commander navigation and the shipped roadmap', () => {
    const navigation = read('client/src/components/InternalPageNav.tsx');
    const page = read('client/src/pages/Roadmap.tsx');
    expect(navigation).toContain("{ href: '/deck-matrix', label: 'Deck Matrix' }");
    expect(page).toContain('title: "Public Deck Matrix"');
    expect(page).toContain('href: "/deck-matrix"');
    expect(page).toContain('Open the Deck Matrix');
  });

  it('tracks Cue skill work by status without claiming measured performance gains', () => {
    const page = read('client/src/pages/Roadmap.tsx');
    const dataStart = page.indexOf('const cueSkillLog');
    const dataEnd = page.indexOf('type VerifiedMilestone', dataStart);
    const logData = page.slice(dataStart, dataEnd);
    const start = page.indexOf('<section aria-labelledby="cue-skill-log-heading"');
    const end = page.indexOf('<section aria-labelledby="timeline-heading"', start);
    const section = page.slice(start, end);
    expect(dataStart).toBeGreaterThanOrEqual(0);
    expect(dataEnd).toBeGreaterThan(dataStart);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    expect(section).toContain('Seven new playbooks, tracked by result');
    expect(logData).toContain('my-stuff-a11y-privacy-qa');
    expect(logData).toContain('supabase-postgres-best-practices');
    expect(logData).toContain('supabase-rls-policies');
    expect(logData).toContain('mtg-daily-pricing-sync');
    expect(logData).toContain('shareability-and-og-cards');
    expect(logData).toContain('schema-versioning-and-extensibility');
    expect(logData).toContain('repo-agents-md-and-feature-intake');
    expect(logData).toContain('918 tests');
    expect(logData).toContain('27/27');
    expect(logData).toContain('fresh rerun could not start');
    expect(logData).toContain('No code or PR was created');
    expect(logData).toContain('Audit in progress');
    expect(section).toContain('no before/after benchmark has been collected');
    expect(logData).toContain('https://github.com/krisaguero/MtgTracker-manus/pull/50');
    expect(logData).not.toMatch(/private inventory|raw scans|Parts? 9|Parts? 10|secret/i);
  });

  it('records the separate Battle Box and Brawlternatives status while keeping shared submissions as future work', () => {
    const page = read('client/src/pages/Roadmap.tsx');
    expect(page).toContain('non-Commander 9-deck Battle Box');
    expect(page).toContain('Brawlternatives are separate');
    expect(page).toContain('Shared Battle Box review & publishing backend');
    expect(page).toContain('Expand Brawlternatives');
    expect(page).toContain('not official Magic Brawl');
    expect(page).toContain('remixes must preserve the original author’s credit');
    expect(page).toContain('Supabase settings and schema are unchanged');
    expect(page).toContain('does not publish');
  });
});
