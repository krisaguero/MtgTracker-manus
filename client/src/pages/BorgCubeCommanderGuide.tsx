import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Cpu,
  Layers,
  ShieldAlert,
  Sliders,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { loadDeckGallery, type DeckGalleryEntry } from '@/lib/deckGallery';

interface PillarItem {
  id: string;
  title: string;
  countLabel: string;
  summary: string;
  keyCards: string[];
}

interface CategoryBreakdown {
  label: string;
  count: number;
  pct: string;
  role: string;
}

interface PlayPath {
  id: 'A' | 'B' | 'C' | 'D';
  code: string;
  title: string;
  subtitle: string;
  winCondition: string;
  coreEngines: string[];
  pilotNotes: string[];
}

interface BracketPivot {
  id: '2.0' | '2.5-3.0' | '3.5-4.0';
  label: string;
  podMeta: string;
  description: string;
  removals: string[];
  additions: string[];
}

interface WatchlistCard {
  name: string;
  role: string;
  note: string;
}

const PILLARS: PillarItem[] = [
  {
    id: 'assimilation',
    title: '1. Assimilation & Artifact Recursion',
    countLabel: 'Core Engine',
    summary:
      'Every artifact creature and token feeds the collective. Untap engines and graveyard recursion turn single-use threats into inevitable board presence.',
    keyCards: ['Portal to Phyrexia', 'Unwinding Clock', 'Scrap Trawler', 'Myr Retriever'],
  },
  {
    id: 'drain',
    title: '2. Collective Aristocrat Drain',
    countLabel: 'Reach & Inevitability',
    summary:
      'When combat stalls behind pillow-fort boards, sacrifice outlets and death triggers convert drone tokens into lethal Orzhov life drain.',
    keyCards: ['Tombstone Stairwell', 'Marionette Apprentice', 'Mirkwood Bats', 'Zulaport Cutthroat'],
  },
  {
    id: 'combat',
    title: '3. Go-Wide Borg Combat & Anthems',
    countLabel: 'Board Pressure',
    summary:
      'Wide artifact creature boards scale rapidly with artifact-focused anthems, turning 1/1 drones and Servo/Myr tokens into an overwhelming swarm.',
    keyCards: ['Tempered Steel', 'Cybermen Squadron', 'Bronze Guardian', 'Losheel, Clockwork Scholar'],
  },
  {
    id: 'control',
    title: '4. Orzhov Removal & Reanimation',
    countLabel: 'Interaction Suite',
    summary:
      'Efficient white-black spot removal, modal wraths, and reanimation spells keep opposing combo engines offline while rebuilding our Cube.',
    keyCards: ['Swords to Plowshares', 'Anguished Unmaking', 'Farewell', 'Victimize'],
  },
];

const CATEGORY_BREAKDOWN: CategoryBreakdown[] = [
  { label: 'Commander', count: 1, pct: '1%', role: 'Orzhov Collective Helm' },
  { label: 'Creatures', count: 31, pct: '31%', role: 'Artifact drones, token generators & drain engines' },
  { label: 'Artifacts & Vehicles', count: 16, pct: '16%', role: 'Mana rocks, untap engines & finishers' },
  { label: 'Enchantments', count: 8, pct: '8%', role: 'Anthems, Tombstone Stairwell & recursion' },
  { label: 'Instants & Sorceries', count: 10, pct: '10%', role: 'Spot removal, board wipes & reanimation' },
  { label: 'Lands', count: 34, pct: '34%', role: 'Orzhov fixing, artifact lands & utility' },
];

