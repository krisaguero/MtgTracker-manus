import { useState } from 'react';
import { Link } from 'wouter';
import { ArrowLeft, BookOpen, Layers, Sparkles, Compass, Shield, Cpu, Skull, Flame, Sprout, Crown, ExternalLink } from 'lucide-react';
type PhaseFilter = 'all' | 'phase1' | 'phase2' | 'phase3';

interface ZeroCutDeck {
  id: string;
  name: string;
  division: string;
  colors: string;
  phaseRole: string;
  phase1Summary: string;
  phase2Summary: string;
  phase3Summary: string;
  flagshipCards: string[];
  hasBattleBoxRef: boolean;
  phases: Exclude<PhaseFilter, 'all'>[];
  accentClass: string;
}

const PHASE_TABS: { id: PhaseFilter; label: string; subtitle: string }[] = [
  { id: 'all', label: 'All Phases (40 -> 60 -> 100)', subtitle: 'Full 6-deck modular progression' },
  { id: 'phase1', label: 'Phase 1: 40-Card Mono', subtitle: '5 mono-color core jump-in decks' },
  { id: 'phase2', label: 'Phase 2: 60-Card Finale', subtitle: '+20-card episode booster upgrades' },
  { id: 'phase3', label: 'Phase 3: 100-Card Commander', subtitle: 'Flagship Commander convergence' },
];

