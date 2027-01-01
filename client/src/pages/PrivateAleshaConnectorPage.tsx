import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, LockKeyhole, ShieldCheck } from 'lucide-react';
import { Link, useParams } from 'wouter';
import { AccessGate, type PagePhase } from '@/pages/PrivateDeckBrewery';
import {
  consumePrivateBreweryAuthRedirect,
  PRIVATE_BREWERY_EMAIL,
  requestPrivateBreweryEmailLink,
  type DeckboxSourceCard,
  type DeckboxSourceRecord,
} from '@/lib/privateDeckBrewery';
import {
  loadPrivateAleshaConnector,
  PRIVATE_ALESHA_SOURCE_ID,
  PRIVATE_ALESHA_VARIANT_DEFINITIONS,
  type PrivateAleshaConnectorSnapshot,
  type PrivateAleshaVariant,
} from '@/lib/privateAlesha';
import { getSupabasePublicConfig } from '@/lib/supabaseWorkspaceSync';

const config = getSupabasePublicConfig();
const sourceUrl = 'https://deckbox.org/sets/1566332';

const nearbyCommanders = [
  {
    name: 'Isshin, Two Heavens as One',
    colors: 'Mardu · BRW',
    engine: 'Attack-trigger abilities get an extra trigger. Keep the colors, trade graveyard setup for declared-attacker payoffs.',
    check: 'Same identity as Alesha, but this needs its own plan.',
    url: 'https://scryfall.com/card/neo/224/isshin-two-heavens-as-one',
  },
  {
    name: 'Queen Marchesa',
    colors: 'Mardu · BRW',
    engine: 'Move toward monarch, table politics, and Assassin tokens.',
    check: 'Same identity; Alesha’s list is not automatically a tuned Marchesa list.',
    url: 'https://scryfall.com/card/otc/239/queen-marchesa',
  },
  {
    name: 'Teysa Karlov',
    colors: 'Orzhov · WB',
    engine: 'Double creature-death triggers and turn tokens into sturdier lifelink pieces.',
    check: 'Red is outside Teysa’s identity; rebuild and recheck every card.',
    url: 'https://scryfall.com/card/rna/212/teysa-karlov',
  },
  {
    name: 'Judith, the Scourge Diva',
    colors: 'Rakdos · BR',
    engine: 'Make nontoken deaths ping while your other creatures hit harder.',
    check: 'White is outside Judith’s identity; this needs its own legal list.',
    url: 'https://scryfall.com/card/rna/185/judith-the-scourge-diva',
  },
] as const;

function totalCopies(cards: DeckboxSourceCard[]): number {
  return cards.reduce((sum, card) => sum + card.quantity, 0);
}

function SourceRows({ cards, title }: { cards: DeckboxSourceCard[]; title: string }) {
  return (
    <details className="rounded-xl border border-border bg-background">
      <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">{title} · {totalCopies(cards).toLocaleString()} copies · {cards.length.toLocaleString()} source rows</summary>
      {cards.length ? <ol className="divide-y divide-border/70 border-t border-border">
        {cards.map((card, index) => <li key={`${index}-${card.name}`} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-3 px-4 py-2.5 text-sm sm:grid-cols-[4.5rem_minmax(0,1fr)]">
          <span className="font-mono text-xs tabular-nums text-muted-foreground">{card.quantity}×</span><span>{card.name}</span>
        </li>)}
      </ol> : <p className="border-t border-border px-4 py-4 text-sm text-muted-foreground">No rows were exported for this source section.</p>}
    </details>
  );
}

function OriginalSource({ sourceRecord }: { sourceRecord: DeckboxSourceRecord | null }) {
  return <section className="mt-8 rounded-2xl border border-border bg-card p-5 sm:p-7" aria-labelledby="alesha-source-heading">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Read-only source</p>
        <h2 id="alesha-source-heading" className="mt-2 text-xl font-bold">{sourceRecord?.name ?? 'Alesha Millyself - Robogles Build'}</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Deckbox ID {PRIVATE_ALESHA_SOURCE_ID} · original brew by a Pod Member (Deckbox handle withheld). This connector keeps the source record unchanged.</p>
      </div>
      <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 border border-primary/40 px-3 py-2 text-sm font-semibold text-primary hover:bg-primary/5">Original Deckbox entry <ArrowRight size={15} /></a>
    </div>
    {sourceRecord ? <div className="mt-5 grid gap-3 md:grid-cols-2">
      <SourceRows cards={sourceRecord.main} title="Original main list · source order preserved" />
      <SourceRows cards={sourceRecord.sideboard} title="Original sideboard · kept separate" />
    </div> : <p className="mt-5 rounded-xl border border-dashed border-border p-4 text-sm leading-6 text-muted-foreground">No matching source row is present in the private Deck Brewery table for this account. The connector reads that row when available and never creates or edits it.</p>}
  </section>;
}

