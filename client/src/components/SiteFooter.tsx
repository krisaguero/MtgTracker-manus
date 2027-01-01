import { ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import { buildTcgplayerMassEntryUrl } from '@/lib/affiliateLinks';

export function SiteFooter() {
  const affiliateTracking = buildTcgplayerMassEntryUrl('footer').isTracked;
  return (
    <footer className="border-t-2 border-border bg-muted/20 px-4 py-4 pb-20 sm:px-8 md:pb-4" aria-label="Site footer">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 text-xs text-muted-foreground">
        <p>
          <strong className="text-foreground">MTG Tracker</strong> · created by Kris Aguero · collection data stays browser-local by default. {affiliateTracking ? 'We may earn a commission on qualifying TCGplayer purchases at no extra cost to you.' : 'Our TCGplayer retailer-link tool currently uses direct, untracked links.'}
        </p>
        <p>Unofficial Fan Content permitted under the Fan Content Policy. Not approved or endorsed by Wizards of the Coast.</p>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold" aria-label="Footer links">
          <Link href="/battle-box" className="inline-flex min-h-11 items-center hover:text-primary hover:underline">Battle Box</Link>
          <Link href="/deck-brewery/reviews" className="inline-flex min-h-11 items-center hover:text-primary hover:underline">Deck Brewery</Link>
          <Link href="/deck-brewery/matchups" className="inline-flex min-h-11 items-center hover:text-primary hover:underline">Brewery Showdowns</Link>
          <Link href="/privacy" className="inline-flex min-h-11 items-center text-foreground hover:text-primary hover:underline">Privacy</Link>
          <Link href="/affiliate-disclosure" className="inline-flex min-h-11 items-center text-foreground hover:text-primary hover:underline">Affiliate disclosure</Link>
          <Link href="/sitemap" className="inline-flex min-h-11 items-center hover:text-primary hover:underline">Sitemap</Link>
          <Link href="/roadmap" className="inline-flex min-h-11 items-center gap-1 text-primary hover:underline">Roadmap <ArrowRight className="h-3 w-3" /></Link>
          <Link href="/changelog" className="inline-flex min-h-11 items-center text-muted-foreground hover:text-primary hover:underline">Changelog</Link>
        </nav>
      </div>
    </footer>
  );
}
