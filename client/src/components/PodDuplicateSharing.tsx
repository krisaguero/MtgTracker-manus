import { useCallback, useEffect, useState } from 'react';
import { Link } from 'wouter';
import { duplicateLeadCount, unmatchedNameCounts } from '@/lib/shelfDuplicateLeads';
import {
  listPodDuplicateShares,
  loadPodSharingSettings,
  refreshPodDuplicateShares,
  savePodDuplicatePreference,
  type PodSharingSetting,
  type SharedDuplicate,
} from '@/lib/podPrivacy';

export function PodDuplicateSharing({ refreshKey, unmatchedCards = [] }: { refreshKey?: unknown; unmatchedCards?: Array<{ name: string; quantity: number }> }) {
  const [settings, setSettings] = useState<PodSharingSetting[]>([]);
  const [shares, setShares] = useState<Record<string, SharedDuplicate[]>>({});
  const [busyPod, setBusyPod] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await loadPodSharingSettings();
      setSettings(result.settings);
      const next: Record<string, SharedDuplicate[]> = {};
      for (const setting of result.settings) {
        if (setting.share_duplicate_counts) await refreshPodDuplicateShares(result.config, result.session, setting.pod_id);
        next[setting.pod_id] = await listPodDuplicateShares(result.config, result.session, setting.pod_id);
      }
      setShares(next);
    } catch {
      setError('Duplicate-only pod sharing is not available yet for this signed-in account.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload, refreshKey]);

  async function setSharing(setting: PodSharingSetting, enabled: boolean) {
    setBusyPod(setting.pod_id);
    setError(null);
    try {
      const { config, session } = await loadPodSharingSettings();
      await savePodDuplicatePreference(config, session, setting.pod_id, enabled);
      setSettings(current => current.map(item => item.pod_id === setting.pod_id ? { ...item, share_duplicate_counts: enabled } : item));
      const rows = await listPodDuplicateShares(config, session, setting.pod_id);
      setShares(current => ({ ...current, [setting.pod_id]: rows }));
    } catch {
      setError('That sharing setting could not be saved. No private inventory rows were shared.');
    } finally {
      setBusyPod(null);
    }
  }

  const unmatchedByName = unmatchedNameCounts(unmatchedCards);
  return <section id="friend-duplicates" className="rounded-lg border border-primary/40 bg-primary/5 p-5 space-y-3 scroll-mt-4" aria-labelledby="pod-sharing-heading">
    <div>
      <h2 id="pod-sharing-heading" className="text-base font-semibold">Friend duplicates &amp; pod settings</h2>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">Only duplicate card names and copy counts can be shared. Raw CSV scans, complete holdings, and decklists stay private. Default-on sharing is reserved for the verified initial three; other accounts default off. Change this per pod here.</p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">Names matching the two-deck plan are highlighted locally as conversation leads. A shared duplicate count is not a promise that copies are available; ask the owner. All trades require manual approvals.</p>
      <Link href="/trade-pod" className="mt-2 inline-flex min-h-10 items-center border border-border bg-background px-3 py-2 text-xs font-semibold hover:border-primary">Open private pod trade desk</Link>
    </div>
    {loading ? <p className="text-xs text-muted-foreground">Checking your private pod connection…</p>
      : error ? <p role="alert" className="text-xs text-amber-700 dark:text-amber-300">{error} Apply the reviewed privacy migration and connect this account to a pod before sharing.</p>
      : settings.length === 0 ? <p className="text-xs text-muted-foreground">No pod membership is connected to this private account yet. No data is being shared. The initial three default to sharing only after their Supabase Auth identities are verified and configured; other accounts must opt in.</p>
      : <div className="space-y-3">{settings.map(setting => {
        const rows = (shares[setting.pod_id] ?? []).filter(row => row.member_id !== setting.member_id);
        const groups = new Map<string, SharedDuplicate[]>();
        for (const row of rows) groups.set(row.member_id, [...(groups.get(row.member_id) ?? []), row]);
        return <div key={setting.pod_id} className="border border-border bg-background p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="text-sm font-semibold">{setting.pod_name}</h3><p className="text-xs text-muted-foreground">Signed in as {setting.display_name}</p></div>
            <label className="flex min-h-10 items-center gap-2 text-xs font-medium">
              <input type="checkbox" checked={setting.share_duplicate_counts} disabled={busyPod === setting.pod_id} onChange={event => void setSharing(setting, event.target.checked)} />
              Share duplicate names &amp; counts
            </label>
          </div>
          {!setting.share_duplicate_counts && <p className="mt-2 text-xs text-muted-foreground">Your duplicate summary is paused for this pod.</p>}
          {groups.size === 0 ? <p className="mt-2 text-xs text-muted-foreground">No duplicate summaries from other members are available yet.</p>
            : <div className="mt-3 space-y-3">{Array.from(groups.entries()).map(([memberId, memberRows]) => <div key={memberId}>
              <h4 className="text-xs font-semibold">{memberRows[0]?.member_name || 'Pod member'}</h4>
              <ul className="mt-1 grid gap-1 sm:grid-cols-2">{memberRows.map(row => {
                const unmatched = duplicateLeadCount(row.card_name, unmatchedByName);
                return <li key={`${memberId}:${row.card_name}`} className={`flex justify-between gap-2 border px-2 py-1 text-xs ${unmatched ? 'border-primary bg-primary/10' : 'border-border'}`}><span>{row.card_name}{unmatched ? <span className="block font-semibold text-primary">Plan: {unmatched} scan-unmatched</span> : null}</span><span className="shrink-0 font-mono">{row.copies} shared copies</span></li>;
              })}</ul>
            </div>)}</div>}
        </div>;
      })}</div>}
  </section>;
}
