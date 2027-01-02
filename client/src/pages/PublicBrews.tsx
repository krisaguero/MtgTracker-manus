import { useEffect, useMemo, useState } from 'react';
import { Dices, Copy, Share2, ArrowRight } from 'lucide-react';
import { awardAchievement, appendRefParam } from '@/lib/achievementEngine';

type BrewStatus = 'brew_idea' | 'playtested' | 'built_in_paper';
type PublicBrew = {
  id: string;
  title: string;
  format: string;
  commander?: string;
  status: BrewStatus;
  gamesPlayed?: number;
  publicHandle: string;
  avatar?: string;
  notes: string;
  decklist: string;
};

const STATUS_LABELS: Record<BrewStatus, string> = {
  brew_idea: 'BREW IDEA',
  playtested: 'PLAYTESTED',
  built_in_paper: 'BUILT IN PAPER',
};

function parseDecklist(text: string): string[] {
  const cards: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^(\d+)\s*[x×]?\s+(.+)$/i);
    if (match) {
      const qty = Math.min(60, Math.max(1, Number(match[1])));
      for (let i = 0; i < qty; i += 1) cards.push(match[2].trim());
    } else {
      cards.push(trimmed);
    }
  }
  return cards;
}

function dealSeven(cards: string[]): string[] {
  const pool = [...cards];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 7);
}

