import React, { useMemo, useState } from "react";
import { Cloud, CloudDownload, CloudUpload, RefreshCw, ShieldCheck } from "lucide-react";
import {
  applyMyStuffAccountCopyToLocal,
  areMyStuffPayloadsEqual,
  inspectMyStuffAccount,
  mergeMyStuffSyncPayloads,
  projectMyStuffPayload,
  syncMyStuffToAccount,
  type MyStuffSyncRow,
} from "@/lib/myStuffAccountSync";
import {
  type MyBuildBundle,
} from "@/lib/myBuildsStorage";
import {
  getSupabasePublicConfig,
  isSupabaseSyncOptedIn,
  loadSupabaseWorkspaceSession,
} from "@/lib/supabaseWorkspaceSync";

interface MyStuffAccountSyncPanelProps {
  bundle: MyBuildBundle | null;
  commanders: string[];
  onApplyAccountCopy: (bundle: MyBuildBundle, commanders: string[]) => void;
  onOpenAccountSettings: () => void;
}

type Preview = {
  ownerId: string;
  row: MyStuffSyncRow | null;
  metadataOwnerMismatch: boolean;
};

const config = getSupabasePublicConfig();

function signedInToSupabase() {
  if (typeof window === "undefined") return false;
  try {
    return isSupabaseSyncOptedIn() && loadSupabaseWorkspaceSession() !== null;
  } catch {
    return false;
  }
}

function accountCounts(row: MyStuffSyncRow) {
  return {
    commanders: row.payload.commanderNames.length,
    builds: row.payload.builds.length,
    cards: row.payload.builds.reduce((sum, build) => sum + build.cards.length, 0),
  };
}

