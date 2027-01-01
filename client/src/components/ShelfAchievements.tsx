import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';

type LocalBadge = { id: string; title: string; description: string; unlocked: boolean };

function readLocalAchievements(): LocalBadge[] {
  let hasTheme = false;
  let hasHand = false;
  let hasWatchlist = false;
  let hasSurgeon = false;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      hasTheme = Boolean(window.localStorage.getItem('mtgtracker-ach-theme'));
      hasHand = Boolean(window.localStorage.getItem('mtgtracker-ach-hand'));
      hasWatchlist = Boolean(window.localStorage.getItem('mtgtracker-ach-watchlist'));
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && (key.startsWith('mtgtracker-notes-') || key.startsWith('mtgtracker-lent-'))) {
          hasSurgeon = true;
          break;
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return [
    { id: 'theme', title: 'Theme Explorer', description: 'Switched color themes in the browser.', unlocked: hasTheme },
    { id: 'hand', title: 'Opening Hand Goldfisher', description: 'Tested a 7-card opening hand in the Deck Playtest Workbench.', unlocked: hasHand },
    { id: 'watchlist', title: 'Price Drop Watcher', description: 'Starred a card in your browser-local market watchlist.', unlocked: hasWatchlist },
    { id: 'surgeon', title: 'Deck Surgeon', description: 'Saved custom deck notes or tracked lent-out cards locally.', unlocked: hasSurgeon },
  ];
}

export function ShelfAchievements({ marduUnits, abzanUnits }: { marduUnits: number; abzanUnits: number }) {
  const [badges, setBadges] = useState<LocalBadge[]>([]);
  useEffect(() => {
    setBadges(readLocalAchievements());
  }, []);
  const unlockedCount = badges.filter((badge) => badge.unlocked).length;

  return (
    <details className="rounded-xl border border-border bg-card p-5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-base font-semibold">
          <Award className="h-4 w-4 text-primary" aria-hidden="true" /> Achievement badges
        </span>
        <span className="font-mono text-[10px] font-black uppercase tracking-wider text-primary">
          {unlockedCount} / {badges.length} local · {marduUnits}/3 Mardu · {abzanUnits}/3 Abzan
        </span>
      </summary>
      <div className="mt-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-background p-3">
            <div className="flex justify-between gap-2"><strong className="text-sm">Mardu Vanguard</strong><span className="font-mono text-xs text-muted-foreground">{marduUnits}/3</span></div>
            <p className="mt-1 text-[11px] text-muted-foreground">Three declared Mardu precon units unlock the achievement.</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-rose-600" style={{ width: `${Math.min(100, (marduUnits / 3) * 100)}%` }} /></div>
          </div>
          <div className="rounded-xl border border-border bg-background p-3">
            <div className="flex justify-between gap-2"><strong className="text-sm">Abzan Bastion</strong><span className="font-mono text-xs text-muted-foreground">{abzanUnits}/3</span></div>
            <p className="mt-1 text-[11px] text-muted-foreground">Three declared Abzan precon units unlock the achievement.</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-emerald-700" style={{ width: `${Math.min(100, (abzanUnits / 3) * 100)}%` }} /></div>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {badges.map((badge) => (
            <article key={badge.id} className={`rounded-xl border p-3 ${badge.unlocked ? 'border-emerald-600/50 bg-emerald-600/5' : 'border-border bg-background/60 opacity-80'}`}>
              <span className={`inline-flex items-center gap-1 font-mono text-[10px] font-black uppercase tracking-wider ${badge.unlocked ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                {badge.unlocked ? <><CheckCircle2 className="h-3.5 w-3.5" /> Unlocked</> : <><Lock className="h-3.5 w-3.5" /> Locked</>}
              </span>
              <h3 className="mt-1 text-sm font-black">{badge.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{badge.description}</p>
            </article>
          ))}
        </div>
      </div>
    </details>
  );
}