export default function PublicBrews() {
  const [brews, setBrews] = useState<PublicBrew[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | BrewStatus>('all');
  const [formatFilter, setFormatFilter] = useState('all');
  const [hand, setHand] = useState<{ brewId: string; cards: string[]; label: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/data/public-brews.json')
      .then((response) => (response.ok ? response.json() : []))
      .then((data) => {
        if (active && Array.isArray(data)) setBrews(data as PublicBrew[]);
      })
      .catch(() => {
        if (active) setBrews([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const formats = useMemo(() => Array.from(new Set(brews.map((brew) => brew.format).filter(Boolean))).sort(), [brews]);
  const filtered = useMemo(
    () => brews.filter((brew) => (statusFilter === 'all' || brew.status === statusFilter) && (formatFilter === 'all' || brew.format === formatFilter)),
    [brews, statusFilter, formatFilter]
  );

  const shareBuild = async (brew: PublicBrew) => {
    const base = typeof window !== 'undefined' ? `${window.location.origin}/brews?build=${encodeURIComponent(brew.id)}` : `/brews?build=${encodeURIComponent(brew.id)}`;
    const url = appendRefParam(base);
    try {
      if (navigator.share) await navigator.share({ title: brew.title, text: 'View this DeckTune brew', url });
      else await navigator.clipboard.writeText(url);
    } catch {
      // ignore cancelled share
    }
    awardAchievement('share-decklist');
    awardAchievement('friend-share-link');
    setCopiedId(brew.id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const copyDecklist = async (brew: PublicBrew) => {
    try {
      await navigator.clipboard.writeText(brew.decklist);
      awardAchievement('share-decklist');
      setCopiedId(brew.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const runDealSeven = (brew: PublicBrew) => {
    const cards = parseDecklist(brew.decklist);
    setHand({ brewId: brew.id, cards: dealSeven(cards), label: brew.title });
    awardAchievement('deal-7-run', { uniqueKey: brew.id });
  };

  const mulligan = () => {
    if (!hand) return;
    const brew = brews.find((item) => item.id === hand.brewId);
    if (!brew) return;
    setHand({ brewId: hand.brewId, cards: dealSeven(parseDecklist(brew.decklist)), label: hand.label });
    awardAchievement('mulligan-maniac', { uniqueKey: hand.brewId });
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">
      <header className="border-b-2 border-border pb-5">
        <p className="font-mono text-xs font-black uppercase tracking-[0.22em] text-primary">Public brews board</p>
        <h1 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">Brews from the play table</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">Approved public brew entries. No emails, owner names, or private inventory totals appear here. Send your own brew through the contribute form.</p>
        <a href="/contribute" className="mt-4 inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-4 py-2 font-mono text-xs font-black uppercase tracking-wider text-primary-foreground hover:opacity-90">Submit a brew <ArrowRight className="h-4 w-4" /></a>
      </header>

      <section className="mt-5 flex flex-wrap items-end gap-4" aria-label="Filter public brews">
        <div>
          <p className="mb-2 font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">Status</p>
          <div className="flex flex-wrap gap-2">
            {([['all', 'ALL'], ['brew_idea', STATUS_LABELS.brew_idea], ['playtested', STATUS_LABELS.playtested], ['built_in_paper', STATUS_LABELS.built_in_paper]] as const).map(([value, label]) => (
              <button key={value} type="button" onClick={() => setStatusFilter(value)} aria-pressed={statusFilter === value} className={`min-h-11 border-2 px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider ${statusFilter === value ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary'}`}>{label}</button>
            ))}
          </div>
        </div>
        <label className="text-xs font-semibold">Format
          <select value={formatFilter} onChange={(event) => setFormatFilter(event.target.value)} className="mt-1 block min-h-11 border border-border bg-background px-3 text-sm">
            <option value="all">All formats</option>
            {formats.map((format) => <option key={format} value={format}>{format}</option>)}
          </select>
        </label>
      </section>

      {hand ? (
        <section className="mt-5 border-2 border-primary bg-card p-4" aria-label="Deal 7 playtest hand">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black">Deal 7 · {hand.label}</h2>
            <div className="flex gap-2">
              <button type="button" onClick={mulligan} className="min-h-10 border-2 border-border px-3 font-mono text-xs font-black uppercase hover:border-primary">Mulligan</button>
              <button type="button" onClick={() => setHand(null)} className="min-h-10 border-2 border-border px-3 font-mono text-xs font-black uppercase hover:border-primary">Close</button>
            </div>
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {hand.cards.map((name, index) => <li key={`${name}-${index}`} className="border border-border bg-background p-2 text-sm font-semibold">{name}</li>)}
          </ul>
          {hand.cards.length < 7 ? <p className="mt-2 text-xs text-muted-foreground">This example list has fewer than 7 cards.</p> : null}
        </section>
      ) : null}

      <section className="mt-6 grid gap-4 md:grid-cols-2" aria-label="Public brews">
        {filtered.length ? filtered.map((brew) => (
          <article key={brew.id} className="border-2 border-border bg-card p-5">
            <div className="flex items-start gap-3">
              {brew.avatar ? <img src={brew.avatar} alt={`${brew.publicHandle} avatar`} className="h-12 w-12 rounded-full border-2 border-border object-cover" loading="lazy" /> : null}
              <div className="min-w-0 flex-1">
                <span className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">{STATUS_LABELS[brew.status] ?? brew.status}</span>
                <h2 className="mt-1 text-xl font-black">{brew.title}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{brew.format}{brew.commander ? ` · ${brew.commander}` : ''} · by {brew.publicHandle}</p>
              </div>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{brew.notes}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => runDealSeven(brew)} className="inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider text-primary-foreground hover:opacity-90"><Dices className="h-4 w-4" /> Deal 7 playtest</button>
              <button type="button" onClick={() => void copyDecklist(brew)} className="inline-flex min-h-11 items-center gap-2 border-2 border-border px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider hover:border-primary"><Copy className="h-4 w-4" /> {copiedId === brew.id ? 'Copied' : 'Copy Decklist'}</button>
              <button type="button" onClick={() => void shareBuild(brew)} className="inline-flex min-h-11 items-center gap-2 border-2 border-border px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider hover:border-primary"><Share2 className="h-4 w-4" /> Share Build</button>
            </div>
          </article>
        )) : <p className="border-2 border-dashed border-border p-8 text-sm text-muted-foreground">No public brews match these filters yet.</p>}
      </section>
    </main>
  );
}
