import { useEffect, useMemo, useState } from 'react';
import { Link, useSearch } from 'wouter';
import {
  ExternalLink,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
  Square,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  parseClientDecklist,
  type CustomCardMetadata,
} from '@/lib/duel/deckParser';
import {
  runMonteCarloSimulation,
  simulateDuel,
} from '@/lib/duel/simulatorEngine';
import { buildFallbackNarration } from '@/lib/duel/storyNarrator';
import type {
  DuelFormat,
  DuelNarrationResult,
  DuelSimulationResult,
  MonteCarloSummary,
  NarratorPersona,
  TableTwistId,
} from '@/lib/duel/types';
import { useDuelNarrator } from '@/hooks/useDuelNarrator';
import { buildTcgplayerMassEntryUrl } from '@/lib/affiliateLinks';

const VAULT_PRESETS = [
  { file: 'borg-cube-master-orzhov.txt', label: 'Borg Cube Master (Orzhov)' },
  { file: 'starfleet-command-phase2-azorius.txt', label: 'Starfleet Command Phase II (Azorius)' },
  { file: 'star-wars-jedi-rebel-bant.txt', label: 'Jedi Rebel Alliance (Bant)' },
  { file: 'star-wars-sith-empire-grixis.txt', label: 'Sith Empire (Grixis)' },
  { file: 'star-wars-bounty-syndicate-jund.txt', label: 'Bounty Syndicate (Jund)' },
  { file: 'star-wars-separatist-walkers-mardu.txt', label: 'Separatist Walkers (Mardu)' },
] as const;

const PERSONAS: NarratorPersona[] = [
  '90s Fantasy Novel',
  'Esports Shoutcaster',
  'Dark Phyrexian Chronicler',
  'Starfleet Tactical Log',
];

const TWISTS: { id: TableTwistId; label: string }[] = [
  { id: 'none', label: 'Standard Rules (No Twist)' },
  { id: 'orbital-supremacy', label: 'Orbital Supremacy (Artifact MV Draw/Treasure)' },
  { id: 'the-great-aurora', label: 'The Great Aurora (10+ Life / 5+ Deaths Wipe)' },
  { id: 'bounty-of-the-wilds', label: 'Bounty of the Wilds (10+ Combat Damage Emblem)' },
];

