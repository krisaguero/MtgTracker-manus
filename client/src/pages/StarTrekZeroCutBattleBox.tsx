import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { ArrowLeft, BookOpen, Sparkles, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { loadDeckGallery, type DeckGalleryEntry } from '@/lib/deckGallery';
type PhaseFilter = 'all' | 'phase1' | 'phase2' | 'phase3';

interface ZeroCutDeck {
  id: string;
  deckNumber: number;
  name: string;
  division: string;
  colors: string;
  colorArray: string[];
  featuredCardArt: string;
  phaseRole: string;
  phase1Summary: string;
  phase2Summary: string;
  phase3Summary: string;
  flagshipCards: string[];
  hasBattleBoxRef: boolean;
  phases: Exclude<PhaseFilter, 'all'>[];
  accentClass: string;
}

const colorHex: Record<string, string> = {
  W: '#c8b879',
  U: '#4e81b6',
  B: '#52506d',
  R: '#b95542',
  G: '#56836b',
};

const colorName: Record<string, string> = {
  W: 'white',
  U: 'blue',
  B: 'black',
  R: 'red',
  G: 'green',
};

function colorGradient(colors: string[]) {
  if (colors.length === 0) return 'linear-gradient(135deg, #4b5563 0%, #1f2937 100%)';
  if (colors.length === 1) {
    const hex = colorHex[colors[0]] ?? '#4b5563';
    return `linear-gradient(135deg, ${hex} 0%, #111827 100%)`;
  }
  const stops = colors.map(
    (c, idx) => `${colorHex[c] ?? '#4b5563'} ${Math.round((idx / (colors.length - 1)) * 100)}%`,
  );
  return `linear-gradient(135deg, ${stops.join(', ')})`;
}

const cardSearch = (name: string) =>
  `https://scryfall.com/search?q=${encodeURIComponent(`!"${name}"`)}`;

const PHASE_TABS: { id: PhaseFilter; label: string; subtitle: string }[] = [
  { id: 'all', label: 'All Phases (40 -> 60 -> 100)', subtitle: 'Full 6-deck modular progression' },
  { id: 'phase1', label: 'Phase 1: 40-Card Mono', subtitle: '5 mono-color core jump-in decks' },
  { id: 'phase2', label: 'Phase 2: 60-Card Finale', subtitle: '+20-card episode booster upgrades' },
  { id: 'phase3', label: 'Phase 3: 100-Card Commander', subtitle: 'Flagship Commander convergence' },
];

const ZERO_CUT_DECKS: ZeroCutDeck[] = [
  {
    id: 'star-trek-zero-cut-starfleet-command',
    deckNumber: 1,
    name: '1. Starfleet Command',
    division: 'Command Division',
    colors: 'W -> Azorius (W/U)',
    colorArray: ['W', 'U'],
    featuredCardArt: 'Azorius Chancery',
    phaseRole: '40-card Mono-White -> 60-card Azorius Finale -> Feeds Picard Commander',
    phase1Summary: '40-card White Heroic & Vehicles core led by Jean-Luc Picard and U.S.S. Enterprise.',
    phase2Summary: 'Adds 20-card Blue tactical control, countermagic, and Blink/Crew synergies.',
    phase3Summary: 'Contributes core Command Bridge officers, vehicles, and board protection to Picard.',
    flagshipCards: ['Jean-Luc Picard', 'U.S.S. Enterprise', 'Prime Directive', 'Engage!', 'Azorius Chancery'],
    hasBattleBoxRef: true,
    phases: ['phase1', 'phase2'],
    accentClass: 'border-sky-400/40 bg-sky-500/10 text-sky-600 dark:text-sky-300',
  },
  {
    id: 'star-trek-zero-cut-science-temporal',
    deckNumber: 2,
    name: '2. Science & Temporal',
    division: 'Science Division',
    colors: 'U -> Simic (U/G)',
    colorArray: ['U', 'G'],
    featuredCardArt: 'Simic Growth Chamber',
    phaseRole: '40-card Mono-Blue -> 60-card Simic Finale -> Feeds Picard Commander',
    phase1Summary: '40-card Blue Artifacts, Warp Counters & Temporal Anomaly tempo deck.',
    phase2Summary: 'Adds 20-card Green ramp, exploration, and Simic value engines.',
    phase3Summary: 'Contributes card draw, mana acceleration, and temporal recursion to Picard.',
    flagshipCards: ['Spock', 'Data', 'Seven of Nine', 'Warp Core Breach', 'Simic Growth Chamber'],
    hasBattleBoxRef: true,
    phases: ['phase1', 'phase2'],
    accentClass: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
  },
  {
    id: 'star-trek-zero-cut-borg-section-31',
    deckNumber: 3,
    name: '3. Borg & Section 31',
    division: 'Covert & Collective',
    colors: 'B -> Golgari (B/G)',
    colorArray: ['B', 'G'],
    featuredCardArt: 'Golgari Rot Farm',
    phaseRole: '40-card Mono-Black -> 60-card Golgari Finale -> Feeds Picard Commander',
    phase1Summary: '40-card Black Assimilation, Recursion & Covert Removal core.',
    phase2Summary: 'Adds 20-card Green graveyard recursion, life-drain, and Borg Cube resilience.',
    phase3Summary: 'Contributes targeted removal, assimilation payoffs, and recursive threats.',
    flagshipCards: ['The Borg Queen', 'Borg Cube', 'Locutus of Borg', 'Resistance Is Futile', 'Golgari Rot Farm'],
    hasBattleBoxRef: true,
    phases: ['phase1', 'phase2'],
    accentClass: 'border-violet-400/40 bg-violet-500/10 text-violet-600 dark:text-violet-300',
  },
  {
    id: 'star-trek-zero-cut-klingon-vanguard',
    deckNumber: 4,
    name: '4. Klingon Vanguard',
    division: 'Tactical / Security',
    colors: 'R -> Rakdos (R/B)',
    colorArray: ['R', 'B'],
    featuredCardArt: 'Blood Crypt',
    phaseRole: '40-card Mono-Red -> 60-card Rakdos Finale -> Feeds Picard Commander',
    phase1Summary: '40-card Red Warrior Aggro, First Strike & Combat Tricks core.',
    phase2Summary: 'Adds 20-card Black sacrifice value, ruthless removal, and Klingon Honor.',
    phase3Summary: 'Contributes aggressive combat finishers and artifact/creature disruption.',
    flagshipCards: ['Worf', 'I.K.S. Rotarran', 'Bat\'leth Strike', 'Qapla\'!', 'Blood Crypt'],
    hasBattleBoxRef: true,
    phases: ['phase1', 'phase2'],
    accentClass: 'border-rose-400/40 bg-rose-500/10 text-rose-600 dark:text-rose-300',
  },
  {
    id: 'star-trek-zero-cut-strange-new-worlds',
    deckNumber: 5,
    name: '5. Strange New Worlds',
    division: 'Exploration / Frontier',
    colors: 'G -> Selesnya / Boros (G/W)',
    colorArray: ['G', 'W'],
    featuredCardArt: 'Sacred Foundry',
    phaseRole: '40-card Mono-Green -> 60-card Frontier Finale -> Feeds Picard Commander',
    phase1Summary: '40-card Green Landfall, Crew & Away-Team exploration core.',
    phase2Summary: 'Adds 20-card White tokens, +1/+1 counters, and Federation diplomacy.',
    phase3Summary: 'Contributes fixing, token-generation, and wide-board Federation buffs.',
    flagshipCards: ['Christopher Pike', 'U.S.S. Discovery', 'Away Team', 'First Contact', 'Sacred Foundry'],
    hasBattleBoxRef: true,
    phases: ['phase1', 'phase2'],
    accentClass: 'border-amber-400/40 bg-amber-500/10 text-amber-600 dark:text-amber-300',
  },
  {
    id: 'star-trek-zero-cut-picard-commander',
    deckNumber: 6,
    name: '6. Picard Commander (WUBRG)',
    division: 'Flagship Commander',
    colors: '5-Color (WUBRG)',
    colorArray: ['W', 'U', 'B', 'R', 'G'],
    featuredCardArt: 'Command Tower',
    phaseRole: '100-Card Singleton Commander Convergence',
    phase1Summary: 'Sits ready as the 5-color showcase commander target for the whole box.',
    phase2Summary: 'Unlocks when all 5 mono/dual-color battle decks complete Season 2.',
    phase3Summary: 'Combines the best legends, ships, and sagas from Decks 1-5 into 100 singleton cards.',
    flagshipCards: ['Jean-Luc Picard, Fleet Admiral', 'U.S.S. Enterprise-D', 'Command Tower', 'Arcane Signet', 'All Good Things'],
    hasBattleBoxRef: false,
    phases: ['phase3'],
    accentClass: 'border-primary/50 bg-primary/10 text-primary',
  },
];

const SEASONS = [
  {
    season: 'Phase 1 · Pilot Season',
    cards: '40 Cards per Deck (x5)',
    desc: 'Pick any of the 5 mono-color 40-card decks right out of the box for fast, balanced 20-minute Star Trek Jump-In matches.',
  },
  {
    season: 'Phase 2 · Episode Booster',
    cards: '+20 Cards -> 60-Card Finale',
    desc: 'Crack the pre-sleeved 20-card Episode Booster for each deck to evolve it into a full 2-color 60-card Constructed battle deck.',
  },
  {
    season: 'Phase 3 · Convergence',
    cards: '100-Card Singleton Commander',
    desc: 'Merge the flagship legends, starships, and command staples from all 5 decks into the 5-color Picard Commander deck with zero wasted bulk.',
  },
];
export default function StarTrekZeroCutBattleBox() {
  const [phase, setPhase] = useState<PhaseFilter>('all');
  const [deckGalleryMap, setDeckGalleryMap] = useState<Record<string, DeckGalleryEntry>>({});
  const [loadingDecks, setLoadingDecks] = useState(true);
  const [deckLoadError, setDeckLoadError] = useState<string | null>(null);
  const [expandedDecks, setExpandedDecks] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    loadDeckGallery()
      .then((payload) => {
        if (cancelled) return;
        const map: Record<string, DeckGalleryEntry> = {};
        for (const entry of payload.entries) {
          if (entry.id.startsWith('star-trek-zero-cut-')) {
            map[entry.id] = entry;
          }
        }
        setDeckGalleryMap(map);
        setLoadingDecks(false);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setDeckLoadError(
          error instanceof Error ? error.message : 'Unable to load /data/deck-gallery.json',
        );
        setLoadingDecks(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const toggleDecklist = (deckId: string) => {
    setExpandedDecks((prev) => ({
      ...prev,
      [deckId]: !prev[deckId],
    }));
  };

  const visibleDecks =
    phase === 'all' ? ZERO_CUT_DECKS : ZERO_CUT_DECKS.filter((deck) => deck.phases.includes(phase));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <Link
            href="/battle-box"
            className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Battle Boxes
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/deck-gallery?search=star-trek-zero-cut"
              className="inline-flex items-center gap-1.5 rounded border border-border bg-card px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-foreground hover:border-primary hover:text-primary"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Open Visual Deck Gallery
            </Link>
          </div>
        </div>

        <header className="mt-6 rounded-lg border-2 border-border bg-card p-6 shadow-sm">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-primary">
            <Sparkles className="h-4 w-4" />
            <span>Star Trek Zero-Cut Battle Box · 40 -&gt; 60 -&gt; 100 Modular System</span>
          </div>
          <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
            Star Trek Zero-Cut Battle Box
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
            Five 40-card mono-color Jump-In decks that each evolve with a pre-sleeved 20-card Episode
            Booster into 60-card two-color Constructed decks, then converge into a 100-card 5-color
            Jean-Luc Picard Commander deck with zero wasted bulk.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {SEASONS.map((item) => (
              <div key={item.season} className="rounded border border-border bg-background/60 p-3.5">
                <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                  {item.season}
                </p>
                <p className="mt-1 text-sm font-bold text-foreground">{item.cards}</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </header>

        <section className="mt-8" aria-label="Phase filter">
          <div className="flex flex-wrap gap-2">
            {PHASE_TABS.map((tab) => {
              const active = phase === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPhase(tab.id)}
                  className={`rounded border px-3.5 py-2 text-left transition-colors ${
                    active
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground hover:border-primary/60'
                  }`}
                >
                  <div className="font-mono text-[11px] font-black uppercase tracking-wider">
                    {tab.label}
                  </div>
                  <div
                    className={`mt-0.5 text-[11px] ${
                      active ? 'text-primary-foreground/85' : 'text-muted-foreground'
                    }`}
                  >
                    {tab.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-6" aria-label="Star Trek Zero-Cut Decks">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-mono text-xs font-black uppercase tracking-widest text-muted-foreground">
              Showing {visibleDecks.length} of {ZERO_CUT_DECKS.length} Modular Decks
            </h2>
            {deckLoadError && (
              <p className="font-mono text-xs text-destructive" role="alert">
                {deckLoadError}
              </p>
            )}
          </div>

          <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {visibleDecks.map((deck) => (
              <ZeroCutDeckLayout
                key={deck.id}
                deck={deck}
                galleryEntry={deckGalleryMap[deck.id]}
                loadingDecks={loadingDecks}
                deckLoadError={deckLoadError}
                isExpanded={Boolean(expandedDecks[deck.id])}
                onToggleExpand={() => toggleDecklist(deck.id)}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
function ZeroCutDeckLayout({
  deck,
  galleryEntry,
  loadingDecks,
  deckLoadError,
  isExpanded,
  onToggleExpand,
}: {
  deck: ZeroCutDeck;
  galleryEntry?: DeckGalleryEntry;
  loadingDecks: boolean;
  deckLoadError: string | null;
  isExpanded: boolean;
  onToggleExpand: () => void;
}) {
  const isCommander = deck.phases.includes('phase3');
  const mainCards = galleryEntry?.main ?? [];
  const totalCards = galleryEntry?.mainCopies ?? (isCommander ? 100 : 60);
  const phase1Cards = isCommander ? 0 : 40;
  const phase2Cards = isCommander ? 0 : Math.max(0, totalCards - 40);
  const phase1Pct = isCommander ? 100 : Math.round((phase1Cards / Math.max(totalCards, 1)) * 100);
  const phase2Pct = isCommander ? 0 : 100 - phase1Pct;

  return (
    <article
      id={deck.id}
      className="flex scroll-mt-20 flex-col border-2 border-border bg-card shadow-sm"
    >
      <div
        className="relative aspect-video overflow-hidden p-4 text-white"
        aria-label="Featured card artwork"
        style={{ background: colorGradient(deck.colorArray) }}
      >
        <img
          src={`https://api.scryfall.com/cards/named?exact=${encodeURIComponent(
            deck.featuredCardArt,
          )}&format=image&version=art_crop`}
          alt={`${deck.featuredCardArt} artwork`}
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
          decoding="async"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15"
          aria-hidden="true"
        />
        <div className="relative z-10 flex h-full flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <span className="border border-white/50 bg-black/20 px-2 py-1 font-mono text-[9px] font-black uppercase tracking-widest">
                Deck {deck.deckNumber}
              </span>
              <span className="border border-white/50 bg-black/20 px-2 py-1 font-mono text-[9px] font-black uppercase tracking-widest">
                {isCommander ? 'Phase 3 · 100 Commander' : 'Phase 1 -> 2 · 40 -> 60'}
              </span>
            </div>
            <div
              className="flex gap-1"
              aria-label={`Colors: ${
                deck.colorArray.map((c) => colorName[c] ?? c).join(' ') || 'colorless'
              }`}
            >
              {deck.colorArray.map((color) => (
                <span
                  key={color}
                  aria-label={`${colorName[color] ?? color} mana`}
                  className="grid h-5 w-5 place-items-center rounded-full border border-white/60 bg-black/30 text-[9px] font-black"
                >
                  {color}
                </span>
              ))}
            </div>
          </div>

          <div>
            <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-white/75">
              {deck.division} · {deck.colors}
            </p>
            <h3 className="mt-1 max-w-[90%] text-xl font-black leading-tight">
              <Link href={`/deck-gallery/${deck.id}`} className="underline-offset-4 hover:underline">
                {deck.name}
              </Link>
            </h3>
            <p className="mt-1 text-xs font-semibold text-white/80">{deck.phaseRole}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="space-y-1.5 text-xs leading-5 text-muted-foreground">
          <p>
            <span className="font-semibold text-foreground">Phase 1:</span> {deck.phase1Summary}
          </p>
          <p>
            <span className="font-semibold text-foreground">Phase 2:</span> {deck.phase2Summary}
          </p>
          <p>
            <span className="font-semibold text-foreground">Phase 3:</span> {deck.phase3Summary}
          </p>
        </div>

        <div
          className="mt-4"
          aria-label={
            isCommander
              ? `${totalCards}-card Commander deck`
              : `${phase1Cards} Phase 1 and ${phase2Cards} Phase 2 cards`
          }
        >
          <div
            className="flex h-3 overflow-hidden rounded-sm border border-border"
            title={
              isCommander
                ? `${totalCards} Commander cards`
                : `${phase1Cards} Phase 1 / ${phase2Cards} Phase 2`
            }
          >
            <span className="bg-primary" style={{ width: `${phase1Pct}%` }} />
            {!isCommander && (
              <span className="bg-muted-foreground/45" style={{ width: `${phase2Pct}%` }} />
            )}
          </div>
          <div className="mt-1.5 flex justify-between font-mono text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
            {isCommander ? (
              <>
                <span>{totalCards} Commander</span>
                <span>Phase 3 Convergence</span>
              </>
            ) : (
              <>
                <span>{phase1Cards} Phase 1</span>
                <span>
                  +{phase2Cards} Phase 2 ({totalCards} Total)
                </span>
              </>
            )}
          </div>
        </div>

        <div className="mt-4 border-t border-border pt-3">
          <p className="font-mono text-[9px] font-black uppercase tracking-widest text-primary">
            Key Flagship Cards
          </p>
          <ul className="mt-2 space-y-1.5">
            {deck.flagshipCards.map((card) => (
              <li key={card} className="flex items-center justify-between gap-2 text-xs">
                <a
                  href={cardSearch(card)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-foreground underline decoration-border underline-offset-2 hover:text-primary hover:decoration-primary"
                >
                  {card}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 border-t border-border pt-3">
          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={isExpanded}
            className="inline-flex w-full items-center justify-between rounded border border-border bg-background px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <span>
              {isExpanded ? 'Hide Full Decklist' : 'Show Full Decklist'} (
              {mainCards.length > 0 ? `${totalCards} cards` : loadingDecks ? 'Loading...' : '0 cards'})
            </span>
            {isExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {isExpanded && (
            <div className="mt-2 max-h-72 overflow-y-auto rounded border border-border bg-muted/30 p-3">
              {loadingDecks ? (
                <p className="font-mono text-xs text-muted-foreground">
                  Loading full decklist from /data/deck-gallery.json...
                </p>
              ) : deckLoadError ? (
                <p className="font-mono text-xs text-destructive">{deckLoadError}</p>
              ) : mainCards.length === 0 ? (
                <p className="font-mono text-xs text-muted-foreground">
                  No decklist entries found for {deck.id}.
                </p>
              ) : (
                <ul className="space-y-1 font-mono text-xs">
                  {mainCards.map((card) => (
                    <li
                      key={`${deck.id}-${card.name}`}
                      className="flex items-baseline justify-between gap-2 border-b border-border/40 pb-1 last:border-b-0 last:pb-0"
                    >
                      <span className="text-foreground">
                        <span className="font-bold text-primary">{card.quantity} x</span>{' '}
                        <a
                          href={cardSearch(card.name)}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-primary hover:underline"
                        >
                          {card.name}
                        </a>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="mt-auto flex flex-wrap gap-2 border-t border-border pt-4">
          <Link
            href={`/deck-gallery/${deck.id}`}
            className="inline-flex items-center gap-1.5 rounded bg-primary px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-primary-foreground hover:opacity-90"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Open Visual Decklist
          </Link>
          {deck.hasBattleBoxRef && (
            <Link
              href={`/battle-box/deckbox/${deck.id}`}
              className="inline-flex items-center gap-1.5 rounded border border-border bg-background px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground hover:border-primary hover:text-primary"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Battle Box Sheet
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