function ConnectorMatrix({ snapshot }: { snapshot: PrivateAleshaConnectorSnapshot }) {
  const variantsBySlug = useMemo(() => new Map(snapshot.variants.map((variant) => [variant.slug, variant])), [snapshot.variants]);
  return <>
    <section className="mt-7" aria-labelledby="alesha-variants-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">One source · five separate experiments</p><h2 id="alesha-variants-heading" className="mt-2 text-2xl font-bold">Choose a style lane</h2></div>
        <span className="rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground">AI-assisted proposals · not playtested</span>
      </div>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">Each lane changes five nonland cards, five out and five in. Keep the experiments separate rather than combining all 25 additions. The carried-forward land base is a proposal.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {PRIVATE_ALESHA_VARIANT_DEFINITIONS.map((definition) => {
          const variant = variantsBySlug.get(definition.slug);
          const href = `/private-deck-brewery/${PRIVATE_ALESHA_SOURCE_ID}/variant/${definition.slug}`;
          return <article key={definition.slug} className="flex flex-col rounded-2xl border border-border bg-card p-5 transition hover:border-primary/50">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">{variant?.style ?? 'Alesha variant'}</p>
            <h3 className="mt-2 text-lg font-bold"><Link href={href} className="hover:text-primary">{definition.title}</Link></h3>
            <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">{variant?.thesis ?? definition.prompt}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-muted px-3 py-1.5">5 proposed swaps</span><span className="rounded-full bg-muted px-3 py-1.5">100-card list</span><span className="rounded-full bg-muted px-3 py-1.5">Mardu · BRW</span></div>
            <Link href={href} className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline">Open private variant <ArrowRight size={16} /></Link>
          </article>;
        })}
      </div>
      {snapshot.variants.length !== PRIVATE_ALESHA_VARIANT_DEFINITIONS.length && <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100">{snapshot.variants.length} of {PRIVATE_ALESHA_VARIANT_DEFINITIONS.length} reviewed variants are currently stored in this private account.</p>}
    </section>
    <OriginalSource sourceRecord={snapshot.sourceRecord} />
    <section className="mt-8" aria-labelledby="alesha-nearby-heading">
      <div className="border-b border-border pb-3"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Related-commander constellation</p><h2 id="alesha-nearby-heading" className="mt-2 text-2xl font-bold">Same colors, different engines</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">These are separate commander experiments, not extra cards for the Alesha lists. Color identity is a deck-building rule; a commander with fewer colors needs its own rebuilt and rechecked list.</p></div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {nearbyCommanders.map((commander) => <article key={commander.name} className="rounded-2xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="text-lg font-bold"><a href={commander.url} target="_blank" rel="noopener noreferrer" className="text-primary underline">{commander.name}</a></h3><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{commander.colors}</span></div>
          <p className="mt-3 text-sm leading-6">{commander.engine}</p><p className="mt-2 border-l-2 border-primary/50 pl-3 text-xs leading-5 text-muted-foreground">{commander.check}</p>
        </article>)}
      </div>
    </section>
  </>;
}

