import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { BookOpen, ChevronDown, Home, Library, Menu, Moon, Search, Sun, Swords, UserRound, X } from 'lucide-react';
import { loadDeckGallery } from '@/lib/deckGallery';
import { CURATED_MAKES_IT_HUM } from '@/lib/makesItHum';

type SiteLink = { href: string; label: string };
type SiteSection = { title: string; links: SiteLink[] };
type SiteItem =
  | ({ type: 'link' } & SiteLink)
  | { type: 'group'; id: string; label: string; sections: SiteSection[] };

const navigation: SiteItem[] = [
  { type: 'link', href: '/deck-gallery', label: 'Deck Archive' },
  { type: 'link', href: '/sitemap', label: 'Sitemap' },
  {
    type: 'group',
    id: 'decks',
    label: 'Decks',
    sections: [
      {
        title: 'Deck Libraries',
        links: [
          { href: '/deck-gallery', label: 'Deck Gallery' },
          { href: '/commander', label: 'Commander Archive' },
          { href: '/commander/borg-cube', label: 'Borg Cube Commander Dossier' },
          { href: '/deck-matrix', label: 'Deck Matrix' },
          { href: '/makes-it-hum', label: 'Makes It Hum' },
        ],
      },
      {
        title: 'Brewing & Brawl',
        links: [
          { href: '/deck-workshop', label: 'Deck Workshop' },
          { href: '/deck-brewery/reviews', label: 'Deck Brewery Reviews' },
          { href: '/deck-brewery/matchups', label: 'Brewery Matchups' },
          { href: '/deck-gallery/concepts', label: 'Concept Shelf' },
          { href: '/brawl-box', label: 'Brawl Box' },
          { href: '/brawl/mazirek', label: 'Brawl Lab' },
          { href: '/star-trek-brawlternative-box', label: 'Star Trek Brawlternatives' },
        ],
      },
    ],
  },
  {
    type: 'group',
    id: 'battle-box',
    label: 'Battle Box',
    sections: [
      {
        title: 'Hubs & Formats',
        links: [
          { href: '/battle-box', label: 'Battle Box Hub' },
          { href: '/daily-gemini-ideas', label: 'Daily Gemini Ideas' },
          { href: '/duel-battle-box', label: 'Duel Battle Box' },
          { href: '/classic-duel-boxes', label: 'Classic Duel Boxes' },
          { href: '/scenarios', label: 'Campaign Scenarios & Lorebook' },
          { href: '/arena-duel', label: 'AI Arena Auto-Battler' },
        ],
      },
      {
        title: 'Star Trek Series',
        links: [
          { href: '/battle-box/star-trek-zero-cut', label: 'Star Trek Zero-Cut Layout' },
          { href: '/blog/star-trek-mtg-zero-cut-battle-box-commander-guide', label: 'Star Trek Zero-Cut Guide' },
          { href: '/star-trek-campaign-box', label: 'Star Trek Campaign Box' },
        ],
      },
      {
        title: 'Guides & Printing',
        links: [
          { href: '/battle-box-method', label: 'Battle Box Build Record' },
          { href: '/battle-box-proxy-print', label: 'Proxy-Print How-To' },
        ],
      },
    ],
  },
  {
    type: 'group',
    id: 'markets',
    label: 'Market',
    sections: [
      {
        title: 'Live Signals',
        links: [
          { href: '/movers', label: 'Current Movers' },
          { href: '/market-desk', label: 'Market Desk' },
          { href: '/market-watch', label: 'Market Watch' },
        ],
      },
      {
        title: 'Set & Format Radar',
        links: [
          { href: '/commander-market', label: 'Commander Demand' },
          { href: '/spoiler-calendar', label: 'Release Calendar' },
          { href: '/market-reports', label: 'Report Archive' },
          { href: '/q4-release-risk', label: 'Q4 Preorder Risk' },
          { href: '/markets', label: 'All Market Tools' },
        ],
      },
    ],
  },
  { type: 'link', href: '/blog', label: 'Blog' },
  {
    type: 'group',
    id: 'collection',
    label: 'My Shelf',
    sections: [
      {
        title: 'Shelf & Inventory',
        links: [
          { href: '/shelf', label: 'My Shelf' },
          { href: '/', label: 'Sets' },
          { href: '/collection', label: 'Collection Goals & Imports' },
          { href: '/collection/sets', label: 'Set Checklists' },
          { href: '/precon-studio', label: 'Precon Studio' },
        ],
      },
      {
        title: 'Pods & Limited',
        links: [
          { href: '/dupe-decks', label: 'Themed 60-Card Decks' },
          { href: '/trade-pod', label: 'Pod Trading & Duplicates' },
          { href: '/limited', label: 'Sealed & Draft Pool' },
        ],
      },
      {
        title: 'Policies',
        links: [
          { href: '/privacy', label: 'Privacy' },
          { href: '/affiliate-disclosure', label: 'Affiliate Disclosure' },
        ],
      },
    ],
  },
];

