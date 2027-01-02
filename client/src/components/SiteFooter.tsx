import { ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import { buildTcgplayerMassEntryUrl } from '@/lib/affiliateLinks';
import { DECKTUNE_THEMES, useDeckTuneTheme } from '@/contexts/DeckTuneThemeContext';
import { ShareSiteButton } from '@/components/ShareSiteButton';

export function SiteFooter() {
  const affiliateTracking = buildTcgplayerMassEntryUrl('footer').isTracked;
  const { theme } = useDeckTuneTheme();
  const brand = DECKTUNE_THEMES[theme];
  return (
    <footer className="border-t-2 border-border bg-muted/20 px-4 py-4 sm:px-8" aria-label="Site footer">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 text-xs text-muted-foreground">
        <p className="flex flex-wrap items-center gap-2">
          <img src={brand.emblem} alt="DeckTune emblem" width="28" height="28" className="h-7 w-7 rounded-sm border object-cover" style={{ borderColor: brand.accent }} />
          <strong className="font-serif text-sm text-foreground">DeckTune</strong> · created by DeckTune · collection data stays browser-local by default. {affiliateTracking ? 'We may earn a commission on qualifying TCGplayer purchases at no extra cost to you.' : 'Our TCGplayer retailer-link tool currently uses direct, untracked links.'}
        </p>
        <p>Unofficial Fan Content permitted under the Fan Content Policy. Not approved or endorsed by Wizards of the Coast.</p>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold" aria-label="Footer links">
          <Link href="/battle-box" className="inline-flex min-h-11 items-center hover:text-primary hover:underline">Battle Box</Link>
          <Link href="/deck-brewery/reviews" className="inline-flex min-h-11 items-center hover:text-primary hover:underline">Deck Brewery</Link>
          <Link href="/deck-brewery/matchups" className="inline-flex min-h-11 items-center hover:text-primary hover:underline">Brewery Showdowns</Link>
          <Link href="/privacy" className="inline-flex min-h-11 items-center text-foreground hover:text-primary hover:underline">Privacy</Link>
          <Link href="/affiliate-disclosure" className="inline-flex min-h-11 items-center text-foreground hover:text-primary hover:underline">Affiliate disclosure</Link>
          <Link href="/brews" className="inline-flex min-h-11 items-center hover:text-primary hover:underline">Public Brews</Link>
          <Link href="/contribute" className="inline-flex min-h-11 items-center hover:text-primary hover:underline">Contribute</Link>
          <Link href="/roadmap" className="inline-flex min-h-11 items-center gap-1 text-primary hover:underline">Roadmap <ArrowRight className="h-3 w-3" /></Link>
          <ShareSiteButton />
        </nav>
      </div>
    </footer>
  );
}
