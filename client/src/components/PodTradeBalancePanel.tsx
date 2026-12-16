import { useState } from 'react';
import { buildTcgplayerMassEntryUrl } from '@/lib/affiliateLinks';
import {
  computePodPeerTabs,
  readFairnessMode,
  saveFairnessMode,
  type FairnessMode,
} from '@/lib/podTradeBalance';
import type { PodMemberOption, PodTrade } from '@/lib/podPrivacy';

interface PodTradeBalancePanelProps {
  podName: string;
  accountId: string;
  myMemberId: string;
  members: PodMemberOption[];
  trades: PodTrade[];
}

export function PodTradeBalancePanel({ podName, accountId, myMemberId, members, trades }: PodTradeBalancePanelProps) {
  const [mode, setMode] = useState<FairnessMode>(() => readFairnessMode(accountId));
  const tabs = computePodPeerTabs(trades, myMemberId, { toleranceUsd: 5, tolerancePct: 0.1, includeProposed: true });
  const massEntry = buildTcgplayerMassEntryUrl('pod-trade-hub');

  function updateMode(next: FairnessMode) {
    setMode(next);
    saveFairnessMode(accountId, next);
  }

  const nameOf = (memberId: string) => members.find(member => member.id === memberId)?.display_name || 'Pod member';

  return (
    <section className="border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Trade balance &amp; pod tab · {podName}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Per-account setting stored privately on this device. No purchase prices or private shelf rows are shared.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Trade fairness mode" className="inline-flex border border-border">
            {(['on', 'soft', 'off'] as FairnessMode[]).map(option => (
              <button
                key={option}
                type="button"
                onClick={() => updateMode(option)}
                aria-pressed={mode === option}
                className={`min-h-8 px-2.5 text-xs font-medium capitalize ${
                  mode === option
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                {option === 'on' ? 'Strict' : option === 'soft' ? 'Soft' : 'Off'}
              </button>
            ))}
          </div>
          <a
            href={massEntry.href}
            target="_blank"
            rel={massEntry.isTracked ? 'sponsored noopener noreferrer' : 'noopener noreferrer'}
            className="min-h-8 inline-flex items-center border border-primary/50 px-3 text-xs font-semibold text-primary hover:bg-primary/10"
          >
            Buy remainder on TCGplayer
          </a>
        </div>
      </div>

      {mode === 'off' ? (
        <p className="mt-3 text-xs text-muted-foreground">
          Fairness totals are hidden for your account. Switch to Soft or Strict anytime to compare trade values.
        </p>
      ) : tabs.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">
          No priced trades recorded with pod members yet. Add estimated values on proposals to track your running tab.
        </p>
      ) : (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {tabs.map(tab => (
            <li key={tab.peerMemberId} className="border border-border bg-background/60 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{nameOf(tab.peerMemberId)}</span>
                <span
                  className={`font-mono text-[10px] font-bold px-2 py-0.5 border ${
                    tab.isBalanced
                      ? 'border-emerald-600/40 text-emerald-700 dark:text-emerald-300'
                      : mode === 'on'
                        ? 'border-amber-600/50 text-amber-800 dark:text-amber-300'
                        : 'border-border text-muted-foreground'
                  }`}
                >
                  {tab.statusLabel}
                </span>
              </div>
              <p className="mt-1.5 text-muted-foreground">
                You: <span className="font-medium text-foreground">${tab.myGivenUsd.toFixed(2)}</span>
                {' · '}
                {nameOf(tab.peerMemberId)}: <span className="font-medium text-foreground">${tab.theirGivenUsd.toFixed(2)}</span>
                {' · '}
                {tab.tradeCount} {tab.tradeCount === 1 ? 'entry' : 'entries'}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
