import { Link } from 'wouter';

interface SitemapGroup {
  title: string;
  description: string;
  items: { href: string; label: string; note: string }[];
}

const SITEMAP_GROUPS: SitemapGroup[] = [
  {
    title: 'New Features & Studios',
    description: 'Recently shipped hubs, duel tooling, and pod collaboration routes.',
    items: [
      {
        href: '/arena-duel',
        label: 'AI Arena Auto-Battler',
        note: 'Run seeded one-on-one deck simulations with optional battle narration.',
      },
      {
        href: '/scenarios',
        label: 'Campaign Scenarios & Lorebook',
        note: 'Multiverse Sidekick campaign scenarios paired with custom-set decklists.',
      },
      {
        href: '/deck-gallery/concepts',
        label: 'Commander Concept Shelf',
        note: 'Shared Commander concept shelf and cross-deck idea browser.',
      },
      {
        href: '/trade-pod',
        label: 'Pod Trading & Duplicates',
        note: 'Pod duplicate availability, wishlists, and trade ledger.',
      },
      {
        href: '/precon-studio',
        label: 'Precon Studio',
        note: 'Commander precon upgrade studio and tuning workspace.',
      },
      {
        href: '/deck-workshop',
        label: 'Deck Workshop',
        note: 'Interactive deck building, parsing, and export workshop.',
      },
      {
        href: '/deck-brewery/matchups',
        label: 'Brewery Matchups',
        note: 'Head-to-head deck showdown and matchup testing.',
      },
    ],
  },
  {
    title: 'Battle Box & Duel Formats',
    description: 'Constructed 60-card Battle Boxes, Brawlternatives, and print guides.',
    items: [
      { href: '/battle-box', label: 'Battle Box Hub', note: 'Period-piece and themed 60-card Battle Boxes.' },
      { href: '/makes-it-hum', label: 'Makes It Hum', note: 'Browse the public engine cards that power deck plans, with card-to-deck explanations.' },
      { href: '/duel-battle-box', label: 'Duel Battle Box', note: 'Head-to-head 60-card duel format overview.' },
      { href: '/battle-box/star-trek-zero-cut', label: 'Star Trek Zero-Cut Layout', note: 'Zero-cut Battle Box layout.' },
      { href: '/star-trek-campaign-box', label: 'Star Trek Campaign Box', note: 'Star Trek campaign box hub.' },
      { href: '/star-trek-brawlternative-box', label: 'Star Trek Brawlternatives', note: 'Brawlternative variants.' },
      { href: '/brawl-box', label: 'Brawl Box', note: 'Brawl deck collection.' },
      { href: '/battle-box-method', label: 'Battle Box Build Record', note: 'Construction methodology.' },
      { href: '/battle-box-proxy-print', label: 'Proxy-Print How-To', note: 'Printable proxy sheet guide.' },
    ],
  },
  {
    title: 'Decks, Collection & Markets',
    description: 'Core archives, collection tracking, and market intelligence.',
    items: [
      { href: '/', label: 'Home & Sets', note: 'Set directory and main dashboard.' },
      { href: '/deck-gallery', label: 'Deck Archive', note: 'Full deck gallery and filters.' },
      { href: '/commander', label: 'Commander Archive', note: 'Commander library and guides.' },
      { href: '/commander/borg-cube', label: 'Borg Cube Commander Dossier', note: 'Orzhov Borg Cube guide.' },
      { href: '/collection', label: 'Collection Goals & Imports', note: 'Inventory tracking and imports.' },
      { href: '/dupe-decks', label: 'Themed 60-Card Decks', note: 'Duplicate-built 60-card decks.' },
      { href: '/movers', label: 'Current Movers', note: 'Daily MTG market movers.' },
      { href: '/market-desk', label: 'Market Desk', note: 'Market research desk.' },
      { href: '/blog', label: 'Blog & Guides', note: 'Editorial guides and Precon Swerve series.' },
      { href: '/roadmap', label: 'Roadmap', note: 'Product roadmap and upcoming builds.' },
      { href: '/privacy', label: 'Privacy', note: 'How the site handles local data and optional services.' },
      { href: '/affiliate-disclosure', label: 'Affiliate Disclosure', note: 'Retailer links and commissions.' },
    ],
  },
];

export default function SiteMap() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-8 border-b border-border pb-6">
        <p className="font-mono text-xs font-bold uppercase tracking-widest text-muted-foreground">
          MtgTracker Directory
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight">Site Map</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Quick links to new features, Battle Box hubs, deck studios, and market tools. XML sitemap available at{' '}
          <a href="/sitemap.xml" className="underline hover:text-foreground">
            /sitemap.xml
          </a>
          .
        </p>
      </header>

      <div className="space-y-10">
        {SITEMAP_GROUPS.map((group) => (
          <section key={group.title}>
            <h2 className="text-xl font-bold tracking-tight">{group.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{group.description}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {group.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="block rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{item.label}</span>
                    <span className="font-mono text-xs text-muted-foreground">{item.href}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{item.note}</p>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
