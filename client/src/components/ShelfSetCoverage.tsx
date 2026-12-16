import { useEffect, useMemo, useState } from 'react';
import { Link } from 'wouter';
import type { PrivateInventorySnapshot } from '@/lib/privateInventory';
import { fetchSetCatalog, normalizeSetCode, type SetCatalog } from '@/lib/setCollectionDirectory';
import { useScryfallSets, type ScryfallSet } from '@/hooks/useScryfallSets';
import { calculateShelfSetCoverage } from '@/lib/shelfSetCoverage';

export interface ShelfSetCoverageProps {
  snapshot: PrivateInventorySnapshot | null;
}

function releaseLabel(set: ScryfallSet): string {
  return `${set.name} (${set.code.toUpperCase()})`;
}

export function ShelfSetCoverage({ snapshot }: ShelfSetCoverageProps) {
  const { sets, loading: setsLoading, error: setsError } = useScryfallSets();
  const [selectedSetCode, setSelectedSetCode] = useState('');
  const [catalog, setCatalog] = useState<SetCatalog | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedSetCode && sets.length > 0) setSelectedSetCode(sets[0]!.code);
  }, [selectedSetCode, sets]);

  useEffect(() => {
    let cancelled = false;
    if (!selectedSetCode) {
      setCatalog(null);
      setCatalogError(null);
      return () => { cancelled = true; };
    }
    setCatalogLoading(true);
    setCatalogError(null);
    setCatalog(null);
    void fetchSetCatalog(selectedSetCode)
      .then((nextCatalog) => {
        if (!cancelled) setCatalog(nextCatalog);
      })
      .catch((error: unknown) => {
        if (!cancelled) setCatalogError(error instanceof Error ? error.message : 'The public printing catalog could not be loaded.');
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });
    return () => { cancelled = true; };
  }, [selectedSetCode]);

  const coverage = useMemo(
    () => catalog && snapshot
      ? calculateShelfSetCoverage(catalog.setCode, catalog.prints, snapshot.cards)
      : null,
    [catalog, snapshot],
  );

  if (!snapshot) {
    return (
      <section className="rounded-lg border border-border bg-card p-5" aria-labelledby="shelf-set-coverage-heading">
        <h2 id="shelf-set-coverage-heading" className="text-base font-semibold">Set coverage after import</h2>
        <p className="mt-2 text-sm text-muted-foreground">Complete a reviewed private inventory import to compare exact printings with a public release catalog.</p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-border bg-card p-5 space-y-4" aria-labelledby="shelf-set-coverage-heading">
      <div>
        <h2 id="shelf-set-coverage-heading" className="text-base font-semibold">Set coverage after import</h2>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">Calculated locally from this private snapshot and public Scryfall printings. Exact set code + collector number are required; unmatched scans remain unknown.</p>
      </div>
      <label className="grid gap-2 text-xs font-semibold sm:max-w-xl">
        <span className="text-muted-foreground">Choose a release</span>
        <select aria-label="Choose a release for set coverage" value={selectedSetCode} onChange={(event) => setSelectedSetCode(normalizeSetCode(event.target.value))} disabled={setsLoading || sets.length === 0} className="min-h-10 border border-border bg-background px-3 text-sm font-normal">
          <option value="">{setsLoading ? 'Loading public release catalog…' : 'Select a release'}</option>
          {sets.map((set) => <option key={set.code.toLowerCase()} value={set.code}>{releaseLabel(set)}</option>)}
        </select>
      </label>
      {setsError && <p className="text-xs text-destructive" role="alert">The public release catalog could not load. Your private snapshot was not sent.</p>}
      {catalogLoading && <p className="text-sm text-muted-foreground" role="status">Loading every exact printing for this release…</p>}
      {catalogError && <p className="text-xs text-destructive" role="alert">{catalogError} Your private snapshot was not sent.</p>}
      {catalog && catalog.prints.length === 0 && <p className="border border-dashed border-border p-3 text-sm text-muted-foreground" role="status">This release returned no printings, so no percentage is asserted.</p>}
      {catalog && coverage && coverage.totalPrints > 0 && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="border border-border bg-background p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Coverage</p><p className="mt-1 text-2xl font-bold text-primary">{coverage.percentage}%</p><p className="text-xs text-muted-foreground">{coverage.ownedPrints} / {coverage.totalPrints} exact prints</p></div>
            <div className="border border-border bg-background p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Unknown</p><p className="mt-1 text-2xl font-bold">{coverage.unknownPrints}</p><p className="text-xs text-muted-foreground">catalog prints scan-unmatched</p></div>
            <div className="border border-border bg-background p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Metadata review</p><p className="mt-1 text-2xl font-bold">{coverage.incompleteMetadataEntries}</p><p className="text-xs text-muted-foreground">snapshot entries without exact identity</p></div>
          </div>
          <div className="h-2 bg-muted" aria-label={`${coverage.percentage}% exact print coverage`}><div className="h-2 bg-primary" style={{ width: `${coverage.percentage}%` }} /></div>
          {coverage.scanUnmatchedEntries > 0 && <p className="text-xs text-amber-700">{coverage.scanUnmatchedEntries} reliable-looking snapshot entr{coverage.scanUnmatchedEntries === 1 ? 'y does' : 'ies do'} not match a catalog printing; they remain unknown.</p>}
          <p className="text-xs text-muted-foreground">Ownership is not inferred from card names, quantities, absence, or browser-local checklist marks.</p>
          <Link href={`/collection/sets/${catalog.setCode}`} className="inline-flex min-h-10 items-center border border-border px-3 text-xs font-semibold text-primary hover:border-primary">Open separate browser-local set checklist →</Link>
        </div>
      )}
    </section>
  );
}

export default ShelfSetCoverage;
