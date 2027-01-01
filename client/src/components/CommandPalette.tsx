import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowUp, BookOpen, Layers, Search, Shuffle, SunMoon, Swords, X } from 'lucide-react';
import { buildUnifiedBattleBox, type UnifiedBattleBoxDeck } from '@/lib/unifiedBattleBox';
import { loadDeckGallery } from '@/lib/deckGallery';
import journalArticles from '@/data/journalArticles.json';

type PaletteCategory = 'Battle Box' | 'Deck Gallery' | 'Blog';

interface PaletteItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  category: PaletteCategory;
  keywords: string;
}

interface JournalArticleRecord {
  slug?: string;
  title?: string;
  category?: string;
  dateLabel?: string;
  summary?: string;
  commander?: string;
  tags?: string[];
  series?: string;
}

function getBattleBoxHref(deck: UnifiedBattleBoxDeck): string {
  if (deck.sourceUrl && !deck.sourceUrl.startsWith('#')) {
    return deck.sourceUrl;
  }
  return '/battle-box';
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

function toggleDarkTheme(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isCurrentlyDark =
    root.dataset.theme === 'v1.2-dark' || root.classList.contains('dark');
  const nextTheme = isCurrentlyDark ? 'v1.2' : 'v1.2-dark';
  root.dataset.theme = nextTheme;
  try {
    localStorage.setItem('mtgtracker-ui-theme', nextTheme);
    localStorage.setItem('mtgtracker-ach-theme', '1');
  } catch {
    // ignore storage errors
  }
}

export function CommandPalette() {
  const [, setLocation] = useLocation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [battleBoxDecks, setBattleBoxDecks] = useState<UnifiedBattleBoxDeck[]>(() =>
    buildUnifiedBattleBox(null).defaultAll
  );
  const [galleryItems, setGalleryItems] = useState<PaletteItem[]>([]);
  const dataLoadedRef = useRef(false);
  const dataLoadingPromiseRef = useRef<Promise<UnifiedBattleBoxDeck[]> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const blogItems = useMemo<PaletteItem[]>(() => {
    const articles = Array.isArray(journalArticles)
      ? (journalArticles as JournalArticleRecord[])
      : [];
    return articles
      .filter((a) => Boolean(a.slug && a.title))
      .map((a) => ({
        id: `blog-${a.slug}`,
        title: String(a.title),
        subtitle: [a.category, a.dateLabel].filter(Boolean).join(' · '),
        href: `/blog/${encodeURIComponent(String(a.slug))}`,
        category: 'Blog' as const,
        keywords: [
          a.summary ?? '',
          a.commander ?? '',
          a.series ?? '',
          Array.isArray(a.tags) ? a.tags.join(' ') : '',
        ]
          .join(' ')
          .toLowerCase(),
      }));
  }, []);

  const ensureDynamicData = useCallback(async (): Promise<UnifiedBattleBoxDeck[]> => {
    if (dataLoadedRef.current) return battleBoxDecks;
    if (dataLoadingPromiseRef.current) return dataLoadingPromiseRef.current;

    const promise = (async () => {
      try {
        const galleryPayload = await loadDeckGallery();
        const unified = buildUnifiedBattleBox(galleryPayload);
        const decks = unified.defaultAll;
        setBattleBoxDecks(decks);

        const entries = galleryPayload?.entries ?? [];
        setGalleryItems(
          entries.map((entry) => ({
            id: `gallery-${entry.id}`,
            title: entry.title,
            subtitle: [
              entry.commander || entry.setName || entry.savedFormat || 'Deck Archive',
              entry.displayStatus,
            ]
              .filter(Boolean)
              .join(' · '),
            href: `/deck-gallery/${encodeURIComponent(entry.id)}`,
            category: 'Deck Gallery' as const,
            keywords: [
              entry.setCode ?? '',
              entry.setName ?? '',
              entry.savedFormat ?? '',
              entry.creditLine ?? '',
              entry.commander ?? '',
              entry.helm?.commanders?.map((c) => c.name).join(' ') ?? '',
            ]
              .join(' ')
              .toLowerCase(),
          }))
        );
        dataLoadedRef.current = true;
        return decks;
      } catch {
        return battleBoxDecks;
      } finally {
        dataLoadingPromiseRef.current = null;
      }
    })();

    dataLoadingPromiseRef.current = promise;
    return promise;
  }, [battleBoxDecks]);

  useEffect(() => {
    if (open) {
      void ensureDynamicData();
      setActiveIndex(0);
      const timer = window.setTimeout(() => inputRef.current?.focus(), 0);
      return () => window.clearTimeout(timer);
    } else {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open, ensureDynamicData]);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 500);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const jumpToRandomBattleBoxDeck = useCallback(async () => {
    const decks = await ensureDynamicData();
    const pool = decks.length > 0 ? decks : battleBoxDecks;
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setOpen(false);
    setLocation(getBattleBoxHref(pick));
  }, [battleBoxDecks, ensureDynamicData, setLocation]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      if ((event.metaKey || event.ctrlKey) && key === 'k') {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        setOpen((prev) => !prev);
        return;
      }

      if (event.key === 'Escape' && open) {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      if (event.key === '/') {
        event.preventDefault();
        setOpen(true);
      } else if (key === 'd' && !open) {
        event.preventDefault();
        toggleDarkTheme();
      } else if (key === 'r' && !open) {
        event.preventDefault();
        void jumpToRandomBattleBoxDeck();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, jumpToRandomBattleBoxDeck]);

  const battleBoxItems = useMemo<PaletteItem[]>(() => {
    return battleBoxDecks.map((deck) => ({
      id: `bb-${deck.id}`,
      title: deck.title,
      subtitle: `${deck.sourceLabel} · ${deck.colorIdentity} · ${deck.archetype}`,
      href: getBattleBoxHref(deck),
      category: 'Battle Box' as const,
      keywords: `${deck.eraLabel} ${deck.summary} ${deck.leadCardName}`.toLowerCase(),
    }));
  }, [battleBoxDecks]);

  const allItems = useMemo<PaletteItem[]>(
    () => [...battleBoxItems, ...galleryItems, ...blogItems],
    [battleBoxItems, galleryItems, blogItems]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return allItems.slice(0, 36);
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    return allItems
      .filter((item) => {
        const haystack = `${item.title} ${item.subtitle} ${item.category} ${item.keywords}`.toLowerCase();
        return tokens.every((t) => haystack.includes(t));
      })
      .slice(0, 40);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const navigateToItem = useCallback(
    (item: PaletteItem) => {
      setOpen(false);
      setLocation(item.href);
    },
    [setLocation]
  );

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) =>
        filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) =>
        filteredItems.length === 0
          ? 0
          : (prev - 1 + filteredItems.length) % filteredItems.length
      );
    } else if (event.key === 'Enter' && filteredItems[activeIndex]) {
      event.preventDefault();
      navigateToItem(filteredItems[activeIndex]);
    }
  };

  return (
    <>
      {open && (
        <div
          data-command-palette="true"
          className="print:hidden fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[10vh] backdrop-blur-xs"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Global Command Palette"
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Search 50+ Battle Box decks, 225+ Deck Gallery precons, 38+ Blog articles…"
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                aria-label="Command palette search"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Close command palette"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2">
              {filteredItems.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No matching decks or articles found.
                </div>
              ) : (
                <ul className="space-y-1">
                  {filteredItems.map((item, idx) => {
                    const active = idx === activeIndex;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => navigateToItem(item)}
                          className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                            active
                              ? 'bg-primary text-primary-foreground'
                              : 'hover:bg-muted'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {item.category === 'Battle Box' && (
                              <Swords className="h-4 w-4 shrink-0 opacity-80" />
                            )}
                            {item.category === 'Deck Gallery' && (
                              <Layers className="h-4 w-4 shrink-0 opacity-80" />
                            )}
                            {item.category === 'Blog' && (
                              <BookOpen className="h-4 w-4 shrink-0 opacity-80" />
                            )}
                            <div className="min-w-0">
                              <div className="truncate font-medium">{item.title}</div>
                              <div
                                className={`truncate text-xs ${
                                  active
                                    ? 'text-primary-foreground/80'
                                    : 'text-muted-foreground'
                                }`}
                              >
                                {item.subtitle}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                              active
                                ? 'border-primary-foreground/30 text-primary-foreground'
                                : 'border-border text-muted-foreground'
                            }`}
                          >
                            {item.category}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/40 px-4 py-2 font-mono text-[11px] text-muted-foreground">
              <div className="flex items-center gap-3">
                <span>↑↓ Navigate</span>
                <span>↵ Open</span>
                <span>Esc Close</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={toggleDarkTheme}
                  className="inline-flex min-h-11 items-center gap-1 hover:text-foreground"
                >
                  <SunMoon className="h-3.5 w-3.5" />
                  <span>D: Dark Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => void jumpToRandomBattleBoxDeck()}
                  className="inline-flex min-h-11 items-center gap-1 hover:text-foreground"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>R: Random Battle Box</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showBackToTop && (
        <button
          type="button"
          data-back-to-top="true"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="print:hidden fixed bottom-24 left-4 z-40 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 font-mono text-xs font-semibold text-foreground shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-muted sm:bottom-5 sm:left-4"
          aria-label="Back to top"
        >
          <ArrowUp className="h-3.5 w-3.5" />
          <span>Top</span>
        </button>
      )}
    </>
  );
}
