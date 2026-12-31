import React, { useState, type ChangeEvent } from "react";
import { Download, FileUp, ShieldCheck, Trash2 } from "lucide-react";
import {
  clearPrivateMyBuildsBundle,
  countMyBuildCopies,
  getMyBuildCards,
  loadPrivateMyBuildsBundle,
  parseMyBuildsBundle,
  savePrivateMyBuildsBundle,
  type MyBuildCardRow,
  type MyBuildEntry,
  type MyBuildStatus,
} from "@/lib/myBuildsStorage";

function statusStyle(status: MyBuildStatus) {
  return status === "complete"
    ? "border-emerald-700/40 bg-emerald-600/5 text-emerald-800 dark:text-emerald-300"
    : "border-amber-700/40 bg-amber-500/10 text-amber-900 dark:text-amber-200";
}

function CardRows({ label, cards }: { label: string; cards: MyBuildCardRow[] }) {
  return <section className="border border-border bg-background p-3 sm:p-4" aria-label={label}>
    <h4 className="border-b border-border pb-2 font-mono text-[10px] font-black uppercase tracking-widest">{label} · {countMyBuildCopies(cards)} copies · {cards.length} rows</h4>
    {cards.length ? <ul className="mt-2 divide-y divide-border/70">
      {cards.map((card, index) => <li key={`${card.name}-${index}`} className="py-1.5 text-xs leading-5">
        <span className="mr-2 font-mono font-bold text-muted-foreground">{card.quantity}×</span>{card.name}
      </li>)}
    </ul> : <p className="mt-3 text-xs text-muted-foreground">No cards are listed in this section.</p>}
  </section>;
}

function BuildCard({ entry }: { entry: MyBuildEntry }) {
  const main = getMyBuildCards(entry.sourceRecord, "main");
  const sideboard = getMyBuildCards(entry.sourceRecord, "sideboard");
  return <article className={`border-2 bg-card ${entry.status === "complete" ? "border-emerald-700/40" : "border-amber-600/50"}`}>
    <header className="border-b border-border bg-primary/[0.035] p-4 sm:p-5">
      <span className={`inline-flex border px-2.5 py-1 font-mono text-[9px] font-black uppercase tracking-wider ${statusStyle(entry.status)}`}>{entry.statusLabel}</span>
      <h3 className="mt-3 text-lg font-black tracking-tight sm:text-xl">{entry.title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">Commander · {entry.commander}</p>
      <p className="mt-2 text-xs text-muted-foreground">{countMyBuildCopies(main)} main-deck copies · {sideboard.length ? `${countMyBuildCopies(sideboard)} sideboard copies` : "no separate sideboard"}</p>
    </header>
    <details className="group">
      <summary className="cursor-pointer px-4 py-3 text-xs font-bold hover:text-primary sm:px-5">Open preserved list · {main.length} main rows{sideboard.length ? ` + ${sideboard.length} sideboard rows` : ""}</summary>
      <div className="grid gap-3 p-4 pt-0 sm:grid-cols-2 sm:p-5 sm:pt-0">
        <CardRows label="Original main list" cards={main} />
        {sideboard.length > 0 && <CardRows label="Original sideboard" cards={sideboard} />}
      </div>
    </details>
  </article>;
}

function downloadBundle(bundle: NonNullable<ReturnType<typeof loadPrivateMyBuildsBundle>>) {
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "my-builds-local-backup.json";
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export default function ShelfMyBuilds() {
  const [bundle, setBundle] = useState(() => loadPrivateMyBuildsBundle());
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function importBundle(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    setMessage("Reading the private file in this browser…");
    try {
      const parsed = parseMyBuildsBundle(await file.text());
      savePrivateMyBuildsBundle(parsed);
      setBundle(parsed);
      setMessage(`Loaded ${parsed.entries.length} build entries into this browser’s local My Builds area.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The My Builds file could not be loaded.");
    } finally {
      setBusy(false);
      input.value = "";
    }
  }

  function clearBundle() {
    clearPrivateMyBuildsBundle();
    setBundle(null);
    setMessage("The browser-local My Builds copy was cleared. Your JSON file is unchanged.");
  }

  return <section className="space-y-4" aria-labelledby="my-builds-heading">
    <header className="border-2 border-primary/35 bg-card p-4 sm:p-5">
      <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Personal build space</p>
      <h2 id="my-builds-heading" className="mt-1 text-xl font-black">My Builds</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">Keep stable lists and alternate build lanes together, away from the public deck archive. This area has no list bundled into the site; load your private JSON file to view it.</p>
    </header>

    <section className="flex flex-wrap items-center gap-2 border border-border bg-card p-4" aria-label="Manage local My Builds copy">
      <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 border-2 border-primary bg-primary px-3 py-2 text-xs font-black text-primary-foreground hover:opacity-90">
        <FileUp className="h-4 w-4" aria-hidden="true" /> {busy ? "Loading…" : "Choose private JSON"}
        <input type="file" accept="application/json,.json" className="sr-only" disabled={busy} onChange={(event) => { void importBundle(event); }} />
      </label>
      {bundle && <>
        <button type="button" onClick={() => downloadBundle(bundle)} className="inline-flex min-h-10 items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-bold hover:border-primary"><Download className="h-4 w-4" aria-hidden="true" /> Download local backup</button>
        <button type="button" onClick={clearBundle} disabled={busy} className="inline-flex min-h-10 items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-bold hover:border-red-700 disabled:opacity-50"><Trash2 className="h-4 w-4" aria-hidden="true" /> Clear browser copy</button>
      </>}
      {message && <p role="status" className="w-full border-l-4 border-primary bg-primary/5 p-3 text-xs leading-5 text-muted-foreground">{message}</p>}
    </section>

    {bundle ? <div className="space-y-4">{bundle.entries.map((entry) => <BuildCard key={entry.id} entry={entry} />)}</div> : <section className="border-2 border-dashed border-border bg-card p-7 text-center">
      <h3 className="font-black">Your local My Builds area is ready</h3>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Choose a private JSON file to load your original list and alternate build paths. Nothing is fetched or saved until you import a file.</p>
    </section>}

    <p className="border-t border-border pt-3 text-[11px] leading-5 text-muted-foreground"><ShieldCheck className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />Imported lists stay in this browser’s local storage and are not sent to an app API or synced to other devices. Browser storage is not encrypted, and scripts on this site origin can read it; use a trusted browser and keep a separate copy of your JSON file.</p>
  </section>;
}