function VariantDetail({ variant }: { variant: PrivateAleshaVariant }) {
  return <>
    <Link href={`/private-deck-brewery/${PRIVATE_ALESHA_SOURCE_ID}`} className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-primary hover:underline"><ArrowLeft size={16} />Back to the Alesha style matrix</Link>
    <header className="mt-5 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Private AI-assisted proposal · {variant.style}</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{variant.title}</h1>
      <p className="mt-4 max-w-3xl text-sm leading-7">{variant.thesis}</p>
      <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100"><strong>Watch-out:</strong> {variant.caution}</p>
      <div className="mt-5 flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-muted px-3 py-1.5">Commander: Alesha, Who Smiles at Death</span><span className="rounded-full bg-muted px-3 py-1.5">Mardu · BRW</span><span className="rounded-full bg-muted px-3 py-1.5">100 cards · 5-for-5 swaps</span></div>
      <p className="mt-4 text-xs leading-5 text-muted-foreground">A Pod Member is credited for the original Deckbox brew only. This branch and its analysis are AI-assisted suggestions, not that member's authoring, endorsement, or playtesting. Recheck current Commander legality and the <a href="https://magic.wizards.com/en/banned-restricted-list" target="_blank" rel="noopener noreferrer" className="text-primary underline">official banned list</a> before an event.</p>
    </header>
    <section className="mt-7 rounded-2xl border border-border bg-card p-5 sm:p-7" aria-labelledby="alesha-swaps-heading">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Five cards out · five cards in</p><h2 id="alesha-swaps-heading" className="mt-2 text-2xl font-bold">Exact swap list</h2></div><span className="text-xs text-muted-foreground">Separate proposal · do not combine lanes</span></div>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[42rem] border-collapse text-left text-sm"><thead><tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground"><th className="px-3 py-3">Cut</th><th className="px-3 py-3">Add</th><th className="px-3 py-3">Why this swap</th></tr></thead><tbody>
        {variant.swaps.map((swap, index) => <tr key={`${swap.cut}-${swap.add}-${index}`} className="border-b border-border/70 align-top"><td className="px-3 py-3 font-semibold">{swap.cut}</td><td className="px-3 py-3"><a href={swap.cardUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">{swap.add}</a></td><td className="px-3 py-3 leading-6 text-muted-foreground">{swap.reason}</td></tr>)}
      </tbody></table></div>
    </section>
    <section className="mt-7 rounded-2xl border border-border bg-card p-5 sm:p-7" aria-labelledby="alesha-list-heading">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Private list · visible only after owner verification</p><h2 id="alesha-list-heading" className="mt-2 text-2xl font-bold">Full 100-card proposal</h2></div><span className="text-xs text-muted-foreground">Validation snapshot: {variant.legality.checkedAt}</span></div>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">The review snapshot records a 100-card list, singleton nonbasics, Mardu color identity, and the Alesha power-limit check. This is a historical validation snapshot, not a current legality guarantee; the list is not playtested.</p>
      <ol className="mt-5 grid gap-x-6 divide-y divide-border/70 border-y border-border sm:grid-cols-2 sm:divide-y-0">
        <li className="flex min-h-10 items-center gap-3 border-b border-border/70 px-2 py-2 text-sm sm:col-span-2"><span className="w-10 font-mono text-xs text-muted-foreground">1×</span><Link href={`/card/${encodeURIComponent(variant.decklist.commander.name)}`} className="font-semibold text-primary underline">{variant.decklist.commander.name}</Link><span className="ml-auto rounded-full bg-muted px-2 py-1 text-[10px] font-semibold uppercase tracking-wider">Commander</span></li>
        {variant.decklist.main.map((card, index) => <li key={`${card.name}-${index}`} className="flex min-h-10 items-center gap-3 border-b border-border/70 px-2 py-2 text-sm"><span className="w-10 shrink-0 font-mono text-xs tabular-nums text-muted-foreground">{card.quantity}×</span><Link href={`/card/${encodeURIComponent(card.name)}`} className="text-primary underline">{card.name}</Link></li>)}
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">The source Deckbox record stays read-only. No ownership check was performed.</p>
    </section>
    <nav className="mt-8 border-t border-border pt-5" aria-label="Other private Alesha variants"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Try another lane</p><div className="mt-3 flex flex-wrap gap-2">{PRIVATE_ALESHA_VARIANT_DEFINITIONS.filter((definition) => definition.slug !== variant.slug).map((definition) => <Link key={definition.slug} href={`/private-deck-brewery/${PRIVATE_ALESHA_SOURCE_ID}/variant/${definition.slug}`} className="rounded-full border border-border px-3 py-2 text-xs font-medium text-primary hover:border-primary">{definition.title}</Link>)}</div></nav>
  </>;
}

export default function PrivateAleshaConnectorPage() {
  const { variantSlug } = useParams<{ variantSlug?: string }>();
  const knownVariant = !variantSlug || PRIVATE_ALESHA_VARIANT_DEFINITIONS.some((definition) => definition.slug === variantSlug);
  const [phase, setPhase] = useState<PagePhase>('loading');
  const [snapshot, setSnapshot] = useState<PrivateAleshaConnectorSnapshot | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    async function start() {
      if (!knownVariant) { setPhase('ready'); return; }
      if (!config) { setPhase('unconfigured'); return; }
      try {
        await consumePrivateBreweryAuthRedirect(config);
        const loaded = await loadPrivateAleshaConnector(config);
        if (alive) { setSnapshot(loaded); setPhase('ready'); }
      } catch (error) {
        if (!alive) return;
        const message = error instanceof Error ? error.message : 'The private Alesha connector could not be opened.';
        setStatus(message);
        if (message.startsWith('Sign in to the') || /session (?:expired|could not be verified)|Sign in again to continue/.test(message)) setPhase('signed-out');
        else if (message.includes(PRIVATE_BREWERY_EMAIL)) setPhase('wrong-account');
        else setPhase('error');
      }
    }
    void start();
    return () => { alive = false; };
  }, [knownVariant]);

  useEffect(() => {
    const old = document.title;
    const variant = snapshot?.variants.find((item) => item.slug === variantSlug);
    document.title = variantSlug ? `${variant?.title ?? 'Private Alesha Variant'} · Deck Brewery` : 'Alesha Connector · Private Deck Brewery';
    return () => { document.title = old; };
  }, [snapshot, variantSlug]);

  async function requestLink() {
    if (!config) return;
    setBusy(true); setStatus(null);
    try {
      const path = window.location.pathname.startsWith('/private-deck-brewery') ? window.location.pathname : `/private-deck-brewery/${PRIVATE_ALESHA_SOURCE_ID}`;
      await requestPrivateBreweryEmailLink(config, `${window.location.origin}${path}`);
      setSent(true); setStatus(`Check the ${PRIVATE_BREWERY_EMAIL} inbox for the one-time link. No private deck data was changed.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The sign-in link could not be sent.');
    } finally { setBusy(false); }
  }

  if (!knownVariant) return <main className="mx-auto min-h-[65vh] max-w-4xl px-4 py-12"><Link href={`/private-deck-brewery/${PRIVATE_ALESHA_SOURCE_ID}`} className="text-primary underline">← Alesha connector</Link><h1 className="mt-6 text-3xl font-bold">Private variant not found</h1><p className="mt-3 text-sm text-muted-foreground">That variant path is not part of the reviewed Alesha connector.</p></main>;
  if (phase === 'loading') return <main className="mx-auto flex min-h-[70vh] max-w-4xl items-center justify-center px-4 py-14"><p role="status" className="rounded-xl border border-border bg-card px-5 py-4 text-sm text-muted-foreground">Verifying the private account before requesting any source or variant rows…</p></main>;
  if (phase === 'error') return <main className="mx-auto min-h-[65vh] max-w-4xl px-4 py-12"><h1 className="text-3xl font-bold">Private connector unavailable</h1><p role="alert" className="mt-4 rounded-xl border border-amber-500/30 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100">{status ?? 'The private Alesha data could not be validated, so no rows were displayed.'}</p><button type="button" onClick={() => window.location.reload()} className="mt-5 min-h-11 rounded-lg border border-border px-4 font-semibold">Try again</button></main>;
  if (phase !== 'ready' || !snapshot) {
    return <AccessGate phase={phase} configValue={config} status={status} sent={sent} busy={busy} onRequestLink={() => void requestLink()} />;
  }

  const variant = variantSlug ? snapshot.variants.find((item) => item.slug === variantSlug) : null;
  if (variantSlug && !variant) return <main className="mx-auto min-h-[65vh] max-w-4xl px-4 py-12"><Link href={`/private-deck-brewery/${PRIVATE_ALESHA_SOURCE_ID}`} className="text-primary underline">← Alesha connector</Link><h1 className="mt-6 text-3xl font-bold">Private variant not found</h1><p className="mt-3 text-sm text-muted-foreground">No saved variant matches this private path.</p></main>;

  return <main className="mx-auto min-h-[75vh] max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
    <header className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"><LockKeyhole size={21} /></div><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">Private · owner-locked</p><p className="mt-1 text-xs text-muted-foreground">Verified account: {PRIVATE_BREWERY_EMAIL}</p></div></div><span className="rounded-full border border-border px-3 py-1.5 text-[11px] text-muted-foreground">Approved Supabase project · {new URL(config!.url).host}</span></div>
      <p className="mt-7 text-xs font-semibold uppercase tracking-[0.18em] text-primary">Deck Brewery · Alesha connector</p>
      {!variant && <><h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Alesha as a Switchboard</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-muted-foreground">One read-only original brew, five AI-assisted private branches, and a related-commander map for the next experiment. A Pod Member built the original; the variants and analysis are not that member's authoring, endorsement, or playtesting.</p></>}
      {variant && <p className="mt-2 text-sm text-muted-foreground">Private child page · source Deckbox ID {PRIVATE_ALESHA_SOURCE_ID}</p>}
    </header>
    <div className="mt-6 flex items-start gap-2 rounded-xl border border-emerald-600/25 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-950 dark:bg-emerald-950/20 dark:text-emerald-100"><ShieldCheck size={17} className="mt-0.5 shrink-0" />The browser verifies the approved account before loading these rows. The database independently enforces owner-scoped row-level security.</div>
    <div className="mt-7">{variant ? <VariantDetail variant={variant} /> : <ConnectorMatrix snapshot={snapshot} />}</div>
    <footer className="mt-10 border-t border-border pt-5 text-xs leading-5 text-muted-foreground">Private variant rows are stored separately from the imported source record. No collection-ownership matching was performed; lists are proposals, not playtested decks.</footer>
  </main>;
}