const PLAY_PATHS: PlayPath[] = [
  {
    id: 'A',
    code: 'Path A',
    title: 'Assimilation & Untap Engine',
    subtitle: 'Value snowball via Unwinding Clock, mana rocks & Portal to Phyrexia',
    winCondition: 'Out-resource the table every turn cycle and lock boards with repeatable artifact recursion.',
    coreEngines: ['Unwinding Clock', 'Portal to Phyrexia', 'Clock of Omens', 'Trading Post', 'Scrap Trawler'],
    pilotNotes: [
      'Hold up instant-speed interaction and activated abilities on every opponent untap step.',
      'Pair Myr Retriever + Scrap Trawler + sacrifice outlets to loop high-impact artifacts.',
      'Protect your mana rocks early; Unwinding Clock turns every rock into four activations per round.',
    ],
  },
  {
    id: 'B',
    code: 'Path B',
    title: 'Collective Aristocrat Drain / Tombstone Stairwell',
    subtitle: 'Symmetric token waves converted into asymmetric Orzhov drain',
    winCondition: 'Resolve Tombstone Stairwell or an artifact-sac loop with drain payoffs to close without combat.',
    coreEngines: ['Tombstone Stairwell', 'Marionette Apprentice', 'Mirkwood Bats', "Nadier's Nightblade", 'Ashnod\'s Altar'],
    pilotNotes: [
      'Tombstone Stairwell triggers on every upkeep—if you have a drain piece in play, each turn cycle melts the table.',
      'Use Mirkwood Bats to double-dip on both token creation and token sacrifice/destruction.',
      'Keep instant-speed removal ready for opposing Soul Warden or graveyard hate pieces.',
    ],
  },
  {
    id: 'C',
    code: 'Path C',
    title: 'Go-Wide Borg Combat & Anthem Overrun',
    subtitle: 'Swarm the red zone with buffed artifact creatures and myriad/evasion',
    winCondition: 'Stack artifact anthems and swing wide with protected, evasive drone armies.',
    coreEngines: ['Tempered Steel', 'Cybermen Squadron', 'Bronze Guardian', 'Master of Etherium', 'Losheel, Clockwork Scholar'],
    pilotNotes: [
      'Deploy cheap artifact token makers on turns 2-4 before committing an anthem.',
      'Cybermen Squadron grants myriad to nonlegendary artifact creatures, multiplying ETB and attack triggers.',
      'Losheel prevents combat damage to attacking artifact creatures, letting you swing freely into blockers.',
    ],
  },
  {
    id: 'D',
    code: 'Path D',
    title: 'Control & Graveyard Reanimation Pivot',
    subtitle: 'Reset overextended boards and reanimate the biggest Borg threats',
    winCondition: 'Strip opposing threats with Orzhov sweepers and reanimate top-end bombs for pennies on the dollar.',
    coreEngines: ['Farewell', 'Victimize', 'Phyrexian Reclamation', 'Kaya the Inexorable', 'Portal to Phyrexia'],
    pilotNotes: [
      'Wait for two opponents to overcommit before firing a board wipe, keeping artifact mana intact.',
      'Use Victimize on a disposable Servo or Myr token to bring back two high-CMC threats.',
      'Kaya the Inexorable provides repeatable spot exile and recursion insurance against removal.',
    ],
  },
];

const BRACKET_PIVOTS: BracketPivot[] = [
  {
    id: '2.0',
    label: 'Bracket 2.0 (Casual Star Trek)',
    podMeta: 'Precon-adjacent · Flavor-first · Low tutor density',
    description:
      'Maximizes Star Trek / Borg collective flavor, thematic anthems, and telegraphed combat wins while trimming fast mana and oppressive locks.',
    removals: [
      'Portal to Phyrexia',
      'Unwinding Clock',
      'Tombstone Stairwell',
      'Ashnod\'s Altar',
      'Lotho, Corrupt Shirriff',
      'Mirkwood Bats',
      'Farewell',
      'Victimize',
    ],
    additions: [
      'One, Borg Evolved',
      'The Borg Queen',
      'Locutus of Borg',
      'Join the Collective',
      'The Best of Both Worlds',
      'Battle of Wolf 359',
      'Tempered Steel',
      'Elspeth Resplendent',
    ],
  },
  {
    id: '2.5-3.0',
    label: 'Bracket 2.5–3.0 (Inventory Build)',
    podMeta: 'Baseline $0 Cut · 22,489-Card Collective · Balanced Synergy',
    description:
      'The exact zero-dollar inventory configuration built straight from existing binder and bulk stock. Balances combat anthems, aristocrat reach, and interactive answers.',
    removals: [
      'No swaps required — this is the 100-card baseline list.',
      'Keep all 31 Creatures & 16 Artifacts/Vehicles intact.',
      'Retain 34-land Orzhov mana base.',
      'Preserve 8 Enchantments & 10 Instants/Sorceries.',
      'Slot 5: Baseline',
      'Slot 6: Baseline',
      'Slot 7: Baseline',
      'Slot 8: Baseline',
    ],
    additions: [
      '100-Card Zero-Dollar Inventory Build Active',
      'All 4 Strategic Pillars represented',
      'Unwinding Clock + Portal to Phyrexia top-end',
      'Tombstone Stairwell aristocrat pivot ready',
      'Slot 5: Baseline',
      'Slot 6: Baseline',
      'Slot 7: Baseline',
      'Slot 8: Baseline',
    ],
  },
  {
    id: '3.5-4.0',
    label: 'Bracket 3.5–4.0 (High-Power Pods)',
    podMeta: 'Optimized Interaction · Faster Clocks · Tighter Curve',
    description:
      'Replaces slower combat top-end with compact drain loops, free/cheap interaction, and high-efficiency Orzhov staples to compete at high-power tables.',
    removals: [
      'Bronze Guardian',
      'Losheel, Clockwork Scholar',
      'Trading Post',
      'Tempered Steel',
      'Elspeth Resplendent',
      'Battle of Wolf 359',
      'Myr Battlesphere',
      'Phyrexian Triniform',
    ],
    additions: [
      'Kambal, Profiteering Mayor',
      'Lotho, Corrupt Shirriff',
      'Sorin of House Markov',
      'Bleachbone Verge',
      'Vault of Champions',
      'Shadowy Backstreet',
      'Ark of Hunger',
      'Anguished Unmaking',
    ],
  },
];

