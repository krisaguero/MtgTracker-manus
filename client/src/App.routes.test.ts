import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('application route map', () => {
  it('registers Dupe-Decks before the dynamic set-code route', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/App.tsx'), 'utf8');
    const dupeDecksIndex = source.indexOf('path="/dupe-decks"');
    const dynamicSetIndex = source.indexOf("path={'/:setCode'}");
    expect(dupeDecksIndex).toBeGreaterThan(-1);
    expect(dynamicSetIndex).toBeGreaterThan(-1);
    expect(dupeDecksIndex).toBeLessThan(dynamicSetIndex);
  });

  it('mounts one shared navigation and resets scroll on route changes', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/App.tsx'), 'utf8');
    expect(source).toContain('<InternalPageNav />');
    expect(source).toContain('function RouteScrollReset()');
    expect(source).toContain('window.scrollTo({ top: 0, left: 0, behavior: \'auto\' })');
    expect(source).toContain('window.history.scrollRestoration = \'manual\'');
  });

  it('loads the homepage as its own route chunk', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/App.tsx'), 'utf8');
    expect(source).toContain("const Home = lazyWithRetry(() => import('./pages/Home'))");
  });

  it('keeps the market-today route connected to the chronological brief page', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/App.tsx'), 'utf8');
    expect(source).toContain('<Route path="/market-today" component={TodayMarketBrief} />');
    expect(readFileSync(resolve(process.cwd(), 'client/src/pages/TodayMarketBrief.tsx'), 'utf8')).toContain('getChronologicalMarketPosts');
  });

  it('serves dated market articles separately from the generic date-key report route', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/App.tsx'), 'utf8');
    const genericReportRoute = source.indexOf('path="/market-report/:dateKey"');
    expect(genericReportRoute).toBeGreaterThan(-1);
    for (const route of ['/market-report/october-05-daily-market-movers', '/market-report/october-11-daily-market-movers', '/market-report/october-15-30-signal-brief', '/market-report/november-06-30-signal-brief', '/market-report/star-trek-market-watch-2026-11-07']) {
      const routeIndex = source.indexOf(`path="${route}"`);
      expect(routeIndex).toBeGreaterThan(-1);
      expect(routeIndex).toBeLessThan(genericReportRoute);
    }
  });

  it('mounts the new player-goal and market hub routes before the dynamic set route', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/App.tsx'), 'utf8');
    const dynamicSetIndex = source.indexOf("path={'/:setCode'}");
    for (const route of ['/deck-workshop', '/limited', '/markets']) {
      const routeIndex = source.indexOf(`path={'${route}'}`);
      expect(routeIndex).toBeGreaterThan(-1);
      expect(routeIndex).toBeLessThan(dynamicSetIndex);
    }
  });

  it('registers the private Deck Brewery route and public brewery navigation links', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/App.tsx'), 'utf8');
    const dynamicSetIndex = source.indexOf("path={'/:setCode'}");
    const publicBreweryIndex = source.indexOf("path={'/deck-brewery/reviews'}");
    const publicBreweryDetailIndex = source.indexOf('path="/deck-brewery/reviews/:reviewSlug"');
    const showdownsIndex = source.indexOf("path={'/deck-brewery/matchups'}");
    const showdownsDetail = source.indexOf('path="/deck-brewery/matchups/:matchupSlug"');
    const breweryIndex = source.indexOf("path={'/deck-brewery'}");
    expect(publicBreweryIndex).toBeGreaterThan(-1);
    expect(publicBreweryIndex).toBeLessThan(breweryIndex);
    expect(publicBreweryDetailIndex).toBeGreaterThan(-1);
    expect(publicBreweryDetailIndex).toBeLessThan(breweryIndex);
    expect(publicBreweryDetailIndex).toBeLessThan(dynamicSetIndex);
    expect(showdownsIndex).toBeGreaterThan(-1);
    expect(showdownsIndex).toBeLessThan(breweryIndex);
    expect(showdownsDetail).toBeGreaterThan(-1);
    expect(showdownsDetail).toBeLessThan(breweryIndex);
    expect(showdownsDetail).toBeLessThan(dynamicSetIndex);
    expect(breweryIndex).toBeGreaterThan(-1);
    expect(breweryIndex).toBeLessThan(dynamicSetIndex);
    const navigation = readFileSync(resolve(process.cwd(), 'client/src/components/InternalPageNav.tsx'), 'utf8');
    expect(navigation).toContain("href: '/deck-brewery/reviews', label: 'Deck Brewery Reviews'");
    expect(navigation).toContain("href: '/deck-brewery/matchups', label: 'Brewery Matchups'");
    const brewery = readFileSync(resolve(process.cwd(), 'client/src/pages/DeckBrewery.tsx'), 'utf8');
    expect(brewery).toContain('Your private Brewery shelf is empty');
  });

  it('registers the owner-gated Alesha matrix and five private variants before the generic deck route', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/App.tsx'), 'utf8');
    const matrixRoute = source.indexOf('path="/private-deck-brewery/1566332"');
    const childRoute = source.indexOf('path="/private-deck-brewery/1566332/variant/:variantSlug"');
    const genericRoute = source.indexOf('path="/private-deck-brewery/:deckboxId"');
    expect(source).toContain("const PrivateAleshaConnectorPage = lazyWithRetry(() => import('@/pages/PrivateAleshaConnectorPage'))");
    expect(matrixRoute).toBeGreaterThan(-1);
    expect(childRoute).toBeGreaterThan(-1);
    expect(childRoute).toBeLessThan(matrixRoute);
    expect(matrixRoute).toBeLessThan(genericRoute);
    expect(childRoute).toBeLessThan(genericRoute);
    const connector = readFileSync(resolve(process.cwd(), 'client/src/pages/PrivateAleshaConnectorPage.tsx'), 'utf8');
    expect(connector).toContain('loadPrivateAleshaConnector(config)');
    expect(connector).toContain('if (phase === \'error\') return');
    expect(connector).toContain('role="alert"');
    expect(connector).not.toContain("phase === 'error' ? 'signed-out'");
    const variants = readFileSync(resolve(process.cwd(), 'client/src/lib/privateAlesha.ts'), 'utf8');
    for (const slug of ['recursive-etb-toolbox', 'tokens-sacrifice', 'counter-chaos', 'goblin-parade-combat', 'discard-graveyard']) {
      expect(variants).toContain(`slug: '${slug}'`);
    }
    const sitemap = readFileSync(resolve(process.cwd(), 'client/public/sitemap.xml'), 'utf8');
    expect(sitemap).not.toContain('/private-deck-brewery/1566332');
    expect(sitemap).not.toContain('/variant/');
    const articles = JSON.parse(readFileSync(resolve(process.cwd(), 'client/src/data/journalArticles.json'), 'utf8')) as Array<{ slug: string; body: string; decklist?: unknown }>;
    const aleshaArticle = articles.find((article) => article.slug === 'alesha-as-a-switchboard-five-whacky-routes-through-one-friends-brew');
    expect(aleshaArticle).toBeDefined();
    expect(aleshaArticle).not.toHaveProperty('decklist');
    for (const privateCard of ['Recruiter of the Guard', 'Ravenous Chupacabra', 'Goblin Bombardment', 'Hex Parasite', 'Mardu Ascendancy', 'Waste Not']) {
      expect(aleshaArticle?.body).not.toContain(privateCard);
    }
  });

  it('registers the public Deck Matrix as a lazy route before the dynamic set route', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/App.tsx'), 'utf8');
    const dynamicSetIndex = source.indexOf("path={'/:setCode'}");
    expect(source).toContain("const DeckMatrix = lazyWithRetry(() => import('@/pages/DeckMatrix'))");
    const matrixIndex = source.indexOf("path={'/deck-matrix'}");
    expect(matrixIndex).toBeGreaterThan(-1);
    expect(matrixIndex).toBeLessThan(dynamicSetIndex);
  });

  it('registers the public Deck Gallery, WIP, and Robogles routes before the dynamic set route', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/App.tsx'), 'utf8');
    const dynamicSetIndex = source.indexOf("path={'/:setCode'}");
    const detailRouteIndex = source.indexOf('path="/deck-gallery/:deckId"');
    for (const route of ['/deck-gallery', '/deck-gallery/wip', '/deck-gallery/robogles', '/deck-gallery/concepts']) {
      const routeIndex = source.indexOf(`path={'${route}'}`);
      expect(routeIndex).toBeGreaterThan(-1);
      expect(routeIndex).toBeLessThan(detailRouteIndex);
      expect(routeIndex).toBeLessThan(dynamicSetIndex);
    }
    expect(detailRouteIndex).toBeGreaterThan(-1);
    expect(detailRouteIndex).toBeLessThan(dynamicSetIndex);
    expect(source).toContain("const DeckGallery = lazyWithRetry(() => import('@/pages/DeckGallery'))");
    expect(source).toContain("const DeckGalleryConcepts = lazyWithRetry(() => import('@/pages/DeckGalleryConcepts'))");
    expect(source).toContain("const DeckGalleryDetail = lazyWithRetry(() => import('@/pages/DeckGalleryDetail'))");
    const navigation = readFileSync(resolve(process.cwd(), 'client/src/components/InternalPageNav.tsx'), 'utf8');
    expect(navigation).toContain("href: '/deck-gallery', label: 'Deck Archive'");
    const gallery = readFileSync(resolve(process.cwd(), 'client/src/pages/DeckGallery.tsx'), 'utf8');
    expect(gallery).toContain('href: "/deck-gallery/wip"');
    expect(gallery).toContain('href: "/deck-gallery/robogles"');
    const concepts = readFileSync(resolve(process.cwd(), 'client/src/components/SharedConceptShelf.tsx'), 'utf8');
    expect(concepts).toContain('href="/deck-gallery/concepts"');
  });

  it('registers the retro Battle Box output and its separate method article', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/App.tsx'), 'utf8');
    const dynamicSetIndex = source.indexOf("path={'/:setCode'}");
    for (const route of ['/battle-box', '/classic-duel-boxes', '/brawl-box', '/battle-box-method', '/battle-box-proxy-print']) {
      const routeIndex = source.indexOf(`path="${route}"`);
      expect(routeIndex).toBeGreaterThan(-1);
      expect(routeIndex).toBeLessThan(dynamicSetIndex);
    }
    const navigation = readFileSync(resolve(process.cwd(), 'client/src/components/InternalPageNav.tsx'), 'utf8');
    expect(navigation).toContain("href: '/classic-duel-boxes', label: 'Classic Duel Boxes'");
    expect(source).toContain('<SiteFooter />');
  });

  it('features the current editorial and deck-release homepage section', () => {
    const home = readFileSync(resolve(process.cwd(), 'client/src/pages/Home.tsx'), 'utf8');
    const battleBox = readFileSync(resolve(process.cwd(), 'client/src/pages/BattleBoxDeckDetail.tsx'), 'utf8');
    const navigation = readFileSync(resolve(process.cwd(), 'client/src/components/InternalPageNav.tsx'), 'utf8');
    expect(home).toContain('Recent Articles &amp; Deck Releases');
    expect(home).toContain('Featured Deck Releases');
    expect(home).toContain('href="/battle-box"');
    expect(battleBox).toMatch(/same static list\s+for every visitor/);
    expect(battleBox).toMatch(/submissions and remixes must retain their original author\s+and source credit/);
    expect(navigation).toContain("href: '/battle-box', label: 'Battle Box'");
  });
  it('registers the Arena and sitemap before the dynamic set route and in navigation and XML', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/App.tsx'), 'utf8');
    const navigation = readFileSync(resolve(process.cwd(), 'client/src/components/InternalPageNav.tsx'), 'utf8');
    const sitemap = readFileSync(resolve(process.cwd(), 'client/src/pages/SiteMap.tsx'), 'utf8');
    const xml = readFileSync(resolve(process.cwd(), 'client/public/sitemap.xml'), 'utf8');
    const dynamicSetIndex = source.indexOf("path={'/:setCode'}");
    for (const route of ['/arena-duel', '/sitemap']) {
      const routeIndex = source.indexOf(`path="${route}"`);
      expect(routeIndex).toBeGreaterThan(-1);
      expect(routeIndex).toBeLessThan(dynamicSetIndex);
      expect(navigation).toContain(`href: '${route}'`);
      expect(xml).toContain(`https://mtg-tracker-manus-current.vercel.app${route}</loc>`);
    }
    expect(sitemap).toContain("href: '/arena-duel'");
    for (const privateRoute of ['/private-deck-brewery', '/deck-brewery', '/shelf']) {
      expect(xml).not.toContain(`https://mtg-tracker-manus-current.vercel.app${privateRoute}</loc>`);
    }
  });
  it('features Brawlternatives on its dedicated page and keeps local how-to resources linked', () => {
    const brawlPage = readFileSync(resolve(process.cwd(), 'client/src/pages/BrawlBox.tsx'), 'utf8');
    const navigation = readFileSync(resolve(process.cwd(), 'client/src/components/InternalPageNav.tsx'), 'utf8');
    expect(brawlPage).toContain('not official Magic Brawl');
    expect(brawlPage).toContain('Brawlternatives');
    expect(navigation).toContain("href: '/brawl-box', label: 'Brawl Box'");
    expect(navigation).toContain("href: '/battle-box-proxy-print', label: 'Proxy-Print How-To'");
  });
  it('registers the published Blog/Journal hub and its three approved articles', () => {
    const source = readFileSync(resolve(process.cwd(), 'client/src/App.tsx'), 'utf8');
    const dynamicSetIndex = source.indexOf("path={'/:setCode'}");
    for (const route of ['/blog', '/blog/:slug']) {
      const routeIndex = source.indexOf(`path="${route}"`);
      expect(routeIndex).toBeGreaterThan(-1);
      expect(routeIndex).toBeLessThan(dynamicSetIndex);
    }
    const blog = readFileSync(resolve(process.cwd(), 'client/src/pages/BlogJournal.tsx'), 'utf8');
    expect(blog).toContain('Published article / journal');
    expect(blog).not.toContain('Local review draft');
    expect(blog).not.toContain('not published');
    const articles = readFileSync(resolve(process.cwd(), 'client/src/data/journalArticles.json'), 'utf8');
    expect(articles).toContain('remote-play-shuffle-tests');
    expect(blog).toContain('brawlternative-shelf-roundup');
    expect(blog).toContain('battle-box-october-17-recap');
    expect(blog).not.toContain('Phantasy Codex');
  });
});