export default function ArenaDuelPage() {
  const searchStr = useSearch();
  const params = useMemo(() => new URLSearchParams(searchStr), [searchStr]);

  const [customMap, setCustomMap] = useState<Map<string, CustomCardMetadata>>(
    () => new Map()
  );
  const [format, setFormat] = useState<DuelFormat>('Commander');
  const [seed, setSeed] = useState<string>(
    () => params.get('seed') || 'latveria-orbital-42'
  );
  const [tableTwist, setTableTwist] = useState<TableTwistId>(() => {
    const s = params.get('scenario') || '';
    if (s.includes('orbital')) return 'orbital-supremacy';
    if (s.includes('shadowmoor')) return 'the-great-aurora';
    if (s.includes('forged')) return 'bounty-of-the-wilds';
    return 'none';
  });
  const [persona, setPersona] = useState<NarratorPersona>('90s Fantasy Novel');

  const [p1Preset, setP1Preset] = useState<string>(VAULT_PRESETS[0].file);
  const [p2Preset, setP2Preset] = useState<string>(VAULT_PRESETS[1].file);
  const [p1Name, setP1Name] = useState<string>(VAULT_PRESETS[0].label);
  const [p2Name, setP2Name] = useState<string>(VAULT_PRESETS[1].label);
  const [p1Text, setP1Text] = useState<string>('');
  const [p2Text, setP2Text] = useState<string>('');

  const [simulation, setSimulation] = useState<DuelSimulationResult | null>(null);
  const [monteCarlo, setMonteCarlo] = useState<MonteCarloSummary | null>(null);
  const [narration, setNarration] = useState<DuelNarrationResult | null>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const audio = useDuelNarrator(narration);

  useEffect(() => {
    fetch('/data/custom-set-cards.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { cards?: Record<string, CustomCardMetadata> } | null) => {
        if (!data?.cards) return;
        const next = new Map<string, CustomCardMetadata>();
        for (const entry of Object.values(data.cards)) {
          next.set(entry.name.toLowerCase(), entry);
        }
        setCustomMap(next);
      })
      .catch(() => {});
  }, []);

  const loadPreset = async (slot: 'p1' | 'p2', file: string) => {
    const meta = VAULT_PRESETS.find((v) => v.file === file);
    try {
      const res = await fetch(`/decklists/sidekick-vault/${file}`);
      if (!res.ok) return;
      const text = await res.text();
      if (slot === 'p1') {
        setP1Preset(file);
        setP1Name(meta?.label ?? file);
        setP1Text(text);
      } else {
        setP2Preset(file);
        setP2Name(meta?.label ?? file);
        setP2Text(text);
      }
    } catch {
      // ignore network error
    }
  };

  useEffect(() => {
    void loadPreset('p1', VAULT_PRESETS[0].file);
    void loadPreset('p2', VAULT_PRESETS[1].file);
  }, []);

  const p1Profile = useMemo(
    () => parseClientDecklist(p1Name, p1Text, customMap),
    [p1Name, p1Text, customMap]
  );
  const p2Profile = useMemo(
    () => parseClientDecklist(p2Name, p2Text, customMap),
    [p2Name, p2Text, customMap]
  );

  const handleSimulate = async () => {
    audio.stop();
    setMonteCarlo(null);
    const sim = simulateDuel(p1Profile, p2Profile, {
      format,
      seed,
      tableTwist,
    });
    setSimulation(sim);

    const localNarration = buildFallbackNarration(sim, persona);
    setNarration(localNarration);

    try {
      const res = await fetch('/api/duel/narrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ simulation: sim, persona }),
      });
      if (res.ok) {
        const data = (await res.json()) as { narration?: DuelNarrationResult };
        if (data.narration) {
          setNarration(data.narration);
        }
      }
    } catch {
      // keep local fallback narration
    }
  };

  const handleMonteCarlo = () => {
    audio.stop();
    const mc = runMonteCarloSimulation(p1Profile, p2Profile, {
      format,
      baseSeed: seed,
      runs: 100,
      tableTwist,
    });
    setMonteCarlo(mc);
  };

  useEffect(() => {
    if (simulation) {
      setNarration(buildFallbackNarration(simulation, persona));
    }
  }, [persona, simulation]);

  const handleShareSeed = () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('seed', seed);
    void navigator.clipboard?.writeText(url.toString());
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b-2 border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-8">
          <p className="font-mono text-xs font-black uppercase tracking-[0.2em] text-primary">
            v1.5 AI Arena Studio
          </p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
                AI Arena Auto-Battler &amp; Battle Audio
              </h1>
              <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
                Deterministic 10–12 turn Commander &amp; Brawlternative simulation paired with
                multi-persona chronicle narration, Web Speech API playback, and procedural battle audio cues.
              </p>
            </div>
            <Link
              href="/scenarios"
              className="border-2 border-border bg-background px-3 py-2 font-mono text-xs font-black uppercase hover:border-primary"
            >
              Campaign Scenarios →
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8">
        {/* Controls Bar */}
        <section className="grid gap-3 border-2 border-border bg-card p-4 md:grid-cols-4">
          <div>
            <label className="block font-mono text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Format
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as DuelFormat)}
              className="mt-1 w-full border border-border bg-background px-3 py-2 text-xs font-bold"
            >
              <option value="Commander">Commander (40 Life · 21 Cmdr)</option>
              <option value="Brawlternative">Brawlternative (25 Life)</option>
            </select>
          </div>

          <div>
            <label className="block font-mono text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Table Twist
            </label>
            <select
              value={tableTwist}
              onChange={(e) => setTableTwist(e.target.value as TableTwistId)}
              className="mt-1 w-full border border-border bg-background px-3 py-2 text-xs font-bold"
            >
              {TWISTS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-mono text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Narrator Persona
            </label>
            <select
              value={persona}
              onChange={(e) => setPersona(e.target.value as NarratorPersona)}
              className="mt-1 w-full border border-border bg-background px-3 py-2 text-xs font-bold"
            >
              {PERSONAS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-mono text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Deterministic Seed
            </label>
            <div className="mt-1 flex gap-1.5">
              <input
                type="text"
                value={seed}
                onChange={(e) => setSeed(e.target.value)}
                className="min-w-0 flex-1 border border-border bg-background px-2.5 py-2 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => setSeed(`seed-${Math.floor(Math.random() * 90000 + 10000)}`)}
                title="Randomize seed"
                className="border border-border bg-background px-2.5 py-2 hover:border-primary"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* Dual Deck Inputs */}
        <section className="grid gap-4 lg:grid-cols-2">
          {[
            {
              slot: 'p1' as const,
              title: 'Player 1 Deck',
              preset: p1Preset,
              name: p1Name,
              setName: setP1Name,
              text: p1Text,
              setText: setP1Text,
              profile: p1Profile,
              massEntryLink: buildTcgplayerMassEntryUrl('arena-duel-player-1'),
            },
            {
              slot: 'p2' as const,
              title: 'Player 2 Deck',
              preset: p2Preset,
              name: p2Name,
              setName: setP2Name,
              text: p2Text,
              setText: setP2Text,
              profile: p2Profile,
              massEntryLink: buildTcgplayerMassEntryUrl('arena-duel-player-2'),
            },
          ].map((deck) => (
            <div key={deck.slot} className="border-2 border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-mono text-xs font-black uppercase tracking-wider text-primary">
                  {deck.title}
                </h2>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {deck.profile.totalCount} cards · {deck.profile.customSetCount} custom
                </span>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <select
                  value={deck.preset}
                  onChange={(e) => void loadPreset(deck.slot, e.target.value)}
                  className="border border-border bg-background px-2.5 py-2 text-xs font-semibold"
                >
                  {VAULT_PRESETS.map((v) => (
                    <option key={v.file} value={v.file}>
                      {v.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={deck.name}
                  onChange={(e) => deck.setName(e.target.value)}
                  placeholder="Deck name"
                  className="border border-border bg-background px-2.5 py-2 text-xs font-bold"
                />
              </div>
              <textarea
                rows={7}
                value={deck.text}
                onChange={(e) => deck.setText(e.target.value)}
                placeholder="Paste plaintext, Arena, or Sidekick Vault decklist..."
                className="mt-2.5 w-full border border-border bg-background p-2.5 font-mono text-xs leading-5"
              />
              <div className="mt-2 border-t border-border pt-2 text-xs">
                <a
                  href={deck.massEntryLink.href}
                  target="_blank"
                  rel={deck.massEntryLink.isTracked ? 'sponsored noopener noreferrer' : 'noopener noreferrer'}
                  className="inline-flex min-h-10 items-center gap-1.5 font-mono font-bold text-primary underline underline-offset-4"
                >
                  Open TCGplayer Mass Entry <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <p className="text-muted-foreground">
                  This decklist stays in this browser. Copy and paste it into the retailer only if you choose; custom cards may not be recognized.
                  {deck.massEntryLink.isTracked ? ' We may earn a commission from a purchase through this link.' : ' This link is untracked; we earn no commission from it.'}
                </p>
              </div>
            </div>
          ))}
        </section>

        {/* Action Buttons */}
        <section className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handleSimulate()}
            className="inline-flex items-center gap-2 border-2 border-primary bg-primary px-5 py-2.5 font-mono text-xs font-black uppercase tracking-wider text-primary-foreground hover:opacity-90"
          >
            <Swords className="h-4 w-4" />
            Simulate Match
          </button>
          <button
            type="button"
            onClick={handleMonteCarlo}
            className="inline-flex items-center gap-2 border-2 border-border bg-card px-4 py-2.5 font-mono text-xs font-black uppercase tracking-wider hover:border-primary"
          >
            <Sparkles className="h-4 w-4 text-primary" />
            Run 100x Monte Carlo
          </button>
          <button
            type="button"
            onClick={handleShareSeed}
            className="inline-flex items-center gap-2 border border-border bg-background px-3 py-2.5 font-mono text-xs font-bold uppercase hover:border-primary"
          >
            <Share2 className="h-3.5 w-3.5" />
            {copiedLink ? 'Seed URL Copied' : 'Share Seed'}
          </button>
        </section>

        {/* Monte Carlo Summary */}
        {monteCarlo && (
          <section className="border-2 border-primary/50 bg-card p-4">
            <h2 className="font-mono text-xs font-black uppercase tracking-wider text-primary">
              100x Monte Carlo Batch Results ({monteCarlo.format})
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <div className="border border-border bg-background p-3">
                <div className="font-mono text-[10px] uppercase text-muted-foreground">
                  {monteCarlo.p1_name}
                </div>
                <div className="mt-1 text-2xl font-black">{monteCarlo.p1_win_rate}%</div>
                <div className="text-xs text-muted-foreground">{monteCarlo.p1_wins} wins</div>
              </div>
              <div className="border border-border bg-background p-3">
                <div className="font-mono text-[10px] uppercase text-muted-foreground">
                  {monteCarlo.p2_name}
                </div>
                <div className="mt-1 text-2xl font-black">{monteCarlo.p2_win_rate}%</div>
                <div className="text-xs text-muted-foreground">{monteCarlo.p2_wins} wins</div>
              </div>
              <div className="border border-border bg-background p-3">
                <div className="font-mono text-[10px] uppercase text-muted-foreground">
                  Avg Length
                </div>
                <div className="mt-1 text-2xl font-black">{monteCarlo.average_turns} turns</div>
                <div className="text-xs text-muted-foreground">{monteCarlo.draws} draws</div>
              </div>
              <div className="border border-border bg-background p-3">
                <div className="font-mono text-[10px] uppercase text-muted-foreground">
                  Top Win Condition
                </div>
                <div className="mt-1 text-sm font-black">{monteCarlo.top_win_condition}</div>
              </div>
            </div>
          </section>
        )}

        {/* Match Result & AI Battle Audio */}
        {simulation && narration && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Story & Audio Player */}
            <section className="space-y-4 border-2 border-border bg-card p-5 lg:col-span-7">
              <div className="border-b border-border pb-3">
                <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                  AI Battle Chronicler · {narration.persona}
                </p>
                <h2 className="mt-1 text-xl font-black">{narration.headline}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  MVP: <strong>{simulation.mvp_card}</strong> · Final Life: {simulation.p1.final_life} vs{' '}
                  {simulation.p2.final_life}
                </p>
              </div>

              {/* Audio Controls */}
              <div className="flex flex-wrap items-center gap-2 border border-border bg-background p-3">
                {!audio.isSpeaking ? (
                  <button
                    type="button"
                    onClick={() => audio.play(0)}
                    className="inline-flex items-center gap-1.5 border border-primary bg-primary px-3 py-1.5 font-mono text-xs font-black uppercase text-primary-foreground"
                  >
                    <Play className="h-3.5 w-3.5" /> Play Battle Audio
                  </button>
                ) : audio.isPaused ? (
                  <button
                    type="button"
                    onClick={audio.resume}
                    className="inline-flex items-center gap-1.5 border border-primary bg-primary px-3 py-1.5 font-mono text-xs font-black uppercase text-primary-foreground"
                  >
                    <Play className="h-3.5 w-3.5" /> Resume
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={audio.pause}
                    className="inline-flex items-center gap-1.5 border border-primary bg-primary px-3 py-1.5 font-mono text-xs font-black uppercase text-primary-foreground"
                  >
                    <Pause className="h-3.5 w-3.5" /> Pause
                  </button>
                )}

                <button
                  type="button"
                  onClick={audio.stop}
                  className="inline-flex items-center gap-1 border border-border px-2.5 py-1.5 font-mono text-xs font-bold uppercase hover:border-primary"
                >
                  <Square className="h-3 w-3" /> Stop
                </button>

                <button
                  type="button"
                  onClick={() => audio.play(0)}
                  className="inline-flex items-center gap-1 border border-border px-2.5 py-1.5 font-mono text-xs font-bold uppercase hover:border-primary"
                >
                  <RotateCcw className="h-3 w-3" /> Restart
                </button>

                <button
                  type="button"
                  onClick={() => audio.setSfxEnabled(!audio.sfxEnabled)}
                  className="inline-flex items-center gap-1 border border-border px-2.5 py-1.5 font-mono text-xs font-bold uppercase hover:border-primary"
                >
                  {audio.sfxEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-primary" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  SFX {audio.sfxEnabled ? 'On' : 'Off'}
                </button>

                <label className="ml-auto flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase">
                  Speed {audio.rate.toFixed(2)}x
                  <input
                    type="range"
                    min="0.75"
                    max="1.6"
                    step="0.05"
                    value={audio.rate}
                    onChange={(e) => audio.setRate(parseFloat(e.target.value))}
                    className="w-20"
                  />
                </label>
              </div>

              {/* Story Feed */}
              <div className="max-h-[28rem] space-y-2.5 overflow-y-auto pr-1">
                {narration.turns.map((item, idx) => (
                  <button
                    key={`${item.turn}-${idx}`}
                    type="button"
                    onClick={() => audio.play(idx)}
                    className={`block w-full border p-3 text-left text-sm leading-relaxed transition-colors ${
                      audio.activeTurnIndex === idx
                        ? 'border-primary bg-primary/10'
                        : 'border-border bg-background hover:border-primary/50'
                    }`}
                  >
                    <span className="mr-2 font-mono text-[10px] font-black uppercase text-primary">
                      Turn {item.turn}
                    </span>
                    {item.text}
                  </button>
                ))}
              </div>

              <p className="border-t border-border pt-3 text-xs font-semibold text-muted-foreground">
                {narration.summary}
              </p>
            </section>

            {/* Combat Box Score */}
            <section className="border-2 border-border bg-card p-5 lg:col-span-5">
              <h2 className="font-mono text-xs font-black uppercase tracking-wider text-primary">
                Turn-by-Turn Combat Box Score
              </h2>
              <div className="mt-3 max-h-[34rem] space-y-2 overflow-y-auto pr-1">
                {simulation.combat_log.map((entry, idx) => (
                  <div
                    key={`${entry.turn}-${entry.active_player}-${idx}`}
                    className="border border-border bg-background p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase text-muted-foreground">
                      <span>
                        Turn {entry.turn} · {entry.active_player.toUpperCase()}
                      </span>
                      <span>
                        Life {entry.p1_life} / {entry.p2_life}
                      </span>
                    </div>
                    <p className="mt-1">
                      <strong>P1:</strong> {entry.p1_action}
                    </p>
                    <p className="mt-0.5">
                      <strong>P2:</strong> {entry.p2_action}
                    </p>
                    {entry.twist_event && (
                      <p className="mt-1 font-semibold text-primary">
                        Twist: {entry.twist_event}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