const STAR_TREK_WATCHLIST: WatchlistCard[] = [
  { name: 'One, Borg Evolved', role: 'Collective Payoff', note: 'Synergizes directly with artifact creature density and adaptation counters.' },
  { name: 'The Borg Queen', role: 'Hive Commander / Liege', note: 'Amplifies drone tokens and punishes opponents for resisting assimilation.' },
  { name: 'Locutus of Borg', role: 'Assimilation Engine', note: 'Steals or converts opposing threats into collective assets.' },
  { name: 'Cybermen Squadron', role: 'Myriad Force Multiplier', note: 'Grants myriad to nonlegendary artifact creatures for explosive combat turns.' },
  { name: 'Tempered Steel', role: 'Core Anthem', note: '+2/+2 to all artifact creatures turns 1/1 drones into immediate clocks.' },
  { name: 'Join the Collective', role: 'Assimilation Spell', note: 'On-theme conversion and token generation for wide Orzhov boards.' },
  { name: 'The Best of Both Worlds', role: 'Saga / Finisher', note: 'Multi-chapter value engine bridging early setup and late-game dominance.' },
  { name: 'Battle of Wolf 359', role: 'Asymmetric Sweeper', note: 'Punishes non-artifact boards while leaving the Borg collective standing.' },
];

const GENERAL_WATCHLIST: WatchlistCard[] = [
  { name: 'Bleachbone Verge', role: 'Fixing Land', note: 'Untapped Orzhov verge land that smooths early W/B pips.' },
  { name: 'Kambal, Profiteering Mayor', role: 'Token Mirror & Drain', note: 'Copies opposing tokens and drains the table whenever tokens enter.' },
  { name: 'Lotho, Corrupt Shirriff', role: 'Treasure Ramp', note: 'Generates Treasures every turn cycle in multi-spell Commander pods.' },
  { name: 'Ark of Hunger', role: 'Artifact Drain Engine', note: 'Converts artifact critical mass into repeatable life swing.' },
  { name: 'Marionette Apprentice', role: 'Fabricate + Drain', note: '2-mana artifact drain body that brings its own Servo token.' },
  { name: 'Mirkwood Bats', role: 'Token Burn', note: 'Triggers on both creating and sacrificing/losing tokens.' },
  { name: "Nadier's Nightblade", role: 'Token Leave-Play Drain', note: 'Redundant aristocrat trigger for Treasure, Servo, and Zombie tokens.' },
  { name: 'Sorin of House Markov', role: 'Lifegain / Flip Threat', note: 'Cheap Orzhov planeswalker that turns drain into burst damage.' },
  { name: 'Kaya the Inexorable', role: 'Removal & Recursion', note: 'Exiles problem permanents and protects key threats with ghostform counters.' },
  { name: 'Vault of Champions', role: 'Multiplayer Dual', note: 'Enters untapped in Commander pods with zero tempo loss.' },
  { name: 'Shadowy Backstreet', role: 'Surveil Dual', note: 'Fetchable Orzhov surveil land that fuels graveyard recursion.' },
  { name: 'Elspeth Resplendent', role: 'Shield Counter Engine', note: 'Finds 3-CMC or less permanents and protects key engines with shield counters.' },
];

