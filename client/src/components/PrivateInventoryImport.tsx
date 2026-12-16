import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { getSupabasePublicConfig, loadSupabaseWorkspaceSession, type SupabasePublicConfig } from '@/lib/supabaseWorkspaceSync';
import {
  previewPrivateInventory,
  PrivateInventoryReplacementRequiredError,
  uploadPrivateInventory,
  type ImportPreview,
  type ImportSource,
} from '@/lib/privateInventoryImport';

export function PrivateInventoryImport({ config = getSupabasePublicConfig(), onUploaded }: { config?: SupabasePublicConfig | null; onUploaded?: () => void }) {
  const [files, setFiles] = useState<Partial<Record<ImportSource, File>>>({});
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [replacementRequired, setReplacementRequired] = useState(false);

  async function makePreview() {
    if (!files.manabox || !files.deckbox) return;
    setBusy(true);
    setError(null);
    setPreview(null);
    setReplacementRequired(false);
    try {
      setPreview(await previewPrivateInventory([{ source: 'manabox', file: files.manabox }, { source: 'deckbox', file: files.deckbox }]));
    } catch {
      setError('The selected CSV files could not be validated. Check that one ManaBox and one Deckbox export are selected.');
    } finally {
      setBusy(false);
    }
  }

  async function upload(confirmReplacement = false) {
    if (!preview || !config) return;
    setBusy(true);
    setError(null);
    setProgress(null);
    try {
      await uploadPrivateInventory(
        preview,
        config,
        undefined,
        p => setProgress(`Uploaded ${p.cardsUploaded.toLocaleString()} of ${preview.cards.length.toLocaleString()} cards (batch ${p.batch} of ${p.batches}).`),
        confirmReplacement,
      );
      setReplacementRequired(false);
      setProgress('Private inventory snapshot verified and activated. The previous snapshot remains private and archived.');
      onUploaded?.();
    } catch (caught) {
      if (caught instanceof PrivateInventoryReplacementRequiredError) {
        setReplacementRequired(true);
        setError('This CSV pair differs from the active private snapshot. Nothing has been replaced; the existing snapshot remains active.');
      } else {
        setReplacementRequired(false);
        setError('Private inventory import could not be confirmed. Refresh private counts before retrying; activation occurs only after the complete pair passes verification.');
      }
    } finally {
      setBusy(false);
    }
  }

  return <section className="mt-4 border border-border bg-background p-3 sm:p-4" aria-labelledby="private-inventory-import-heading">
    <h3 id="private-inventory-import-heading" className="text-sm font-semibold">Private inventory import</h3>
    <p className="mt-1 text-xs text-muted-foreground">Select one ManaBox CSV and one Deckbox CSV. Files stay local until you review the preview and choose Upload.</p>
    <p className="mt-1 break-all text-xs text-muted-foreground">Destination: signed-in private account {loadSupabaseWorkspaceSession()?.user.email || loadSupabaseWorkspaceSession()?.user.id || 'not connected'}. The account is verified again before upload. Source files remain private; existing legacy inventory is not changed.</p>
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      {(['manabox', 'deckbox'] as ImportSource[]).map(source => <label key={source} className="text-xs"><span className="block font-medium">{source === 'manabox' ? 'ManaBox CSV' : 'Deckbox CSV'}</span><input className="mt-1 block w-full text-xs" type="file" accept=".csv,text/csv" disabled={busy} onChange={event => { const file = event.target.files?.[0]; setFiles(value => ({ ...value, [source]: file })); setPreview(null); setProgress(null); setError(null); setReplacementRequired(false); }} /></label>)}
    </div>
    <div className="mt-3 flex flex-wrap gap-2">
      <Button type="button" onClick={() => void makePreview()} disabled={busy || !files.manabox || !files.deckbox}>Preview selected files</Button>
      {preview && !replacementRequired && <Button type="button" onClick={() => void upload(false)} disabled={busy}>Upload private inventory</Button>}
      {preview && replacementRequired && <Button type="button" variant="destructive" onClick={() => void upload(true)} disabled={busy}>Confirm &amp; replace active snapshot</Button>}
    </div>
    {preview && <div className="mt-3 border border-primary/30 bg-primary/5 p-3 text-xs"><p><strong>Preview only:</strong> {preview.rows.toLocaleString()} rows, {preview.copies.toLocaleString()} source copies, {preview.canonicalEntries.toLocaleString()} canonical entries, {preview.canonicalCopies.toLocaleString()} conservative copies.</p><p className="mt-1">Possible overlaps: {preview.overlapEntries.toLocaleString()} entries / {preview.overlapCopies.toLocaleString()} copies.</p><ul className="mt-2">{preview.sources.map(source => <li key={source.source}>{source.source}: {source.fileName} · SHA-256 {source.sourceHash} · {source.rows.toLocaleString()} rows / {source.copies.toLocaleString()} copies</li>)}</ul></div>}
    {replacementRequired && <div className="mt-3 border border-amber-500/50 bg-amber-500/10 p-3 text-xs" role="note"><strong>Replacement confirmation required.</strong> The active snapshot will remain in use until this complete CSV pair has uploaded and passed verification. Confirming archives the previous snapshot privately; it does not delete it.</div>}
    {progress && <p role="status" className="mt-3 text-xs text-muted-foreground">{progress}</p>}
    {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
  </section>;
}
