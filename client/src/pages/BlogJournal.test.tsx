import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router, Route } from 'wouter';
import { describe, expect, it } from 'vitest';
import BlogJournal from './BlogJournal';
import { headingId } from '@/components/JournalReading';
import articles from '@/data/journalArticles.json';
import automatedArticles from '@/data/automatedSpoilerArticles.json';
import marketReports from '@/data/marketJournalReports.json';
import marketBacklog from '@/data/marketWatchBacklog.json';
import { brawlDecks, brawlProposedDecks } from '@/lib/brawlDecks';
import { retroBattleBoxDecks } from '@/lib/retroBattleBox';
import { BuyOnlinePanel } from '@/components/BuyOnlinePanel';
import { createBlogArticleSeo, renderBlogSeoHtml } from '../../../shared/blogSeo';

function page(path: string) { return renderToStaticMarkup(<Router ssrPath={path}><Route path="/blog/:slug?" component={BlogJournal} /></Router>); }
function prose(html: string) { return html.match(/<article\b[^>]*class="[^"]*\bjournal-prose\b[^"]*"[^>]*>[\s\S]*?<\/article>/)?.[0] ?? ''; }
const nauctisSlugs = ['nauctis-casual-tables-preview', 'why-bigger-graveyards-make-better-games', 'sea-monster-rules-smooth-table-nights'];
describe('published journal', () => {
  it('promotes weekly desks and collapses the daily evidence archive', () => {
    const html = page('/blog');
    expect(html).toContain('Published article / journal');
    expect(html).toContain('October 18, 2026 · Published');
    expect(html).not.toContain('Local review draft');
    expect(html).not.toContain('not published');
    expect(html).toContain('Daily Market Watch evidence archive');
    expect(html).toContain('Weekly Market Desk');
    expect(html).toContain('market-week-');
    expect(html).toContain('Separate chart dashboards');
    for (const date of ['2026-09-14','2026-10-05','2026-10-11','2026-10-15','2026-10-16']) expect(html).toContain(date);
    for (const report of marketReports) expect(html).toContain(`href="/blog/market-watch-${report.date}"`);
    for (const desk of marketBacklog.weekly) expect(html).toContain(`href="/blog/market-week-${desk.week}"`);
    expect(html).toContain('<details>');
    expect(html).not.toContain('href="/market-watch?date=');
  });
  it('shows the newest editorial posts first and uses landscape Star Trek covers', () => {
    const html = page('/blog');
    expect(html.indexOf('The Star Trek resource desk: campaign box and Brawlternative builds')).toBeLessThan(html.indexOf('How a restock alert helped me find a Reality Fracture Secret Lair bundle'));
    for (const slug of ['star-trek-before-launch-market-watch-2026-11-07', 'star-trek-potential-movers-play-first-2026-11-08', 'star-trek-campaign-and-brawlternative-resource-guide-2026-11-10', 'star-trek-four-missions-deck-idea-2026-11-10']) {
      const article = page(`/blog/${slug}`);
      expect(article).toContain('journal-cover--art');
      expect(article).toContain('version=art_crop');
    }
  });

  it('publishes the beginner guide with its source links and Sol Ring cover art', () => {
    const html = page('/blog/welcome-to-magic-the-gathering');
    expect(html).toContain('So, What Is Magic: The Gathering? A New Friend’s Guide');
    expect(html).toContain('https://magic.wizards.com/en/how-to-play');
    expect(html).not.toContain('https://www.sba.gov/business-guide/plan-your-business/market-research-competitive-analysis');
    expect(html).not.toContain('https://www.shopify.com/blog/product-strategy');
    expect(html).toContain('https://magic.wizards.com/en/mtgarena/getting-started');
    expect(html).toContain('Every deck has a game plan');
    expect(html).toContain('What does this deck want to do?');
    expect(html).toContain('Start with one idea, see how it plays, then make a small change and try again.');
    expect(articles.find(article => article.slug === 'welcome-to-magic-the-gathering')?.summary).toContain('with a Daft Punk analogy');
    expect(html).toContain('Message the host to arrange a match');
    expect(html).toContain('Explore Sol Ring');
    expect(html).toContain('journal-cover--art');
    expect(html).toContain('version=art_crop');
    expect(html).not.toContain('owner_review');
  });

  it.each(marketBacklog.weekly)('renders weekly desk $week as a journal route', desk => {
    const html = page(`/blog/market-week-${desk.week}`);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain(desk.label);
    expect(html).toContain('Market Watch terminal');
  });
  it.each(articles.filter(article => (!('draft' in article) || !article.draft) && !nauctisSlugs.includes(article.slug)))('renders complete prose and one title for $slug', article => {
    const html = page(`/blog/${article.slug}`);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain('Published article / journal');
    expect(html).toContain(article.dateLabel);
    expect(html).not.toContain('Local review draft');
    expect(html).not.toContain('not published');
    expect(article.body.length).toBeGreaterThan(2000);
    expect(html).not.toMatch(/Phantasy Codex|aura0\.com|aura\.gg|room=mtg-/);
  });
  it.each(articles.filter(article => nauctisSlugs.includes(article.slug)))('publishes $slug with a unique crawler-readable route', article => {
    const html = page(`/blog/${article.slug}`);
    expect(article.draft).toBe(false);
    expect(article.publishedAt).toBe('2026-12-30');
    expect(article.dateLabel).toBe('December 30, 2026 · Published');
    expect(article.body.length).toBeGreaterThan(500);
    expect(html).toContain('Published article / journal');
    expect(html).not.toContain('Owner-review draft');
    const metadata = createBlogArticleSeo(article);
    expect(metadata.canonicalUrl).toBe(`https://mtg-tracker-manus-current.vercel.app/blog/${article.slug}`);
    expect(metadata.publishedAt).toBe('2026-12-30');
    expect(metadata.robots).toBe('index,follow,max-image-preview:large');
    const staticPage = renderBlogSeoHtml('<!doctype html><html><head><title>Generic</title><!-- BLOG_SEO_START --><!-- BLOG_SEO_END --></head><body></body></html>', article);
    expect(staticPage).toContain(`<title>${article.title} | DeckTune</title>`);
    expect(staticPage).toContain(`name="description" content="${article.summary}"`);
    expect(staticPage).toContain(`rel="canonical" href="${metadata.canonicalUrl}"`);
    expect(staticPage).toContain(`name="publish-date" content="2026-12-30"`);
    expect(staticPage).toContain(`name="article:slug" content="${article.slug}"`);
    expect(staticPage).toContain(`property="og:title" content="${article.title} | DeckTune"`);
    expect(staticPage).toContain(`property="og:description" content="${article.summary}"`);
    expect(article.relatedSlugs).toHaveLength(3);
    for (const relatedSlug of article.relatedSlugs ?? []) expect(html).toContain(`/blog/${relatedSlug}`);
  });
  it('keeps all three approved route titles, descriptions, and canonicals distinct', () => {
    const published = articles.filter(article => nauctisSlugs.includes(article.slug));
    const metadata = published.map(article => createBlogArticleSeo(article));
    expect(new Set(metadata.map(item => item.title)).size).toBe(3);
    expect(new Set(metadata.map(item => item.description)).size).toBe(3);
    expect(new Set(metadata.map(item => item.canonicalUrl)).size).toBe(3);
  });
  it.each(articles.filter(article => 'draft' in article && article.draft))('labels $slug as an owner-review draft and resolves its related reading', article => {
    const html = page(`/blog/${article.slug}`);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain('Owner-review draft');
    expect(html).not.toContain('Published article / journal');
    expect(article.relatedSlugs?.length).toBeGreaterThanOrEqual(2);
    expect(article.relatedSlugs?.length).toBeLessThanOrEqual(3);
    for (const slug of article.relatedSlugs ?? []) {
      expect(articles.some(other => other.slug === slug)).toBe(true);
      expect(html).toContain(`/blog/${slug}`);
    }
  });
  it.each([
    'nauctis-casual-tables-preview',
    'why-bigger-graveyards-make-better-games',
    'sea-monster-rules-smooth-table-nights',
  ])('does not convert editorial emphasis into card links in %s', slug => {
    expect(prose(page(`/blog/${slug}`))).not.toMatch(/href="\/card\//);
  });
  it('publishes the four approved beginner series posts in date order with their covers and exact related links', () => {
    const series = [
      { slug: 'your-first-mtg-deck-start-with-the-table', title: 'Your First MTG Deck: Start With the Table, Not the Shopping Cart', category: 'First Steps', relatedSlugs: ['simple-mtg-collection-management-for-beginners', 'mtg-boosters-vs-singles-for-new-players', 'find-your-mtg-playstyle-and-build-a-friendly-pod'] },
      { slug: 'simple-mtg-collection-management-for-beginners', title: 'A Simple MTG Collection System You’ll Still Like Six Months From Now', category: 'Collection Management', relatedSlugs: ['mtg-boosters-vs-singles-for-new-players', 'your-first-mtg-deck-start-with-the-table', 'find-your-mtg-playstyle-and-build-a-friendly-pod'] },
      { slug: 'mtg-boosters-vs-singles-for-new-players', title: 'Boosters or Singles? Choose What You’re Paying For', category: 'Budget & Buying', relatedSlugs: ['find-your-mtg-playstyle-and-build-a-friendly-pod', 'your-first-mtg-deck-start-with-the-table', 'simple-mtg-collection-management-for-beginners'] },
      { slug: 'find-your-mtg-playstyle-and-build-a-friendly-pod', title: 'Find Your Playstyle, Build a Friendly Pod, and Trade Without Pressure', category: 'Playstyles & Pods', relatedSlugs: ['your-first-mtg-deck-start-with-the-table', 'simple-mtg-collection-management-for-beginners', 'mtg-boosters-vs-singles-for-new-players'] },
    ];
    const hub = page('/blog');
    const partFour = hub.indexOf('Commander Precon Swerve Part 4: Brawlternative Frontier');
    const partThree = hub.indexOf('Commander Precon Swerve Part 3: Scrapyard Relics &amp; Redshift');
    const firstNewPost = hub.indexOf(series[0].title);
    expect(firstNewPost).toBeGreaterThanOrEqual(0);
    expect(partFour).toBeGreaterThanOrEqual(0);
    expect(partThree).toBeGreaterThanOrEqual(0);
    expect(firstNewPost).toBeLessThan(partFour);
    expect(partThree).toBeLessThan(partFour);
    const seriesPositions = series.map(item => hub.indexOf(item.title));
    expect(seriesPositions.every(position => position >= 0)).toBe(true);
    expect([...seriesPositions].sort((a, b) => a - b)).toEqual(seriesPositions);
    for (const item of series) {
      const article = articles.find(entry => entry.slug === item.slug);
      expect(article).toBeDefined();
      expect(article!.title).toBe(item.title);
      expect(article!.category).toBe(item.category);
      expect(article!.dateLabel).toBe('December 17, 2026 · Published');
      expect(article!.relatedSlugs).toEqual(item.relatedSlugs);
      const html = page(`/blog/${item.slug}`);
      expect(html).toContain('journal-cover--art');
      expect(html).toContain('version=art_crop');
      const navStart = html.indexOf('<nav class="journal-related"');
      const navEnd = html.indexOf('</nav>', navStart);
      const navHtml = html.slice(navStart, navEnd);
      const relatedSlugs = Array.from(navHtml.matchAll(new RegExp('href="/blog/([^"]+)"', 'g')), match => match[1]);
      expect(relatedSlugs).toEqual(item.relatedSlugs);
    }
    const firstDeck = articles.find(article => article.slug === series[0].slug)!;
    expect(firstDeck.body).toContain('https://magic.wizards.com/en/formats');
    expect(firstDeck.body).toContain('(/battle-box/goblin-cavalcade)');
    const collection = articles.find(article => article.slug === series[1].slug)!;
    for (const url of ['https://www.bcwsupplies.com/trading-card/trading-card-boxes', 'https://www.bcwsupplies.com/trading-card/sleeves-toploaders', 'https://www.bcwsupplies.com/trading-card/albums-pages/albums-folios-binders', 'https://manabox.app/']) expect(collection.body).toContain(url);
    for (const url of ['https://www.amazon.com/s?k=BCW+trading+card+storage+box', 'https://www.amazon.com/s?k=BCW+standard+penny+sleeves+trading+cards', 'https://www.amazon.com/s?k=trading+card+binder+9+pocket']) expect(collection.body).toContain(url);
    expect(collection.body).not.toMatch(/https:\/\/www\.amazon\.com\/[^)\s]*[?&](?:tag|ascsubtag)=/i);
    const boosters = articles.find(article => article.slug === series[2].slug)!;
    expect(boosters.body).toContain('https://magic.wizards.com/en/news/making-magic/what-are-play-boosters');
  });
  it.each([
    'welcome-to-magic-the-gathering',
    'your-first-mtg-deck-start-with-the-table',
    'simple-mtg-collection-management-for-beginners',
    'mtg-boosters-vs-singles-for-new-players',
    'find-your-mtg-playstyle-and-build-a-friendly-pod',
  ])('keeps editorial bold phrases from becoming synthetic card links on %s', slug => {
    const article = articles.find(entry => entry.slug === slug)!;
    const html = prose(page(`/blog/${slug}`));
    const decodeTarget = (value: string) => { try { return decodeURIComponent(value); } catch { return value; } };
    const renderedCardTargets = Array.from(html.matchAll(/href="\/card\/([^"]+)"/g), match => decodeTarget(match[1])).sort();
    const authoredCardTargets = Array.from(article.body.matchAll(/\]\(\/card\/([^)]+)\)/g), match => decodeTarget(match[1])).sort();
    expect(renderedCardTargets).toEqual(authoredCardTargets);
  });
  it.each(marketReports)('keeps $date as a dated narrative rather than a chart feed', report => {
    const html = page(`/blog/market-watch-${report.date}`);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain(report.date);
    expect(html).toContain('Original report source');
    expect(html).toContain('Published journal source copy');
    expect(html).toContain('historical source claims');
    expect(html).toContain('Open chart dashboards');
  });
  it('links all seven brews and all visual Battle Box cards with buying primary', () => {
    const brawl = page('/blog/brawlternative-shelf-roundup');
    for (const d of brawlDecks) expect(brawl).toContain(`href="/brawl-box/${d.id}#buy-online"`);
    const battle = page('/blog/battle-box-october-17-recap');
    for (const d of retroBattleBoxDecks) expect(battle).toContain(`href="/battle-box/${d.id}#buy-online"`);
    expect(battle).toContain(`aria-label="All ${retroBattleBoxDecks.length} Battle Box decks"`);
    expect(battle.match(/class="journal-related-image"/g)!).toHaveLength(3);
    expect(battle.match(/<img\b/g)!.length).toBeGreaterThan(10);
    expect(battle.match(/>Buy Online /g)).toHaveLength(retroBattleBoxDecks.length);
    expect(brawlProposedDecks).toHaveLength(3);
  });
  it('gives each article with h2 sections a TOC whose anchors match every h2 id', () => {
    const articlesWithH2 = articles.filter(article => /^## .+$/m.test(article.body));
    expect(articlesWithH2.length).toBeGreaterThan(0);
    for (const article of articlesWithH2) {
      const html = page(`/blog/${article.slug}`);
      const headings = Array.from(article.body.matchAll(/^## (.+)$/gm)).map(match => match[1]);
      expect(headings.length).toBeGreaterThan(0);
      for (const heading of headings) {
        const id = headingId(heading);
        expect(html).toContain(`href="#${id}"`);
        expect(html).toContain(`id="${id}"`);
      }
    }
    const linkedHeading = page('/blog/star-trek-four-missions-deck-idea-2026-11-10');
    expect(linkedHeading).toContain('href="#play-the-four-missions-in-order"');
    expect(linkedHeading).toContain('id="play-the-four-missions-in-order"');
  });
  it('renders remote and Battle article prose as semantic lists', () => {
    const remote = prose(page('/blog/remote-play-shuffle-tests'));
    const battle = prose(page('/blog/battle-box-october-17-recap'));
    expect(remote).toContain('<ol>');
    expect(remote).toContain('<ul>');
    expect(battle).toContain('<ul>');
    expect(battle).not.toContain('<ol>');
  });
  it.each([
    ['nauctis-casual-tables-preview', 'Dimitar Marinski'],
    ['why-bigger-graveyards-make-better-games', 'Mark Winters'],
    ['sea-monster-rules-smooth-table-nights', 'Slawomir Maniak'],
    ['full-color-temporal-invaders-golgari-entropy', 'YW Tang'],
  ])('shows the mapped cover and artist credit for %s', (slug, artist) => {
    const hub = page('/blog');
    const article = page(`/blog/${slug}`);
    expect(hub).toContain(`Card art by ${artist} via Scryfall`);
    expect(article).toContain(`Card art by ${artist}`);
    expect(article).toContain('© Wizards of the Coast');
  });
  it('keeps the hub illustrated and each article connected to three curated related links', () => {
    const hub = page('/blog');
    // One extra image is the SEO-safe page hero banner; each published article card keeps one cover image.
    expect(hub.match(/<img\b/g)).toHaveLength(articles.filter(article => !article.draft).length + 1);
    for (const article of articles) {
      const html = page('/blog/' + article.slug);
      expect(html).toContain('aria-label="Keep reading"');
      const navStart = html.indexOf('<nav class="journal-related"');
      const navEnd = html.indexOf('</nav>', navStart);
      expect(navStart).toBeGreaterThanOrEqual(0);
      expect(navEnd).toBeGreaterThan(navStart);
      const navHtml = html.slice(navStart, navEnd);
      const relatedSlugs = Array.from(navHtml.matchAll(new RegExp('href="/blog/([^"]+)"', 'g')), match => match[1]);
      expect(relatedSlugs).toHaveLength(article.relatedSlugs?.length ?? Math.min(3, articles.length - 1));
      expect(new Set(relatedSlugs).size).toBe(relatedSlugs.length);
      expect(relatedSlugs).not.toContain(article.slug);
      if (article.relatedSlugs) expect(relatedSlugs).toEqual(article.relatedSlugs);
    }
  });

  it('publishes the Commander’s Quarters feature with its source video and seven chaptered commanders', () => {
    const html = page('/blog/commanders-100-percent-worth-building-around');
    expect(html).toContain('https://www.youtube.com/watch?v=9Zg1zAsXsQ8');
    for (const commander of ['Sakiko, Mother of Summer', 'Meria, Scholar of Antiquity', 'Alaundo the Seer', 'Valduk, Keeper of the Flame', 'Memnarch', 'Denry Klin, Editor in Chief', 'Nikya of the Old Ways']) {
      expect(html).toContain(commander);
    }
    expect(html).toContain('transcript-adjacent');
  });
  it('showcases every commander in the simple-builds companion feature', () => {
    const html = page('/blog/simple-builds-that-dominate-your-playgroup');
    for (const commander of ['Jasmine Boreal of the Seven', 'Yargle and Multani', 'Arcades, the Strategist', 'Edric, Spymaster of Trest', 'Ovika, Enigma Goliath', 'Omnath, Locus of Mana', 'Mr. Orfeo, the Boulder', 'Ruric Thar, the Unbowed']) {
      expect(html).toContain(commander);
    }
    expect(html).toContain('0:17–0:25');
    expect(html).toContain('Source notes and affiliate disclosure');
  });
  it('publishes practical deck blueprints with tests and failure modes', () => {
    const html = page('/blog/eight-simple-commander-deck-blueprints');
    for (const phrase of ['vanilla evasion midrange', 'commander-damage Voltron', 'defender tempo and toughness', 'evasive tempo and combat-damage cards', 'noncreature spells into hasty Phyrexians', 'the mana-bank Voltron deck', 'power doubling and fling damage', 'creature-heavy punishment']) {
      expect(html).toContain(phrase);
    }
    expect(html).toContain('Opening-hand test');
    expect(html).toContain('Main weakness');
    expect(html).toContain('construction briefs');
    expect(html.match(/Budget upgrade guide/g)).toHaveLength(8);
  });
  it('renders each Battle Box link authored in the recap prose', () => {
    const recap = articles.find(article => article.slug === 'battle-box-october-17-recap');
    expect(recap).toBeDefined();
    const articleProse = prose(page('/blog/battle-box-october-17-recap'));
    const sourceDeckIds = new Set(Array.from(recap!.body.matchAll(/\]\(\/battle-box\/([^)\s#]+)/g), match => match[1]).filter(id => retroBattleBoxDecks.some(deck => deck.id === id)));
    expect(sourceDeckIds.size).toBeGreaterThan(0);
    sourceDeckIds.forEach(id => expect(articleProse).toContain(`href="/battle-box/${id}"`));
  });
  it('offers a transparent search rather than a cart or ownership inference', () => {
    const html = renderToStaticMarkup(<BuyOnlinePanel cards={[{name:"Fire // Ice, Test's",quantity:2}]} proxyHelpHref="/battle-box-proxy-print" />);
    expect(html).toContain('id="buy-online"');
    expect(html).toContain('https://www.tcgplayer.com/search/magic/product?');
    const href = html.match(/href="([^\"]*https:\/\/www\.tcgplayer\.com\/search\/magic\/product[^\"]*)"/)?.[1]?.replaceAll('&amp;', '&');
    expect(href).toBeDefined();
    expect(new URL(href!).searchParams.get('q')).toBe("Fire // Ice, Test's");
    expect(html).toContain('single-card search, not a prefilled cart');
    expect(html).toContain('Optional proxy-print help');
  });
});