function routeIsActive(path: string, href: string) {
  return path === href || (href !== '/' && path.startsWith(`${href}/`));
}

function linkClass(active: boolean, compact = false) {
  return `inline-flex min-h-11 items-center border px-3 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${compact ? 'w-full' : ''} ${active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground'}`;
}

/** Shared navigation used by every route. Legacy per-page instances are intentionally suppressed. */
export function InternalPageNav({ active: _legacyActive }: { active?: string } = {}) {
  const [location] = useLocation();
  const [openDesktopMenu, setOpenDesktopMenu] = useState<string | null>(null);
  const [openMobileMenu, setOpenMobileMenu] = useState(false);
  const [openMobileGroup, setOpenMobileGroup] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [uiTheme, setUiTheme] = useState<'v1' | 'v1.2' | 'v1.2-dark'>(() =>
    typeof window !== 'undefined' ? (localStorage.getItem('mtgtracker-ui-theme') === 'v1.2-dark' ? 'v1.2-dark' : localStorage.getItem('mtgtracker-ui-theme') === 'v1.2' ? 'v1.2' : 'v1') : 'v1'
  );
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [recentPages, setRecentPages] = useState<{ title: string; href: string }[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem('mtgtracker-recent-pages');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (uiTheme === 'v1.2' || uiTheme === 'v1.2-dark') {
      document.documentElement.dataset.theme = uiTheme;
    } else {
      delete document.documentElement.dataset.theme;
    }
    try {
      localStorage.setItem('mtgtracker-ui-theme', uiTheme);
      if (uiTheme !== 'v1') localStorage.setItem('mtgtracker-ach-theme', '1');
    } catch {
      // ignore storage errors
    }
  }, [uiTheme]);

  useEffect(() => {
    if (typeof window === 'undefined' || !location) return;
    const matched = searchItems.find((item) => item.href === location);
    const title = matched?.title || (location === '/' ? 'Home' : 'Page');
    setRecentPages((prev) => {
      const next = [{ title, href: location }, ...prev.filter((p) => p.href !== location)].slice(0, 4);
      try {
        localStorage.setItem('mtgtracker-recent-pages', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, [location]);

  useEffect(() => {
    setOpenDesktopMenu(null);
    setOpenMobileMenu(false);
  }, [location]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenDesktopMenu(null);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenDesktopMenu(null);
        setOpenMobileMenu(false);
        setSearchOpen(false);
        setShortcutsOpen(false);
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((v) => !v);
      } else if (!event.metaKey && !event.ctrlKey && !event.altKey) {
        const target = event.target as HTMLElement | null;
        const isTyping = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
        if (!isTyping) {
          if (event.key.toLowerCase() === 't') {
            event.preventDefault();
            setUiTheme((prev) => (prev === 'v1' ? 'v1.2' : prev === 'v1.2' ? 'v1.2-dark' : 'v1'));
          } else if (event.key === '?') {
            event.preventDefault();
            setShortcutsOpen((prev) => !prev);
          }
        }
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) setTimeout(() => searchInputRef.current?.focus(), 0);
    else setSearchQuery('');
  }, [searchOpen]);

  const [dynamicSearchItems, setDynamicSearchItems] = useState<Array<{ id: string; title: string; subtitle: string; href: string; category: string; keywords: string }>>([]);
  const loadedRef = useRef(false);
  useEffect(() => {
    if (!searchOpen || loadedRef.current) return;
    loadedRef.current = true;
    (async () => {
      try {
        const [articlesMod, battleBoxMod, galleryRes, setsRes] = await Promise.all([
          import('@/data/journalArticles.json').catch(() => null),
          import('@/data/retroBattleBox2026.json').catch(() => null),
          loadDeckGallery().catch(() => null),
          fetch('https://api.scryfall.com/sets').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        ]);
        const items: Array<{ id: string; title: string; subtitle: string; href: string; category: string; keywords: string }> = [];
        const articles = ((articlesMod as { default?: unknown } | null)?.default ?? articlesMod ?? []) as unknown as Array<Record<string, unknown>>;
        if (Array.isArray(articles)) articles.forEach((a) => items.push({ id: `blog-${String(a.slug ?? '')}`, title: String(a.title ?? ''), subtitle: `${String(a.category ?? '')} · ${String(a.dateLabel ?? '')}`, href: `/blog/${String(a.slug ?? '')}`, category: 'Blog', keywords: `${String(a.summary ?? '')} ${String(a.commander ?? '')} ${Array.isArray(a.tags) ? a.tags.join(' ') : ''} ${String(a.series ?? '')}` }));
        const battleBox = ((battleBoxMod as { default?: unknown } | null)?.default ?? battleBoxMod ?? []) as unknown as Array<Record<string, unknown>>;
        if (Array.isArray(battleBox)) battleBox.forEach((d) => items.push({ id: `deck-${String(d.id ?? '')}`, title: String(d.name ?? ''), subtitle: `${String(d.subtitle ?? '')} · ${String(d.colorLabel ?? '')}`, href: `/battle-box/${encodeURIComponent(String(d.id ?? ''))}`, category: 'Battle Box', keywords: `${String(d.archetype ?? '')} ${String(d.era ?? '')}` }));
        const galleryRaw = galleryRes as { entries?: Array<Record<string, unknown>> } | Array<Record<string, unknown>> | null;
        const galleryEntries = Array.isArray(galleryRaw) ? galleryRaw : (galleryRaw?.entries ?? []);
        if (Array.isArray(galleryEntries)) galleryEntries.forEach((g) => items.push({ id: `gallery-${String(g.id ?? '')}`, title: String(g.title ?? ''), subtitle: `${String(g.savedFormat ?? 'Deck Archive')}${g.displayStatus ? ` · ${String(g.displayStatus)}` : ''}`, href: `/deck-gallery/${encodeURIComponent(String(g.id ?? ''))}`, category: 'Deck Archive', keywords: `${String(g.savedFormat ?? '')} ${String(g.group ?? '')} ${String(g.creditLine ?? '')} ${((g.helm as { commanders?: Array<{ name?: string }> } | undefined)?.commanders?.map((c) => c.name).join(' ') ?? '')}` }));
        const setsData = (setsRes as { data?: Array<{ code: string; name: string; set_type: string; released_at?: string }> } | null)?.data;
        if (Array.isArray(setsData)) {
          const allowedTypes = new Set(['expansion', 'core', 'masters']);
          setsData.filter((s) => allowedTypes.has(s.set_type) && Boolean(s.released_at)).forEach((s) => items.push({ id: 'set-' + s.code, title: s.name, subtitle: `${s.code.toUpperCase()} · ${s.set_type}`, href: `/${s.code.toLowerCase()}`, category: 'Magic Set', keywords: `${s.code} ${s.set_type}` }));
        }
        const curatedCardNames = new Set<string>();
        Object.values(CURATED_MAKES_IT_HUM).forEach((picks) => picks.forEach((p) => { if (p.card) curatedCardNames.add(p.card); }));
        curatedCardNames.forEach((name) => items.push({ id: 'card-' + name, title: name, subtitle: 'Engine / Spotlight Card', href: `/card/${encodeURIComponent(name)}`, category: 'Card', keywords: 'card engine makes it hum' }));
        setDynamicSearchItems(items);
      } catch {
        /* ignore */
      }
    })();
  }, [searchOpen]);

  const searchItems = useMemo(() => {
    const items: Array<{ id: string; title: string; subtitle: string; href: string; category: string; keywords: string }> = [];
    const seen = new Set<string>();
    const add = (id: string, title: string, subtitle: string, href: string, category: string, keywords = '') => {
      if (seen.has(href)) return;
      seen.add(href);
      items.push({ id, title, subtitle, href, category, keywords });
    };
    navigation.forEach((n) =>
      n.type === 'link'
        ? add(`nav-${n.href}`, n.label, 'Journal', n.href, 'Blog')
        : n.sections.forEach((s) => s.links.forEach((l) => add(`nav-${l.href}`, l.label, `${n.label} · ${s.title}`, l.href, n.label, n.label)))
    );
    dynamicSearchItems.forEach((d) => add(d.id, d.title, d.subtitle, d.href, d.category, d.keywords));
    add('nav-/roadmap', 'Roadmap', 'Site · Status', '/roadmap', 'Site');
    add('nav-/sitemap', 'Site Map', 'Site · Every route', '/sitemap', 'Site');
    return items;
  }, [dynamicSearchItems]);

  const filteredSearchItems = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return searchItems.slice(0, 12);
    const ql = q.toLowerCase();
    const matches = searchItems.filter((i) => `${i.title} ${i.subtitle} ${i.keywords}`.toLowerCase().includes(ql));
    const results = q.length >= 2
      ? [...matches.slice(0, 23), { id: 'card-lookup', title: `Look up Card: ${q}`, subtitle: 'Open card profile and pricing', href: `/card/${encodeURIComponent(q)}`, category: 'Card Search', keywords: q }]
      : matches.slice(0, 24);
    return ql === 'fblthp'
      ? [{ id: 'easter-fblthp', title: 'Fblthp, the Lost', subtitle: 'Totally Lost in the Blind Eternities — Easter Egg', href: '/card/Fblthp%2C%20the%20Lost', category: 'Easter Egg', keywords: 'fblthp' }, ...results]
      : results;
  }, [searchItems, searchQuery]);

  // Pages migrated to the app-level shell still pass their old active prop; suppress those duplicates.
  if (_legacyActive !== undefined) return null;

  const closeMenus = () => {
    setOpenDesktopMenu(null);
    setOpenMobileMenu(false);
  };

  const sectionForLocation = (href: string): string => {
    if (href === '/') return 'Home';
    const top = href.split('/')[1] ?? '';
    if (top === 'blog') return 'Blog';
    if (top === 'shelf') return 'My Shelf';
    if (top === 'deck-gallery' || top === 'commander' || top === 'deck-matrix' || top === 'makes-it-hum' || top === 'deck-workshop' || top === 'deck-brewery' || top === 'brawl-box' || top === 'brawl' || top === 'star-trek-brawlternative-box') return 'Decks';
    if (top === 'battle-box' || top === 'daily-gemini-ideas' || top === 'duel-battle-box' || top === 'classic-duel-boxes' || top === 'scenarios' || top === 'arena-duel' || top === 'star-trek-campaign-box' || top === 'battle-box-method' || top === 'battle-box-proxy-print') return 'Battle Box';
    if (top === 'movers' || top === 'market-desk' || top === 'market-watch' || top === 'commander-market' || top === 'spoiler-calendar' || top === 'market-reports' || top === 'q4-release-risk' || top === 'markets' || top === 'market-report' || top === 'market-articles' || top === 'market-signal-audit' || top === 'latest-market-report' || top === 'market-today' || top === 'precons') return 'Market';
    return 'Site';
  };
  const currentSection = sectionForLocation(location);

  const tabBase = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-bold uppercase tracking-wide';
  const bottomTabs = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/deck-gallery', label: 'Decks', icon: Library },
    { href: '/battle-box', label: 'Battle Box', icon: Swords },
    { href: '/shelf', label: 'Shelf', icon: UserRound },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b-2 border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <a href="#main-content" className="skip-to-content">
          Skip to main content
        </a>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <Link href="/" onClick={closeMenus} className="group flex min-h-11 min-w-0 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-primary bg-primary text-primary-foreground">
              <span className="font-mono text-xs font-black tracking-tighter">MTG</span>
            </div>
            <div className="min-w-0">
              <div className="truncate font-serif text-sm font-bold tracking-tight text-foreground group-hover:text-primary sm:text-base">MTG Tracker</div>
              <div className="hidden font-mono text-xs tracking-wide text-muted-foreground sm:block">Market &amp; Collection Desk</div>
            </div>
          </Link>

          <nav ref={navRef} className="hidden items-center gap-1.5 lg:flex" aria-label="Primary navigation">
            {navigation.map((item) => {
              if (item.type === 'link') {
                const selected = routeIsActive(location, item.href);
                return <Link key={item.href} href={item.href} onClick={closeMenus} aria-current={selected ? 'page' : undefined} className={linkClass(selected)}>{item.label}</Link>;
              }

              const selected = item.label === currentSection || item.sections.some((section) => section.links.some((link) => link.href !== '/' && routeIsActive(location, link.href)));
              const isOpen = openDesktopMenu === item.id;
              return (
                <div key={item.id} className="relative">
                  <button type="button" aria-expanded={isOpen} aria-haspopup="true" aria-controls={`desktop-submenu-${item.id}`} onClick={() => setOpenDesktopMenu(isOpen ? null : item.id)} className={`inline-flex min-h-11 items-center gap-1 border px-3 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${selected || isOpen ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground'}`}>
                    <span>{item.label}</span>
                    <ChevronDown className={`h-3 w-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div id={`desktop-submenu-${item.id}`} className="absolute right-0 top-full z-[70] mt-2 max-h-[min(70vh,34rem)] w-72 overflow-y-auto border-2 border-border bg-background p-2 shadow-xl" role="menu" aria-label={`${item.label} pages`}>
                      {item.sections.map((section, sectionIndex) => (
                        <div key={section.title} className={sectionIndex > 0 ? 'mt-2 border-t border-border pt-2' : ''}>
                          <div className="px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{section.title}</div>
                          {section.links.map((link) => {
                            const linkActive = routeIsActive(location, link.href);
                            return <Link key={link.href} role="menuitem" href={link.href} onClick={closeMenus} aria-current={linkActive ? 'page' : undefined} className={`flex min-h-11 items-center px-3 py-2 text-xs font-semibold transition-colors ${linkActive ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted hover:text-primary'}`}>{link.label}</Link>;
                          })}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUiTheme((prev) => (prev === 'v1' ? 'v1.2' : prev === 'v1.2' ? 'v1.2-dark' : 'v1'))}
              aria-label={`Switch color theme (current: ${uiTheme === 'v1.2-dark' ? 'dark' : uiTheme === 'v1.2' ? 'high contrast' : 'classic'})`}
              title="Switch color theme (T)"
              className="inline-flex h-11 w-11 items-center justify-center border border-border bg-card text-foreground transition-colors hover:border-primary/40 hover:bg-muted/40"
            >
              {uiTheme === 'v1.2-dark' ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="inline-flex h-11 w-11 items-center justify-center border border-border bg-card text-sm font-bold text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              ?
            </button>
            <button type="button" onClick={() => setSearchOpen(true)} aria-label="Open search" className="inline-flex min-h-11 items-center gap-2 border border-border bg-card px-3 text-xs font-bold text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground">
              <Search className="h-4 w-4" />
              <span>Search</span>
              <kbd className="hidden border border-border bg-background px-1.5 py-0.5 text-xs text-muted-foreground lg:inline-block">⌘K</kbd>
            </button>
            <button type="button" onClick={() => setOpenMobileMenu((v) => !v)} aria-expanded={openMobileMenu} aria-controls="mobile-site-nav" aria-label={openMobileMenu ? 'Close navigation menu' : 'Open navigation menu'} className="inline-flex h-11 items-center gap-1.5 border border-border bg-background px-3 text-xs font-bold text-foreground hover:border-primary lg:hidden">
              {openMobileMenu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              <span>Menu</span>
            </button>
          </div>
        </div>

        {openMobileMenu && (
          <div id="mobile-site-nav" className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-border bg-background px-4 py-3 lg:hidden">
            <div className="mx-auto grid max-w-7xl gap-2">
              {navigation.map((item) => {
                if (item.type === 'link') {
                  const selected = routeIsActive(location, item.href);
                  return <Link key={item.href} href={item.href} onClick={closeMenus} aria-current={selected ? 'page' : undefined} className={linkClass(selected, true)}>{item.label}</Link>;
                }

                const selected = item.sections.some((section) => section.links.some((link) => link.href !== '/' && routeIsActive(location, link.href)));
                const isOpen = openMobileGroup === item.id;
                return (
                  <div key={item.id} className="border border-border bg-card/30">
                    <button type="button" aria-expanded={isOpen} aria-controls={`mobile-submenu-${item.id}`} onClick={() => setOpenMobileGroup(isOpen ? null : item.id)} className={`flex min-h-11 w-full items-center justify-between px-3 py-2 text-left text-sm font-bold ${selected ? 'text-primary' : 'text-foreground'}`}>
                      <span>{item.label}</span>
                      <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && (
                      <div id={`mobile-submenu-${item.id}`} className="flex flex-col gap-3 border-t border-border p-2">
                        {item.sections.map((section, sectionIndex) => (
                          <div key={section.title} className={sectionIndex > 0 ? 'border-t border-border pt-2' : ''}>
                            <div className="px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{section.title}</div>
                            <div className="grid gap-1 sm:grid-cols-2">
                              {section.links.map((link) => {
                                const linkActive = routeIsActive(location, link.href);
                                return <Link key={link.href} href={link.href} onClick={closeMenus} aria-current={linkActive ? 'page' : undefined} className={`flex min-h-11 items-center px-3 py-2 text-xs font-semibold transition-colors ${linkActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-primary'}`}>{link.label}</Link>;
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              <div className="mt-1 grid grid-cols-2 gap-2 border-t border-border pt-2">
                <Link href="/market-desk" onClick={closeMenus} aria-current={routeIsActive(location, '/market-desk') ? 'page' : undefined} className={linkClass(routeIsActive(location, '/market-desk'), true)}>Market</Link>
                <Link href="/blog" onClick={closeMenus} aria-current={routeIsActive(location, '/blog') ? 'page' : undefined} className={linkClass(routeIsActive(location, '/blog'), true)}>Blog</Link>
                <Link href="/roadmap" onClick={closeMenus} aria-current={routeIsActive(location, '/roadmap') ? 'page' : undefined} className={linkClass(routeIsActive(location, '/roadmap'), true)}>Roadmap</Link>
                <Link href="/sitemap" onClick={closeMenus} aria-current={routeIsActive(location, '/sitemap') ? 'page' : undefined} className={linkClass(routeIsActive(location, '/sitemap'), true)}>Sitemap</Link>
              </div>
            </div>
          </div>
        )}

        {searchOpen && (
          <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-20 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label="Quick search"
            onClick={() => setSearchOpen(false)}
          >
            <div className="w-full max-w-xl border border-border bg-background shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
                <img src="/images/zine/flare-search-magnifying-glass.svg" alt="" width={22} height={22} className="h-5 w-5 shrink-0 object-contain" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setSearchOpen(false);
                  }}
                  placeholder="Search pages, trackers, reports..."
                  aria-label="Search navigation"
                  className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
                <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search" className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-border bg-card text-muted-foreground hover:text-foreground">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto p-2">
                {!searchQuery.trim() && recentPages.length > 0 && (
                  <div className="mb-2 border-b border-border pb-2">
                    <div className="px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Recently Viewed</div>
                    <div className="flex flex-col gap-1">
                      {recentPages.map((page) => (
                        <Link key={page.href} href={page.href} onClick={() => setSearchOpen(false)} className="flex min-h-11 items-center gap-3 px-3 py-1.5 text-left transition-colors hover:bg-muted/60">
                          <span className="truncate text-xs font-semibold text-foreground">{page.title}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                {filteredSearchItems.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 px-3 py-6 text-center">
                    <img src="/images/zine/flare-empty-state-sleepy-cat.svg" alt="" width={96} height={72} className="h-auto w-24 opacity-80" aria-hidden="true" />
                    <p className="font-mono text-xs text-muted-foreground">No matching pages found.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    {filteredSearchItems.map((item) => (
                      <Link key={item.id} href={item.href} onClick={() => setSearchOpen(false)} className="flex min-h-11 items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-muted">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-foreground">{item.title}</div>
                          <div className="truncate text-[11px] text-muted-foreground">{item.subtitle}</div>
                        </div>
                        <span className="shrink-0 border border-border bg-card px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{item.category}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {shortcutsOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-20" onClick={() => setShortcutsOpen(false)} role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
            <div className="w-full max-w-sm border-2 border-border bg-card p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
              <div className="mb-3 flex items-center justify-between border-b border-border pb-2">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-foreground">Keyboard Shortcuts</span>
                <button type="button" onClick={() => setShortcutsOpen(false)} aria-label="Close keyboard shortcuts" className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-border text-muted-foreground hover:text-foreground">
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <div className="flex flex-col gap-2 font-mono text-xs">
                <div className="flex items-center justify-between"><span className="text-muted-foreground">Global Search</span><kbd className="border border-border bg-muted px-1.5 py-0.5 text-[10px] font-bold text-foreground">⌘K</kbd></div>
                <div className="flex items-center justify-between"><span className="text-muted-foreground">Switch color theme</span><kbd className="border border-border bg-muted px-1.5 py-0.5 text-[10px] font-bold text-foreground">T</kbd></div>
                <div className="flex items-center justify-between"><span className="text-muted-foreground">Close</span><kbd className="border border-border bg-muted px-1.5 py-0.5 text-[10px] font-bold text-foreground">ESC</kbd></div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Compact mobile bottom tab bar (< 768px) */}
      <nav
        aria-label="Mobile primary navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t-2 border-border bg-card/95 backdrop-blur md:hidden"
      >
        {bottomTabs.map((tab) => {
          const active = tab.href === '/' ? location === '/' : routeIsActive(location, tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? 'page' : undefined}
              className={`${tabBase} ${active ? 'text-primary' : 'text-muted-foreground'}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
        <span className="sr-only">
          <Link href="/blog">Blog</Link>
          <Link href="/roadmap">Roadmap</Link>
          <Link href="/sitemap">Sitemap</Link>
        </span>
      </nav>
    </>
  );
}
