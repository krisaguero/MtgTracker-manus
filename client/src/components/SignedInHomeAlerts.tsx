import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Bell, X } from 'lucide-react';
import { useAuth } from '@/_core/hooks/useAuth';
import { loadOwnedPrecons } from '@/lib/preconInventory';
import {
  buildOwnedPreconAlerts,
  type OwnedPreconAlert,
  type PublicMarketFeedForAlert,
  type SpoilerRadarForAlert,
  type UpgradeGuideForAlert,
} from '@/lib/ownedPreconAlerts';

const DISMISSED_ALERTS_KEY = 'mtg_tracker_owned_precon_alerts_v1';

type Props = { spoilerRadar: SpoilerRadarForAlert | null };
type GuideData = { guides?: UpgradeGuideForAlert[] };

function readDismissed(storageKey: string) {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(storageKey) || '[]');
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string').slice(-300) : [];
  } catch {
    return [];
  }
}

function saveDismissed(storageKey: string, ids: string[]) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(ids.slice(-300)));
  } catch {
    // Alert dismissal remains available for the current view if storage is unavailable.
  }
}

function alertLabel(alert: OwnedPreconAlert) {
  if (alert.kind === 'budget-add') return 'Budget add';
  if (alert.kind === 'mechanic') return 'New mechanic';
  return 'Tailored spoiler';
}

export function SignedInHomeAlerts({ spoilerRadar }: Props) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id;
  const [ownedPrecons, setOwnedPrecons] = useState<ReturnType<typeof loadOwnedPrecons>>([]);
  const [guides, setGuides] = useState<UpgradeGuideForAlert[]>([]);
  const [marketFeed, setMarketFeed] = useState<PublicMarketFeedForAlert | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const storageKey = `${DISMISSED_ALERTS_KEY}:${userId ?? 'signed-out'}`;

  useEffect(() => {
    if (!userId) {
      setOwnedPrecons([]);
      setGuides([]);
      setMarketFeed(null);
      setLoaded(false);
      return;
    }

    let cancelled = false;
    const currentOwned = loadOwnedPrecons();
    setOwnedPrecons(currentOwned);
    setDismissed(readDismissed(`${DISMISSED_ALERTS_KEY}:${userId}`));
    setLoaded(false);

    if (currentOwned.length === 0) {
      setGuides([]);
      setMarketFeed(null);
      setLoaded(true);
      return () => { cancelled = true; };
    }

    void Promise.all([
      fetch('/mtg-movers.json', { cache: 'no-store' }).then(async response => {
        if (!response.ok) throw new Error('Daily market feed is unavailable.');
        return response.json() as Promise<PublicMarketFeedForAlert>;
      }),
      import('@/data/commanderPreconUpgradeResearch.json'),
    ]).then(([feed, guideModule]) => {
      if (cancelled) return;
      const data = guideModule.default as GuideData;
      setMarketFeed(feed);
      setGuides(Array.isArray(data.guides) ? data.guides : []);
      setLoaded(true);
    }).catch(() => {
      if (cancelled) return;
      setMarketFeed(null);
      setGuides([]);
      setLoaded(true);
    });

    return () => { cancelled = true; };
  }, [userId]);

  const alerts = useMemo(() => buildOwnedPreconAlerts({
    ownedPrecons,
    guides,
    marketFeed,
    spoilerRadar,
  }), [ownedPrecons, guides, marketFeed, spoilerRadar]);
  const visibleAlerts = alerts.filter(alert => !dismissed.includes(alert.id));

  if (authLoading || !user || ownedPrecons.length === 0) return null;

  const dismiss = (alertId: string) => {
    setDismissed(current => {
      const next = current.includes(alertId) ? current : [...current, alertId];
      saveDismissed(storageKey, next);
      return next;
    });
  };

  return (
    <section aria-label="Alerts & highlights" className="mb-4 border-2 border-primary/40 bg-card p-3 shadow-sm sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-primary" aria-hidden="true" />
          <h2 className="font-mono text-[11px] font-black uppercase tracking-[0.18em] text-primary">Alerts &amp; highlights</h2>
        </div>
        <span className="font-mono text-[10px] uppercase text-muted-foreground">For precons marked owned here</span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Matches run in this browser against your local precon list and the latest public market and spoiler feeds. Market prices are estimates, not checkout quotes.</p>
      {!loaded ? (
        <p role="status" className="mt-3 text-sm text-muted-foreground">Checking today’s market watch and spoiler updates…</p>
      ) : visibleAlerts.length === 0 ? (
        <p className="mt-3 border border-border bg-background p-3 text-sm text-muted-foreground">No new owned-precon matches in the latest refresh.</p>
      ) : (
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {visibleAlerts.map(alert => <AlertCard key={alert.id} alert={alert} onDismiss={() => dismiss(alert.id)} />)}
        </div>
      )}
    </section>
  );
}

function AlertCard({ alert, onDismiss }: { alert: OwnedPreconAlert; onDismiss: () => void }) {
  return (
    <article className="relative border border-border bg-background p-3 pr-10">
      <button type="button" onClick={onDismiss} aria-label={`Dismiss ${alert.title}`} className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground">
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
      <div className="flex flex-wrap items-center gap-2">
        <span className="border border-primary/50 bg-primary/5 px-2 py-1 font-mono text-[9px] font-black uppercase tracking-wider text-primary">{alertLabel(alert)}</span>
        <span className="font-mono text-[10px] text-muted-foreground">{alert.dateLabel}</span>
      </div>
      <h3 className="mt-2 text-sm font-black leading-snug">{alert.title}{alert.priceUsd !== undefined && <span className="ml-2 font-mono text-primary">${alert.priceUsd.toFixed(2)}</span>}</h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{alert.detail}</p>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold">
        <a href={alert.deckHref} className="inline-flex items-center gap-1 text-primary hover:underline">{alert.deckName}<ArrowUpRight className="h-3 w-3" aria-hidden="true" /></a>
        {alert.sourceHref && <a href={alert.sourceHref} target={alert.sourceHref.startsWith('http') ? '_blank' : undefined} rel={alert.sourceHref.startsWith('http') ? 'noopener noreferrer' : undefined} className="inline-flex items-center gap-1 text-primary hover:underline">{alert.sourceLabel}<ArrowUpRight className="h-3 w-3" aria-hidden="true" /></a>}
        {alert.cardHref && <a href={alert.cardHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">Printing search<ArrowUpRight className="h-3 w-3" aria-hidden="true" /></a>}
      </div>
    </article>
  );
}