const FALLBACK_DECKLIST = `COMMANDER:
1 Kambal, Profiteering Mayor

CREATURES (31):
1 Marionette Apprentice
1 Mirkwood Bats
1 Nadier's Nightblade
1 Lotho, Corrupt Shirriff
1 Scrap Trawler
1 Myr Retriever
1 Cybermen Squadron
1 Bronze Guardian
1 Losheel, Clockwork Scholar
1 Master of Etherium
1 Zulaport Cutthroat
1 Cruel Celebrant
1 Elas il-Kor, Sadistic Pilgrim
1 Bartolome del Presidio
1 Viscera Seer
1 Wurmcoil Engine
1 Myr Battlesphere
1 Solemn Simulacrum
1 Filigree Familiar
1 Circuit Mender
1 Oswald Fiddlebender
1 Teshar, Ancestor's Apostle
1 Karmic Guide
1 Reveillark
1 Sun Titan
1 Steel Overseer
1 Chief of the Foundry
1 Foundry Inspector
1 Jhoira's Familiar
1 Junk Diver
1 Workshop Assistant

ARTIFACTS & VEHICLES (16):
1 Sol Ring
1 Arcane Signet
1 Orzhov Signet
1 Talisman of Hierarchy
1 Mind Stone
1 Thought Vessel
1 Unwinding Clock
1 Portal to Phyrexia
1 Clock of Omens
1 Ashnod's Altar
1 Trading Post
1 Skullclamp
1 Swiftfoot Boots
1 Lightning Greaves
1 Smuggler's Copter
1 Weatherlight

ENCHANTMENTS (8):
1 Tombstone Stairwell
1 Tempered Steel
1 Phyrexian Reclamation
1 Bastion of Remembrance
1 Kaya's Ghostform
1 Intangible Virtue
1 Anointed Procession
1 Black Market Connections

INSTANTS & SORCERIES (10):
1 Swords to Plowshares
1 Path to Exile
1 Anguished Unmaking
1 Generous Gift
1 Despark
1 Deadly Dispute
1 Village Rites
1 Farewell
1 Victimize
1 Austere Command

LANDS (34):
1 Command Tower
1 Vault of Champions
1 Shadowy Backstreet
1 Bleachbone Verge
1 Godless Shrine
1 Caves of Koilos
1 Isolated Chapel
1 Shattered Sanctum
1 Concealed Courtyard
1 Orzhov Basilica
1 Vault of Whispers
1 Ancient Den
1 Darksteel Citadel
1 Goldmire Bridge
1 Spire of Industry
1 Inventors' Fair
1 Buried Ruin
1 Academy Ruins
1 Phyrexian Tower
1 High Market
1 Bojuka Bog
1 Reliquary Tower
6 Plains
6 Swamp`;

function formatGalleryDecklist(entry: DeckGalleryEntry): string {
  const commanders = entry.helm?.commanders ?? [];
  const mainCards = entry.main ?? [];
  const lines: string[] = [];

  if (commanders.length > 0) {
    lines.push('COMMANDER:');
    for (const cmd of commanders) {
      lines.push(`1 ${cmd.name}`);
    }
    lines.push('');
  }

  if (mainCards.length > 0) {
    lines.push('MAINBOARD:');
    for (const card of mainCards) {
      lines.push(`${card.quantity || 1} ${card.name}`);
    }
  }

  return lines.join('\n').trim() || FALLBACK_DECKLIST;
}

