import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ChevronDown, Menu, X } from 'lucide-react';

type SiteLink = { href: string; label: string };
type SiteSection = { title: string; links: SiteLink[] };
type SiteItem =
  | ({ type: 'link' } & SiteLink)
  | { type: 'group'; id: string; label: string; sections: SiteSection[] };

const navigation: SiteItem[] = [
  {
    type: 'group',
    id: 'markets',
    label: 'Markets',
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
  {
    type: 'group',
    id: 'battle-box',
    label: 'Battle Box',
    sections: [
      {
        title: 'Hubs & Formats',
        links: [
          { href: '/battle-box', label: 'Battle Box Hub' },
          { href: '/duel-battle-box', label: 'Duel Battle Box' },
        ],
      },
      {
        title: 'Star Trek Series',
        links: [
          { href: '/blog/star-trek-mtg-zero-cut-battle-box-commander-guide', label: 'Star Trek Zero-Cut Guide' },
          { href: '/star-trek-campaign-box', label: 'Star Trek Campaign Box' },
          { href: '/star-trek-brawlternative-box', label: 'Star Trek Brawlternatives' },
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
    id: 'decks',
    label: 'Decks & Brawl',
    sections: [
      {
        title: 'Deck Libraries',
        links: [
          { href: '/commander', label: 'Commander Archive' },
          { href: '/deck-gallery', label: 'Deck Gallery' },
          { href: '/deck-matrix', label: 'Deck Matrix' },
        ],
      },
      {
        title: 'Brewing & Brawl',
        links: [
          { href: '/deck-workshop', label: 'Deck Workshop' },
          { href: '/deck-brewery/reviews', label: 'Deck Brewery Reviews' },
          { href: '/deck-brewery/matchups', label: 'Brewery Matchups' },
          { href: '/brawl-box', label: 'Brawl Box' },
          { href: '/brawl/mazirek', label: 'Brawl Lab' },
        ],
      },
    ],
  },
  {
    type: 'group',
    id: 'collection',
    label: 'Collection',
    sections: [
      {
        title: 'Sets & Inventory',
        links: [
          { href: '/', label: 'Sets' },
          { href: '/collection', label: 'Collection Goals & Imports' },
          { href: '/precon-studio', label: 'Precon Studio' },
        ],
      },
      {
        title: 'Pods & Limited',
        links: [
          { href: '/dupe-decks', label: 'Themed 60-Card Decks' },
          { href: '/limited', label: 'Sealed & Draft Pool' },
        ],
      },
    ],
  },
  { type: 'link', href: '/blog', label: 'Blog' },
];

function routeIsActive(path: string, href: string) {
  return path === href || (href !== '/' && path.startsWith(`${href}/`));
}

function linkClass(active: boolean, compact = false) {
  return `block border px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${compact ? 'w-full' : ''} ${active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground'}`;
}

/** Shared navigation used by every route. Legacy per-page instances are intentionally suppressed. */
export function InternalPageNav({ active: _legacyActive }: { active?: string } = {}) {
  const [location] = useLocation();
  const [openDesktopMenu, setOpenDesktopMenu] = useState<string | null>(null);
  const [openMobileMenu, setOpenMobileMenu] = useState(false);
  const [openMobileGroup, setOpenMobileGroup] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);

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
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  // Pages migrated to the app-level shell still pass their old active prop; suppress those duplicates.
  if (_legacyActive !== undefined) return null;

  const closeMenus = () => {
    setOpenDesktopMenu(null);
    setOpenMobileMenu(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b-2 border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <Link href="/" onClick={closeMenus} className="group flex min-w-0 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-primary bg-primary text-primary-foreground">
            <span className="font-mono text-xs font-black tracking-tighter">MTG</span>
          </div>
          <div className="min-w-0">
            <div className="truncate font-serif text-sm font-bold tracking-tight text-foreground group-hover:text-primary sm:text-base">MTG Tracker</div>
            <div className="hidden font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground sm:block">Market &amp; Collection Desk</div>
          </div>
        </Link>

        <nav ref={navRef} className="hidden items-center gap-1.5 lg:flex" aria-label="Primary navigation">
          {navigation.map((item) => {
            if (item.type === 'link') {
              const selected = routeIsActive(location, item.href);
              return <Link key={item.href} href={item.href} onClick={closeMenus} aria-current={selected ? 'page' : undefined} className={linkClass(selected)}>{item.label}</Link>;
            }

            const selected = item.sections.some((section) => section.links.some((link) => routeIsActive(location, link.href)));
            const isOpen = openDesktopMenu === item.id;
            return (
              <div key={item.id} className="relative">
                <button type="button" aria-expanded={isOpen} aria-haspopup="true" aria-controls={`desktop-submenu-${item.id}`} onClick={() => setOpenDesktopMenu(isOpen ? null : item.id)} className={`inline-flex items-center gap-1 border px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${selected || isOpen ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground'}`}>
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
                          return <Link key={link.href} role="menuitem" href={link.href} onClick={closeMenus} aria-current={linkActive ? 'page' : undefined} className={`block px-3 py-2 text-xs font-semibold transition-colors ${linkActive ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted hover:text-primary'}`}>{link.label}</Link>;
                        })}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <button type="button" onClick={() => setOpenMobileMenu((v) => !v)} aria-expanded={openMobileMenu} aria-controls="mobile-site-nav" aria-label={openMobileMenu ? 'Close navigation menu' : 'Open navigation menu'} className="inline-flex h-11 items-center gap-1.5 border border-border bg-background px-3 font-mono text-[10px] font-black uppercase tracking-wider text-foreground hover:border-primary lg:hidden">
          {openMobileMenu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          <span>Menu</span>
        </button>
      </div>

      {openMobileMenu && (
        <div id="mobile-site-nav" className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-border bg-background px-4 py-3 lg:hidden">
          <div className="mx-auto grid max-w-7xl gap-2">
            {navigation.map((item) => {
              if (item.type === 'link') {
                const selected = routeIsActive(location, item.href);
                return <Link key={item.href} href={item.href} onClick={closeMenus} aria-current={selected ? 'page' : undefined} className={linkClass(selected, true)}>{item.label}</Link>;
              }

              const selected = item.sections.some((section) => section.links.some((link) => routeIsActive(location, link.href)));
              const isOpen = openMobileGroup === item.id;
              return (
                <div key={item.id} className="border border-border bg-card/30">
                  <button type="button" aria-expanded={isOpen} aria-controls={`mobile-submenu-${item.id}`} onClick={() => setOpenMobileGroup(isOpen ? null : item.id)} className={`flex min-h-11 w-full items-center justify-between px-3 py-2 text-left font-mono text-[10px] font-black uppercase tracking-wider ${selected ? 'text-primary' : 'text-foreground'}`}>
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
          </div>
        </div>
      )}
    </header>
  );
}
