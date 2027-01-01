import { useCallback, useEffect, useState } from 'react';
import { Link } from 'wouter';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { PodTradeBalancePanel } from '@/components/PodTradeBalancePanel';
import {
  createPodTrade,
  listPodMembers,
  listPodTrades,
  loadPodSharingSettings,
  performPodTradeAction,
  type PodMemberOption,
  type PodSharingSetting,
  type PodTrade,
} from '@/lib/podPrivacy';

type PodView = { setting: PodSharingSetting; members: PodMemberOption[]; trades: PodTrade[] };

export default function PodTradingHub() {
  const [pods, setPods] = useState<PodView[]>([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accountId, setAccountId] = useState('');
  const [toMemberId, setToMemberId] = useState('');
  const [cardName, setCardName] = useState('');
  const [setCode, setSetCode] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [price, setPrice] = useState('0');
  const [note, setNote] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { config, session, settings } = await loadPodSharingSettings();
      setAccountId(session.user.id);
      const next: PodView[] = [];
      for (const setting of settings) {
        const [members, trades] = await Promise.all([
          listPodMembers(config, session, setting.pod_id),
          listPodTrades(config, session, setting.pod_id),
        ]);
        next.push({ setting, members, trades });
      }
      setPods(next);
      const recipients = next.flatMap(pod => pod.members.filter(member => member.id !== pod.setting.member_id));
      setToMemberId(current => recipients.some(member => member.id === current) ? current : recipients[0]?.id || '');
    } catch {
      setError('The private trade desk is not connected for this account. Sign in to its private inventory account and apply the reviewed privacy schema first.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  async function propose(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const pod = pods.find(item => item.members.some(member => member.id === toMemberId));
    const target = pod?.members.find(member => member.id === toMemberId);
    if (!pod || !target || !cardName.trim()) return;
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || !Number.isSafeInteger(quantity) || quantity < 1) {
      setError('Enter a positive whole-card quantity and a nonnegative value.');
      return;
    }
    setWorking(true);
    setError(null);
    try {
      const { config, session } = await loadPodSharingSettings();
      await createPodTrade(config, session, pod.setting, target.id, cardName, setCode, quantity, parsedPrice, note);
      setCardName('');
      setSetCode('');
      setQuantity(1);
      setPrice('0');
      setNote('');
      await reload();
    } catch {
      setError('The proposal could not be saved. It was not marked approved or completed.');
    } finally {
      setWorking(false);
    }
  }

  async function tradeAction(trade: PodTrade, action: 'approve' | 'decline' | 'complete') {
    setWorking(true);
    setError(null);
    try {
      const { config, session } = await loadPodSharingSettings();
      await performPodTradeAction(config, session, action, trade.id);
      await reload();
    } catch {
      setError(action === 'complete'
        ? 'Completion is available only after both people approve the proposal; both must then confirm the handoff.'
        : 'That trade action could not be completed for this account.');
    } finally {
      setWorking(false);
    }
  }

  const memberName = (pod: PodView, id: string) => pod.members.find(member => member.id === id)?.display_name || 'Pod member';
  const recipientOptions = pods.flatMap(pod => pod.members
    .filter(member => member.id !== pod.setting.member_id)
    .map(member => ({ ...member, podName: pod.setting.pod_name })));

  return <div className="min-h-screen bg-background text-foreground">
    <main id="main-content" className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
      <section aria-label="Trade pod heading" className="border-b border-border pb-4">
        <Breadcrumbs items={[{ label: 'My Shelf', href: '/shelf' }, { label: 'Trade Pod' }]} />
        <Link href="/shelf" className="text-xs font-semibold text-primary hover:underline">← Back to My Shelf</Link>
        <p className="mt-3 font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">PRIVATE POD TRADE DESK</p>
        <h1 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">Trade proposals &amp; approvals</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">This desk does not load or show full collection rows. Every trade starts as a proposal; both parties approve it, and each separately confirms completion.</p>
      </section>

      {loading ? <p role="status" className="text-sm text-muted-foreground">Checking private pod access…</p>
        : pods.length === 0 && !error ? <section className="border border-border bg-card p-5 text-sm text-muted-foreground">No verified pod membership is connected to this signed-in account yet. No collection data is shared here.</section>
        : <>
          <section className="border border-border bg-card p-5">
            <h2 className="text-base font-semibold">Propose a trade</h2>
            <p className="mt-1 text-xs text-muted-foreground">A proposal reveals only the card, quantity, set code, optional value, and note needed to discuss that trade. The recipient still has to approve it.</p>
            <form onSubmit={event => void propose(event)} className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-medium">Recipient
                <select value={toMemberId} onChange={event => setToMemberId(event.target.value)} required className="min-h-10 border border-border bg-background px-3 text-sm">
                  <option value="">Choose a pod member</option>
                  {recipientOptions.map(member => <option key={`${member.pod_id}:${member.id}`} value={member.id}>{member.display_name} · {member.podName}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-xs font-medium">Card name
                <input value={cardName} onChange={event => setCardName(event.target.value)} required maxLength={120} className="min-h-10 border border-border bg-background px-3 text-sm" />
              </label>
              <label className="grid gap-1 text-xs font-medium">Set code (optional)
                <input value={setCode} onChange={event => setSetCode(event.target.value)} maxLength={12} className="min-h-10 border border-border bg-background px-3 text-sm" />
              </label>
              <label className="grid gap-1 text-xs font-medium">Quantity
                <input type="number" min={1} max={100} step={1} value={quantity} onChange={event => setQuantity(Number(event.target.value))} required className="min-h-10 border border-border bg-background px-3 text-sm" />
              </label>
              <label className="grid gap-1 text-xs font-medium">Optional estimated value per card (USD)
                <input type="number" min={0} step="0.01" value={price} onChange={event => setPrice(event.target.value)} className="min-h-10 border border-border bg-background px-3 text-sm" />
              </label>
              <label className="grid gap-1 text-xs font-medium">Note (optional)
                <input value={note} onChange={event => setNote(event.target.value)} maxLength={500} className="min-h-10 border border-border bg-background px-3 text-sm" />
              </label>
              <button type="submit" disabled={working || !recipientOptions.length} className="min-h-10 justify-self-start border border-primary bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">Send proposal</button>
            </form>
          </section>

          {pods.map(pod => <section key={pod.setting.pod_id} className="border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="text-base font-semibold">{pod.setting.pod_name}</h2><p className="text-xs text-muted-foreground">Signed in as {pod.setting.display_name}</p></div>
              <button type="button" onClick={() => void reload()} disabled={working} className="min-h-9 border border-border px-3 text-xs font-medium hover:border-primary">Refresh proposals</button>
            </div>
            <div className="mt-4">
              <PodTradeBalancePanel
                podName={pod.setting.pod_name}
                accountId={accountId}
                myMemberId={pod.setting.member_id}
                members={pod.members}
                trades={pod.trades}
              />
            </div>
            {pod.trades.length === 0 ? <p className="mt-4 text-xs text-muted-foreground">No trade proposals yet.</p>
              : <ul className="mt-4 divide-y divide-border border border-border">{pod.trades.map(trade => {
                const isFrom = trade.from_member_id === pod.setting.member_id;
                const myApproval = isFrom ? trade.from_approved_at : trade.to_approved_at;
                const myCompletion = isFrom ? trade.from_completed_at : trade.to_completed_at;
                const bothApproved = Boolean(trade.from_approved_at && trade.to_approved_at);
                return <li key={trade.id} className="p-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><p className="text-sm font-semibold">{trade.quantity}× {trade.card_name}{trade.set_code ? ` · ${trade.set_code}` : ''}</p><p className="mt-1 text-xs text-muted-foreground">{memberName(pod, trade.from_member_id)} → {memberName(pod, trade.to_member_id)}{trade.price_usd > 0 ? ` · about $${Number(trade.price_usd).toFixed(2)} each / $${(Number(trade.price_usd) * trade.quantity).toFixed(2)} total` : ''}</p>{trade.note && <p className="mt-1 text-xs">{trade.note}</p>}</div>
                    <span className="border border-border px-2 py-1 font-mono text-[10px] font-bold">{trade.status}</span>
                  </div>
                  {trade.status === 'PROPOSED' && <>
                    <p className="mt-2 text-[11px] text-muted-foreground">Approvals: {trade.from_approved_at ? 'sender approved' : 'sender pending'} · {trade.to_approved_at ? 'recipient approved' : 'recipient pending'}{bothApproved ? ` · handoff confirmations: ${trade.from_completed_at ? 'sender confirmed' : 'sender pending'} / ${trade.to_completed_at ? 'recipient confirmed' : 'recipient pending'}` : ''}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" disabled={working || Boolean(myApproval)} onClick={() => void tradeAction(trade, 'approve')} className="min-h-9 border border-emerald-600/50 px-3 text-xs font-semibold text-emerald-700 disabled:opacity-50 dark:text-emerald-300">{myApproval ? 'You approved' : 'Approve proposal'}</button>
                      <button type="button" disabled={working} onClick={() => void tradeAction(trade, 'decline')} className="min-h-9 border border-red-600/50 px-3 text-xs font-semibold text-red-700 disabled:opacity-50 dark:text-red-300">Decline</button>
                      {bothApproved && <button type="button" disabled={working || Boolean(myCompletion)} onClick={() => void tradeAction(trade, 'complete')} className="min-h-9 border border-primary px-3 text-xs font-semibold disabled:opacity-50">{myCompletion ? 'You confirmed handoff' : 'Confirm handoff'}</button>}
                    </div>
                  </>}
                </li>;
              })}</ul>}
          </section>)}
        </>}
      {error && <p role="alert" className="border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">{error}</p>}
    </main>
  </div>;
}
