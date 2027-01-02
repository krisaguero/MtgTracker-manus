import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { awardAchievement, appendRefParam } from '@/lib/achievementEngine';

export function ShareSiteButton() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const url = appendRefParam('https://mtg-tracker-manus-current.vercel.app/');
    try {
      await navigator.clipboard.writeText(url);
      awardAchievement('friend-share-link');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };
  return (
    <button type="button" onClick={() => void copy()} className="inline-flex min-h-11 items-center gap-1 text-primary hover:underline">
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {copied ? 'Site link copied' : 'Share site'}
    </button>
  );
}