export default function BorgCubeCommanderGuide() {
  const [activePath, setActivePath] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [activeBracket, setActiveBracket] = useState<'2.0' | '2.5-3.0' | '3.5-4.0'>('2.5-3.0');
  const [copied, setCopied] = useState(false);
  const [decklistText, setDecklistText] = useState<string>(FALLBACK_DECKLIST);
  const [deckEntry, setDeckEntry] = useState<DeckGalleryEntry | null>(null);

  useEffect(() => {
    let mounted = true;
    loadDeckGallery()
      .then((payload) => {
        if (!mounted) return;
        const found = payload.entries?.find(
          (entry) => entry.id === 'borg-cube-zero-dollar-collective'
        );
        if (found) {
          setDeckEntry(found);
          setDecklistText(formatGalleryDecklist(found));
        }
      })
      .catch(() => {
        // Keep fallback decklist if gallery JSON is unavailable
      });
    return () => {
      mounted = false;
    };
  }, []);

  const currentPath = PLAY_PATHS.find((p) => p.id === activePath) ?? PLAY_PATHS[0];
  const currentBracket = BRACKET_PIVOTS.find((b) => b.id === activeBracket) ?? BRACKET_PIVOTS[1];

  const handleCopyDecklist = async () => {
    try {
      await navigator.clipboard.writeText(decklistText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-10">
        {/* Hero Banner */}
        <section className="relative overflow-hidden border-2 border-border bg-card">
          <div className="relative h-64 sm:h-80 w-full overflow-hidden">
            <img
              src={`https://api.scryfall.com/cards/named?exact=${encodeURIComponent(
                'Portal to Phyrexia'
              )}&format=image&version=art_crop`}
              alt="Portal to Phyrexia — Borg Cube Commander Dossier"
              className="w-full h-full object-cover object-center opacity-45"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-card via-card/80 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-bold uppercase tracking-wider border border-emerald-500/40 bg-emerald-500/15 text-emerald-300">
                  $0 Added Spend
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-bold uppercase tracking-wider border border-border bg-background/80 text-foreground">
                  22,489-Card Inventory
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-bold uppercase tracking-wider border border-amber-500/40 bg-amber-500/15 text-amber-300">
                  Orzhov W/B
                </span>
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
                  Borg Cube: The $0, 22,489-Card Collective Dossier
                </h1>
                <p className="text-sm sm:text-base text-muted-foreground max-w-3xl">
                  An interactive Orzhov Commander blueprint forged exclusively from existing
                  collection stock—blending artifact untap loops, Tombstone Stairwell drain, and
                  Star Trek assimilation flavor without spending an extra dollar.
                </p>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/deck-gallery/borg-cube-zero-dollar-collective"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-mono font-bold bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                >
                  <Layers className="w-4 h-4" />
                  Open 100-Card Visual Decklist
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/blog/borg-cube-22489-cards-zero-dollar-commander"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-mono font-bold border-2 border-border bg-background/80 hover:bg-accent transition-colors"
                >
                  <BookOpen className="w-4 h-4" />
                  Read Companion Blog Post
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Strategic Pillars & Category Breakdown */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-border pb-3">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
                Architecture &amp; Ratios
              </p>
              <h2 className="text-xl sm:text-2xl font-bold">
                4 Strategic Pillars &amp; 100-Card Category Breakdown
              </h2>
            </div>
            <span className="text-xs font-mono text-muted-foreground">
              {deckEntry ? `Synced with ${deckEntry.title}` : '100-Card Orzhov Collective'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PILLARS.map((pillar) => (
              <div
                key={pillar.id}
                className="border-2 border-border bg-card p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-base">{pillar.title}</h3>
                  <span className="text-xs font-mono px-2 py-0.5 border border-border bg-background text-muted-foreground">
                    {pillar.countLabel}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {pillar.summary}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {pillar.keyCards.map((card) => (
                    <span
                      key={card}
                      className="text-xs font-mono px-2 py-0.5 bg-background border border-border"
                    >
                      {card}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="border-2 border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Cpu className="w-4 h-4 text-primary" />
                100-Card Category Breakdown
              </h3>
              <span className="text-xs font-mono font-bold px-2.5 py-1 border border-border bg-background">
                Total = 100 Cards
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {CATEGORY_BREAKDOWN.map((cat) => (
                <div
                  key={cat.label}
                  className="border border-border bg-background p-3 space-y-1"
                >
                  <div className="text-2xl font-mono font-bold">{cat.count}</div>
                  <div className="text-xs font-bold">{cat.label}</div>
                  <div className="text-[11px] font-mono text-muted-foreground">{cat.pct}</div>
                  <p className="text-[11px] text-muted-foreground leading-snug pt-1">
                    {cat.role}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Play Paths Tabs */}
        <section className="space-y-4">
          <div className="border-b border-border pb-3">
            <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
              Tactical Execution
            </p>
            <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <Swords className="w-5 h-5 text-primary" />
              Interactive Play Paths (Path A – D)
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PLAY_PATHS.map((path) => {
              const isActive = path.id === activePath;
              return (
                <button
                  key={path.id}
                  type="button"
                  onClick={() => setActivePath(path.id)}
                  className={`p-3 text-left border-2 transition-colors ${
                    isActive
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <div className="text-xs font-mono font-bold uppercase">{path.code}</div>
                  <div className="text-xs sm:text-sm font-semibold mt-0.5 line-clamp-2">
                    {path.title}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="border-2 border-border bg-card p-6 space-y-4">
            <div className="space-y-1">
              <span className="text-xs font-mono uppercase tracking-wider text-primary">
                {currentPath.code}
              </span>
              <h3 className="text-lg sm:text-xl font-bold">{currentPath.title}</h3>
              <p className="text-sm text-muted-foreground">{currentPath.subtitle}</p>
            </div>

            <div className="border border-border bg-background p-3.5 text-sm">
              <span className="font-mono font-bold text-xs uppercase tracking-wider text-muted-foreground block mb-1">
                Win Condition
              </span>
              {currentPath.winCondition}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
                  Core Engine Cards
                </h4>
                <div className="flex flex-wrap gap-2">
                  {currentPath.coreEngines.map((card) => (
                    <span
                      key={card}
                      className="text-xs font-mono px-2.5 py-1 border border-border bg-background"
                    >
                      {card}
                    </span>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
                  Pilot Notes
                </h4>
                <ul className="space-y-1.5 text-sm text-muted-foreground list-disc list-inside">
                  {currentPath.pilotNotes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive 8-Card Bracket Pivot Switcher */}
        <section className="space-y-4">
          <div className="border-b border-border pb-3">
            <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
              Pod Calibration
            </p>
            <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <Sliders className="w-5 h-5 text-primary" />
              Interactive 8-Card Bracket Pivot Switcher
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {BRACKET_PIVOTS.map((pivot) => {
              const isSelected = pivot.id === activeBracket;
              return (
                <button
                  key={pivot.id}
                  type="button"
                  onClick={() => setActiveBracket(pivot.id)}
                  className={`px-4 py-2.5 text-xs sm:text-sm font-mono font-bold border-2 transition-colors ${
                    isSelected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {pivot.label}
                </button>
              );
            })}
          </div>

          <div className="border-2 border-border bg-card p-6 space-y-5">
            <div className="space-y-1">
              <div className="text-xs font-mono text-primary uppercase tracking-wider">
                {currentBracket.podMeta}
              </div>
              <h3 className="text-lg font-bold">{currentBracket.label}</h3>
              <p className="text-sm text-muted-foreground">{currentBracket.description}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-rose-500/30 bg-rose-500/5 p-4 space-y-2">
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-rose-400">
                  − 8 Cards Out
                </div>
                <ul className="space-y-1.5 text-sm font-mono">
                  {currentBracket.removals.map((card) => (
                    <li key={card} className="flex items-center gap-2">
                      <span className="text-rose-400">−</span>
                      <span>{card}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2">
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                  + 8 Cards In
                </div>
                <ul className="space-y-1.5 text-sm font-mono">
                  {currentBracket.additions.map((card) => (
                    <li key={card} className="flex items-center gap-2">
                      <span className="text-emerald-400">+</span>
                      <span>{card}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Recent Set Upgrade Watchlist (2025-2026) */}
        <section className="space-y-6">
          <div className="border-b border-border pb-3">
            <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
              Future Assimilation Targets
            </p>
            <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              Recent Set Upgrade Watchlist (2025–2026)
            </h2>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Star Trek (&ldquo;We Are the Borg&rdquo;) Upgrades
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {STAR_TREK_WATCHLIST.map((card) => (
                <div
                  key={card.name}
                  className="border border-border bg-card p-3.5 space-y-1.5"
                >
                  <div className="font-bold text-sm">{card.name}</div>
                  <div className="text-[11px] font-mono text-amber-400">{card.role}</div>
                  <p className="text-xs text-muted-foreground leading-snug">{card.note}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" />
              2025–2026 General Releases
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {GENERAL_WATCHLIST.map((card) => (
                <div
                  key={card.name}
                  className="border border-border bg-card p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm">{card.name}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 border border-border bg-background text-muted-foreground">
                      {card.role}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-snug">{card.note}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* One-Click Copy Decklist & Footer CTA */}
        <section className="border-2 border-border bg-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-bold">
                One-Click Copy Decklist (Moxfield / Archidekt Format)
              </h2>
              <p className="text-sm text-muted-foreground">
                Export the complete 100-card Borg Cube Collective list directly to your deck
                builder or jump into the visual card gallery.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyDecklist}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-mono font-bold border-2 border-primary bg-primary text-primary-foreground hover:opacity-90 transition-opacity shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  Copied 100-Card List!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy Decklist
                </>
              )}
            </button>
          </div>

          <pre className="max-h-56 overflow-y-auto border border-border bg-background p-4 text-xs font-mono text-muted-foreground whitespace-pre-wrap">
            {decklistText}
          </pre>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2 border-t border-border">
            <p className="text-xs font-mono text-muted-foreground">
              Want to inspect every printing, mana curve, and art crop in the 100-card build?
            </p>
            <Link
              href="/deck-gallery/borg-cube-zero-dollar-collective"
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-mono font-bold border-2 border-border bg-background hover:bg-accent transition-colors"
            >
              Open 100-Card Visual Decklist
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
