import { Link } from 'wouter';
import { CheckCircle2, ChevronRight, Lock, Sparkles } from 'lucide-react';
import { Breadcrumbs } from '@/components/Breadcrumbs';

const liveNow = [
  'My Shelf private inventory snapshots, CSV imports, set coverage, and safe pod trades with two-party approval.',
  'ManaBox collection import and matching across set and Commander views.',
  'Deck Gallery, Commander archive, Deck Matrix, and Retro Battle Box with local exports.',
  'Source-dated market research, Daily Movers, Market Desk, and the precon radar ledger.',
  'Journal articles, release radar, and the date-stamped changelog.',
];

const upNext = [
  'Connect retailer observation adapters for product-level prices.',
  'Persist alert lifecycles and prediction outcomes in the research ledger.',
  'Move Supabase auth email off the personal Gmail sender.',
  'Add more collection import formats (Moxfield, Archidekt, Deckbox).',
  'Expand Brawlternatives with reviewed, user-supplied concepts.',
];

const ecosystemQueue = [
  'Sealed precon ownership graph',
  'Exact-printing confidence queue',
  'Owned-aware upgrade planner',
  'Physical transfer optimizer',
  'Market and decision audit trail',
  'Progressive inventory workspace',
  'Scanner-agnostic intake hub',
  'Precon upgrade and substitution ledger',
  'Transfer-first procurement planner',
  'Privacy-aware sharing and export',
  'Three-ledger portfolio views',
  'Import interoperability test harness',
];

export default function Roadmap() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-8">
        <header className="border-b border-border pb-5">
          <Breadcrumbs items={[{ label: 'Site', href: '/sitemap' }, { label: 'Roadmap' }]} />
          <p className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">Product roadmap</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-5xl">Your collection, your choice to sync.</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base">
            What is live, what comes next, and what is still queued. Private data stays private; see the <Link href="/privacy" className="font-bold text-primary underline">Privacy page</Link> for how data is handled.
          </p>
        </header>

        <section aria-label="Progress counters" className="grid gap-px border border-border bg-border sm:grid-cols-3">
          <div className="bg-background p-4">
            <p className="font-mono text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400">Live now</p>
            <p className="mt-1 text-3xl font-black">{liveNow.length}</p>
          </div>
          <div className="bg-background p-4">
            <p className="font-mono text-[10px] font-black uppercase tracking-widest text-amber-700 dark:text-amber-400">Up next</p>
            <p className="mt-1 text-3xl font-black">{upNext.length}</p>
          </div>
          <div className="bg-background p-4">
            <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Ecosystem queue</p>
            <p className="mt-1 text-3xl font-black">{ecosystemQueue.length}</p>
          </div>
        </section>

        <section aria-labelledby="live-heading" className="border-2 border-emerald-600/40 bg-card p-5 sm:p-6">
          <h2 id="live-heading" className="flex items-center gap-2 text-2xl font-black">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" /> Live Now
          </h2>
          <ul className="mt-3 space-y-2 text-sm leading-6">
            {liveNow.map((item) => (
              <li key={item} className="flex gap-2">
                <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">
            Build history, commit notes, and developer logs are in the <Link href="/changelog" className="font-bold text-primary underline">Changelog</Link>.
          </p>
        </section>

        <section aria-labelledby="next-heading" className="border-2 border-amber-600/40 bg-card p-5 sm:p-6">
          <h2 id="next-heading" className="flex items-center gap-2 text-2xl font-black">
            <Lock className="h-5 w-5 text-amber-600" /> Up Next
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">Proposals, not promises.</p>
          <ul className="mt-3 space-y-2 text-sm leading-6">
            {upNext.map((item) => (
              <li key={item} className="flex gap-2">
                <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="queue-heading" className="border-2 border-border bg-card p-5 sm:p-6">
          <h2 id="queue-heading" className="flex items-center gap-2 text-2xl font-black">
            <Sparkles className="h-5 w-5 text-primary" /> Ecosystem Queue
          </h2>
          <ul className="mt-3 grid gap-1.5 text-sm leading-6 sm:grid-cols-2">
            {ecosystemQueue.map((item) => (
              <li key={item} className="border border-border bg-background px-3 py-2">{item}</li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">
            My Shelf is the current home for local backups, the Skip-the-Box tracker, and shelf achievements.
          </p>
        </section>

        <footer className="border-t border-border pt-5 text-xs text-muted-foreground">
          Roadmap status is a snapshot, not a delivery promise. <Link href="/changelog" className="font-bold text-primary hover:underline">Read the changelog</Link> for history.
        </footer>
      </main>
    </div>
  );
}
