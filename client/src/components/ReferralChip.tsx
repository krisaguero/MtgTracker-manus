import React, { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import referrals from '@/data/referrals.json';

export type ReferralId = keyof typeof referrals;

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }
}

export function ReferralChip({ id, className = '' }: { id: ReferralId; className?: string }) {
  const referral = referrals[id];
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!referral.code) return;
    const ok = await copyText(referral.code);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <aside
      aria-label={`${referral.name} referral`}
      className={`my-5 border-2 border-primary bg-card p-4 text-foreground ${className}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex -rotate-1 items-center border-2 border-primary bg-primary px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-widest text-primary-foreground">
          Referral
        </span>
        <div className="min-w-0">
          <p className="text-base font-black">{referral.name}</p>
          <p className="text-xs text-muted-foreground">{referral.perk}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <a
          href={referral.url}
          target="_blank"
          rel="sponsored noopener"
          className="inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-background px-3 py-2 font-mono text-xs font-black uppercase tracking-wider hover:bg-primary hover:text-primary-foreground"
        >
          Visit {referral.name}
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
        {referral.code ? (
          <>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex min-h-11 items-center gap-2 border-2 border-border bg-background px-3 py-2 font-mono text-xs font-black uppercase tracking-wider hover:border-primary"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              {copied ? 'Code copied' : `Copy Code ${referral.code}`}
            </button>
            <span className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Referral link</span>
          </>
        ) : null}
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">{referral.disclosure}</p>
      <p className="mt-1 text-[11px] leading-5 text-muted-foreground">DeckTune is an unofficial fan project. It is not affiliated with or endorsed by Wizards of the Coast.</p>
    </aside>
  );
}