const ZERO_CUT_DECKS: ZeroCutDeck[] = [
  {
    id: 'star-trek-zero-cut-starfleet-command',
    name: '1. Starfleet Command',
    division: 'Command Division',
    colors: 'W -> Azorius (W/U)',
    phaseRole: '40-card Mono-White -> 60-card Azorius Finale -> Feeds Picard Commander',
    phase1Summary: 'Mono-White Starfleet officers, spacecraft, and Federation tokens.',
    phase2Summary: '+20-card Azorius (W/U) episode booster for artifact and blink synergies.',
    phase3Summary: 'Contributes core White/Azorius officers and Enterprise/Federation payoffs to Picard.',
    flagshipCards: ['Captain Jean-Luc Picard', 'Una Chin-Riley, Number One', 'Brad Boimler, Eager Ensign', 'Emergency Medical Hologram', 'U.S.S. Excelsior'],
    hasBattleBoxRef: true,
    phases: ['phase1', 'phase2'],
    accentClass: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  },
  {
    id: 'star-trek-zero-cut-science-temporal',
    name: '2. Science & Temporal',
    division: 'Science Division',
    colors: 'U -> Simic (G/U)',
    phaseRole: '40-card Mono-Blue -> 60-card Simic Finale -> Feeds Picard Commander',
    phase1Summary: 'Mono-Blue Clue generation, tempo, and bounce/counter interaction.',
    phase2Summary: '+20-card Simic (G/U) episode booster for value engines and ramp.',
    phase3Summary: 'Contributes Blue/Simic temporal engines, Clues, and science officers to Picard.',
    flagshipCards: ['Spock', 'Data', 'Daniels', 'Tendi', 'U.S.S. Cerritos'],
    hasBattleBoxRef: true,
    phases: ['phase1', 'phase2'],
    accentClass: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  },
  {
    id: 'star-trek-zero-cut-borg-section-31',
    name: '3. Borg & Section 31',
    division: 'Operations / Covert Black',
    colors: 'B -> Golgari (B/G)',
    phaseRole: '40-card Mono-Black -> 60-card Golgari Finale -> Villain Pod Boss',
    phase1Summary: 'Mono-Black Borg drones, Section 31 operatives, and targeted removal.',
    phase2Summary: '+20-card Golgari (B/G) episode booster for recursion, graveyard value, and Assimilation.',
    phase3Summary: 'Serves as the 60-card villain finale deck or Archenemy-style pod challenger.',
    flagshipCards: ['Borg Drones', 'Section 31 Operatives', 'Assimilation Payoffs', 'Graveyard Recursion'],
    hasBattleBoxRef: true,
    phases: ['phase1', 'phase2'],
    accentClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  },
  {
    id: 'star-trek-zero-cut-klingon-vanguard',
    name: '4. Klingon Vanguard',
    division: 'Tactical / Vanguard',
    colors: 'R -> Rakdos (B/R)',
    phaseRole: '40-card Mono-Red -> 60-card Rakdos Finale -> Aggro Pod Challenger',
    phase1Summary: 'Mono-Red Klingon warriors, Burnham, and fast burn/combat pressure.',
    phase2Summary: '+20-card Rakdos (B/R) episode booster for sacrifice, haste, and Genesis Effect recursion.',
    phase3Summary: 'Keeps multiplayer tables honest as an aggressive 60-card finale pod deck.',
    flagshipCards: ['Klingon Warriors', 'Burnham', 'Genesis Effect', 'Rakdos Sacrifice'],
    hasBattleBoxRef: true,
    phases: ['phase1', 'phase2'],
    accentClass: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  },
  {
    id: 'star-trek-zero-cut-strange-new-worlds',
    name: '5. Strange New Worlds',
    division: 'Exploration / Xenobiology',
    colors: 'G -> Naya (R/W/G)',
    phaseRole: '40-card Mono-Green -> 60-card Naya Finale -> Feeds Picard Commander',
    phase1Summary: 'Mono-Green ramp, xenobiology creatures, and Moopsy/Sehlat threats.',
    phase2Summary: '+20-card Naya (R/W/G) episode booster for go-wide buffs and First Contact payoffs.',
    phase3Summary: 'Supplies Green ramp and exploration staples into the 100-card Commander shell.',
    flagshipCards: ['Moopsy', 'Sehlat', 'First Contact Payoffs', 'Xenobiology Threats'],
    hasBattleBoxRef: true,
    phases: ['phase1', 'phase2'],
    accentClass: 'border-lime-500/40 bg-lime-500/10 text-lime-300',
  },
  {
    id: 'star-trek-zero-cut-picard-commander',
    name: '6. Picard Flagship Commander',
    division: 'Flagship Commander',
    colors: 'Bant / Federation (100-Card)',
    phaseRole: 'Phase 3 Convergence: 100-Card Singleton Commander Finale',
    phase1Summary: 'Draws foundational Starfleet officers and mono-color staples from Phase 1.',
    phase2Summary: 'Absorbs Azorius, Simic, and Federation episode booster upgrades from Phase 2.',
    phase3Summary: 'Full 100-card Commander table finale led by Captain Jean-Luc Picard.',
    flagshipCards: ['Captain Jean-Luc Picard', 'Picard, Leading by Example', 'Una Chin-Riley', 'U.S.S. Enterprise', 'Warp Core'],
    hasBattleBoxRef: false,
    phases: ['phase3'],
    accentClass: 'border-primary/50 bg-primary/10 text-primary',
  },
];
export function StarTrekZeroCutBattleBox() {
  const [activePhase, setActivePhase] = useState<PhaseFilter>('all');

  const visibleDecks =
    activePhase === 'all'
      ? ZERO_CUT_DECKS
      : ZERO_CUT_DECKS.filter((deck) => deck.phases.includes(activePhase));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b-2 border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-2 font-mono text-xs font-bold uppercase text-muted-foreground"
          >
            <Link href="/battle-box" className="inline-flex items-center gap-1 hover:text-primary">
              <ArrowLeft className="h-3.5 w-3.5" />
              Battle Box Hub
            </Link>
            <span>/</span>
            <Link href="/deck-gallery" className="hover:text-primary">
              Deck Archive
            </Link>
            <span>/</span>
            <span className="text-foreground">Star Trek Zero-Cut</span>
          </nav>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl space-y-3">
              <div className="inline-flex items-center gap-2 border-2 border-primary/40 bg-primary/10 px-3 py-1 font-mono text-xs font-black uppercase text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                Featured Battle Box · 40 → 60 → 100 Modular Progression
              </div>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
                Star Trek Zero-Cut Battle Box
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Six modular Star Trek decks engineered for zero-cut progression: start with 40-card mono-color
                jump-in pods, snap in 20-card episode boosters for 60-card finales, and converge into a 100-card
                Picard Commander table.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/blog/star-trek-mtg-zero-cut-battle-box-commander-guide"
                className="inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-4 py-2 font-mono text-xs font-black uppercase text-primary-foreground hover:opacity-90"
              >
                <BookOpen className="h-4 w-4" />
                Read Full Master Guide
              </Link>
              <Link
                href="/battle-box"
                className="inline-flex min-h-11 items-center gap-2 border-2 border-border bg-background px-4 py-2 font-mono text-xs font-black uppercase hover:border-primary"
              >
                <Layers className="h-4 w-4" />
                Battle Box Hub
              </Link>
              <Link
                href="/deck-gallery"
                className="inline-flex min-h-11 items-center gap-2 border-2 border-border bg-background px-4 py-2 font-mono text-xs font-black uppercase hover:border-primary"
              >
                <Compass className="h-4 w-4" />
                Deck Archive
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <section aria-label="Phase filter">
          <div className="flex flex-wrap gap-2">
            {PHASE_TABS.map((tab) => {
              const isActive = activePhase === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivePhase(tab.id)}
                  className={`flex flex-col items-start border-2 px-4 py-2.5 text-left transition-colors ${
                    isActive
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground hover:border-primary'
                  }`}
                >
                  <span className="font-mono text-xs font-black uppercase">
                    {tab.id === 'all' ? 'All Phases (40 → 60 → 100)' : tab.label}
                  </span>
                  <span
                    className={`text-[11px] ${
                      isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'
                    }`}
                  >
                    {tab.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section aria-label="Star Trek Zero-Cut decks" className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleDecks.map((deck) => (
            <article
              key={deck.id}
              className="flex flex-col justify-between border-2 border-border bg-card p-6 transition-colors hover:border-primary"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className={`inline-block border px-2 py-0.5 font-mono text-[11px] font-black uppercase ${deck.accentClass}`}>
                      {deck.division}
                    </span>
                    <h2 className="mt-2 text-lg font-black tracking-tight">{deck.name}</h2>
                    <p className="font-mono text-xs font-bold text-muted-foreground">{deck.colors}</p>
                  </div>
                  <span className="border border-border bg-background px-2 py-1 font-mono text-[11px] font-bold uppercase text-muted-foreground">
                    {deck.hasBattleBoxRef ? '40 → 60' : '100-Card'}
                  </span>
                </div>

                <div className="border-t border-border pt-3">
                  <p className="font-mono text-[11px] font-black uppercase text-primary">
                    Phase 1 → Phase 2 → Phase 3 Role
                  </p>
                  <p className="mt-1 text-xs font-semibold text-foreground">{deck.phaseRole}</p>
                  <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                    <li><strong className="text-foreground">P1:</strong> {deck.phase1Summary}</li>
                    <li><strong className="text-foreground">P2:</strong> {deck.phase2Summary}</li>
                    <li><strong className="text-foreground">P3:</strong> {deck.phase3Summary}</li>
                  </ul>
                </div>

                <div className="border-t border-border pt-3">
                  <p className="font-mono text-[11px] font-black uppercase text-muted-foreground">
                    Flagship Cards
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {deck.flagshipCards.map((card) => (
                      <span
                        key={card}
                        className="border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground"
                      >
                        {card}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-4">
                <Link
                  href={`/deck-gallery/${deck.id}`}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 border-2 border-primary bg-primary px-3 py-2 font-mono text-xs font-black uppercase text-primary-foreground hover:opacity-90"
                >
                  Full Decklist
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                {deck.hasBattleBoxRef && (
                  <Link
                    href={`/battle-box/deckbox/${deck.id}`}
                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 border-2 border-border bg-background px-3 py-2 font-mono text-xs font-black uppercase text-foreground hover:border-primary"
                  >
                    Battle Box Ref
                  </Link>
                )}
              </div>
            </article>
          ))}
        </section>

        <section
          aria-label="Table-Night Game Flow and Teardown"
          className="border-2 border-border bg-card p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-mono text-sm font-black uppercase tracking-wide text-primary">
                Table-Night Game Flow &amp; Teardown
              </h2>
              <p className="text-xs text-muted-foreground">
                Zero-cut modular protocol for a 2-3 hour Star Trek night.
              </p>
            </div>
            <Link
              href="/blog/star-trek-mtg-zero-cut-battle-box-commander-guide"
              className="font-mono text-xs font-black uppercase text-primary hover:underline"
            >
              Full Setup &amp; Sleeve Guide →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="border border-border bg-background p-4">
              <p className="font-mono text-xs font-black uppercase text-foreground">1. Phase 1 (40-Card)</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Deal the 5 mono-color 40-card cores for fast 15-minute warm-up pods.
              </p>
            </div>
            <div className="border border-border bg-background p-4">
              <p className="font-mono text-xs font-black uppercase text-foreground">2. Phase 2 (+20 Booster)</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Snap each division&apos;s 20-card episode booster into its core to play 60-card finales.
              </p>
            </div>
            <div className="border border-border bg-background p-4">
              <p className="font-mono text-xs font-black uppercase text-foreground">3. Phase 3 (100-Card)</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Converge Federation cores into Picard Commander for the end-of-night multiplayer boss game.
              </p>
            </div>
            <div className="border border-border bg-background p-4">
              <p className="font-mono text-xs font-black uppercase text-foreground">4. Zero-Cut Teardown</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Sort by inner-sleeve color dot or booster divider—no decklists rewritten between sessions.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default StarTrekZeroCutBattleBox;