export function MyStuffAccountSyncPanel({ bundle, commanders, onApplyAccountCopy, onOpenAccountSettings }: MyStuffAccountSyncPanelProps) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [signedIn, setSignedIn] = useState(signedInToSupabase);
  const localPayload = useMemo(() => {
    try {
      return projectMyStuffPayload(bundle, commanders);
    } catch {
      return null;
    }
  }, [bundle, commanders]);
  const localBuildCount = localPayload?.builds.length ?? 0;
  const localCardCount = localPayload?.builds.reduce((sum, build) => sum + build.cards.length, 0) ?? 0;
  const localCommanderCount = localPayload?.commanderNames.length ?? 0;
  const localDiffers = useMemo(() => {
    if (!preview?.row) return false;
    try {
      return !areMyStuffPayloadsEqual(projectMyStuffPayload(bundle, commanders), preview.row.payload);
    } catch {
      return true;
    }
  }, [bundle, commanders, preview]);
  const remoteCounts = preview?.row ? accountCounts(preview.row) : null;

  async function handleInspect() {
    if (!config) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await inspectMyStuffAccount(config);
      setPreview(result);
      setSignedIn(true);
      setMessage(result.row
        ? "Account copy checked. Choose which whole copy to keep; nothing was changed."
        : "No account copy exists yet. Review the local counts, then choose whether to transfer them.");
    } catch (error) {
      setPreview(null);
      setSignedIn(signedInToSupabase());
      setMessage(error instanceof Error ? error.message : "Could not check the My Stuff account copy.");
    } finally {
      setBusy(false);
    }
  }

  async function handleTransfer(expectedRevision: number | null) {
    if (!config) return;
    let payload;
    try {
      payload = projectMyStuffPayload(bundle, commanders);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The local My Stuff copy failed validation.");
      return;
    }
    if (payload.builds.length === 0 && payload.commanderNames.length === 0) {
      setMessage("Nothing to transfer yet. Add a commander link or Commander build first.");
      return;
    }
    const confirmed = window.confirm(expectedRevision === null
      ? `Transfer ${payload.commanderNames.length} commander names, ${payload.builds.length} manually created builds, and ${payload.builds.reduce((sum, build) => sum + build.cards.length, 0)} card rows to the signed-in account? Your browser copy stays in place.`
      : `Replace the account copy at revision ${expectedRevision} with ${payload.commanderNames.length} commander names, ${payload.builds.length} manually created builds, and ${payload.builds.reduce((sum, build) => sum + build.cards.length, 0)} card rows from this browser? Account-only entries may be removed. Your browser copy stays in place.`);
    if (!confirmed) return;

    setBusy(true);
    setMessage("");
    try {
      const result = await syncMyStuffToAccount(payload, expectedRevision, config);
      setPreview((current) => current ? { ...current, row: result.row } : current);
      setMessage(`Account copy saved and read back successfully at revision ${result.row.revision}.${result.metadataSaved ? "" : " The local sync marker could not be saved, but both My Stuff lists remain intact."}`);
    } catch (error) {
      setPreview(null);
      setMessage(error instanceof Error ? error.message : "My Stuff could not be saved to the account.");
    } finally {
      setBusy(false);
    }
  }

  async function handleMergeCopies() {
    if (!config || !preview?.row) return;
    let merged;
    try {
      merged = mergeMyStuffSyncPayloads(preview.row.payload, projectMyStuffPayload(bundle, commanders));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The two My Stuff copies could not be merged.");
      return;
    }
    const addedBuilds = merged.builds.length - preview.row.payload.builds.length;
    const addedCommanders = merged.commanderNames.length - preview.row.payload.commanderNames.length;
    const confirmed = window.confirm(`Merge both copies at account revision ${preview.row.revision}? This keeps all distinct manual builds and commander names, then updates this browser from the merged account copy. If the same build ID has different content, the merge stops without changing either copy.`);
    if (!confirmed) return;

    setBusy(true);
    setMessage("");
    try {
      const saved = await syncMyStuffToAccount(merged, preview.row.revision, config);
      setPreview((current) => current ? { ...current, row: saved.row } : current);
      try {
        const applied = applyMyStuffAccountCopyToLocal(saved.row, preview.ownerId, window.localStorage);
        onApplyAccountCopy(applied.bundle, applied.commanders);
        setMessage(`Merged ${addedBuilds} additional manual build${addedBuilds === 1 ? "" : "s"} and ${addedCommanders} additional commander name${addedCommanders === 1 ? "" : "s"} into the account and this browser at revision ${saved.row.revision}.`);
      } catch (error) {
        setMessage(`The account merge was saved and verified at revision ${saved.row.revision}, but this browser could not apply it: ${error instanceof Error ? error.message : "local storage failed validation"}`);
      }
    } catch (error) {
      setPreview(null);
      setMessage(error instanceof Error ? error.message : "The two My Stuff copies could not be merged.");
    } finally {
      setBusy(false);
    }
  }

  function handleLoadAccountCopy() {
    if (!preview?.row) return;
    const hasLocalData = localBuildCount > 0 || localCommanderCount > 0;
    if (hasLocalData && localDiffers && !window.confirm("Use the account’s synced manual builds and commander names in this browser? This replaces the local manual-build sync set and commander links. Imported bundle entries, local notes, source links, and the account copy remain in place.")) {
      return;
    }
    try {
      const result = applyMyStuffAccountCopyToLocal(preview.row, preview.ownerId, window.localStorage);
      onApplyAccountCopy(result.bundle, result.commanders);
      setMessage(`Loaded the account copy at revision ${preview.row.revision} into this browser.${result.metadataSaved ? "" : " The sync marker could not be saved locally."}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The account copy could not be loaded here.");
    }
  }

  return <section className="space-y-3 border-2 border-primary/30 bg-card p-4 sm:p-5" aria-labelledby="my-stuff-sync-heading">
    <div className="flex items-start gap-3">
      <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Manual account sync</p>
        <h3 id="my-stuff-sync-heading" className="mt-1 text-lg font-black">My Stuff across devices</h3>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">Nothing is sent or read until you choose <strong>Check account copy</strong>. Sync includes commander names and manually created builds with their status and card rows. Bundle-imported builds, local notes, source links, collection inventory, scans, CSVs, costs, and unrelated records stay out of this sync.</p>
      </div>
    </div>

    {!config ? <p className="border border-border bg-muted/30 p-3 text-xs leading-5 text-muted-foreground">Account sync is not configured in this app environment. Your browser-local My Stuff lists remain available.</p> : !signedIn ? <div className="flex flex-wrap items-center gap-2 border border-border bg-background p-3">
      <p className="min-w-0 flex-1 text-xs leading-5 text-muted-foreground">Sign in to the existing My Shelf Supabase account before checking or transferring My Stuff.</p>
      <button type="button" onClick={onOpenAccountSettings} className="min-h-10 border-2 border-primary bg-primary px-3 py-2 text-xs font-black text-primary-foreground">Open account sign-in</button>
    </div> : <div className="space-y-3">
      <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />Signed in to the My Shelf account. No background sync is running.</p>
      <button type="button" onClick={() => void handleInspect()} disabled={busy} className="inline-flex min-h-10 items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-bold hover:border-primary disabled:opacity-50">
        <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} aria-hidden="true" /> {busy ? "Checking…" : "Check account copy"}
      </button>

      {preview && <div className="space-y-3 border border-primary/30 bg-primary/5 p-3" role="group" aria-label="My Stuff sync preview">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">Syncable in this browser</p>
            <p className="mt-1 text-xs">{localCommanderCount} commander names · {localBuildCount} manual builds · {localCardCount} card rows</p>
          </div>
          <div>
            <p className="font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">Signed-in account</p>
            {remoteCounts ? <p className="mt-1 text-xs">{remoteCounts.commanders} commander names · {remoteCounts.builds} manual builds · {remoteCounts.cards} card rows · revision {preview.row?.revision}</p> : <p className="mt-1 text-xs">No My Stuff copy yet</p>}
          </div>
        </div>
        {!localPayload && <p className="border-l-4 border-amber-600 bg-amber-500/10 p-2 text-xs leading-5">The syncable local fields could not be validated, so no transfer is available.</p>}
        {preview.metadataOwnerMismatch && <p className="border-l-4 border-amber-600 bg-amber-500/10 p-2 text-xs leading-5">This browser has a sync marker for another account. Review the account and browser copies before choosing either direction.</p>}
        {preview.row === null ? <button type="button" onClick={() => void handleTransfer(null)} disabled={busy || !localPayload || (localBuildCount === 0 && localCommanderCount === 0)} className="inline-flex min-h-10 items-center gap-2 border-2 border-primary bg-primary px-3 py-2 text-xs font-black text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"><CloudUpload className="h-4 w-4" aria-hidden="true" /> Transfer local copy to account</button>
          : !localDiffers ? <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Syncable browser and account copies match.</p> : <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleLoadAccountCopy} disabled={busy || !localPayload} className="inline-flex min-h-10 items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-bold hover:border-primary disabled:opacity-50"><CloudDownload className="h-4 w-4" aria-hidden="true" /> Replace local sync set</button>
            <button type="button" onClick={() => void handleMergeCopies()} disabled={busy || !localPayload} className="inline-flex min-h-10 items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-bold hover:border-primary disabled:opacity-50"><RefreshCw className="h-4 w-4" aria-hidden="true" /> Merge both copies</button>
            <button type="button" onClick={() => void handleTransfer(preview.row?.revision ?? null)} disabled={busy || !localPayload} className="inline-flex min-h-10 items-center gap-2 border-2 border-primary bg-primary px-3 py-2 text-xs font-black text-primary-foreground disabled:opacity-50"><CloudUpload className="h-4 w-4" aria-hidden="true" /> Replace account copy</button>
          </div>}
      </div>}
    </div>}
    {message && <p role="status" className="border-l-4 border-primary bg-primary/5 p-3 text-xs leading-5 text-muted-foreground">{message}</p>}
  </section>;
}
