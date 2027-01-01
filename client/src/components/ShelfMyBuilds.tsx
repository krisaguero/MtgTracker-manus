import React, { useState, type ChangeEvent, type FormEvent } from "react";
import { Download, FileUp, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { cardIndexHref } from "@/components/CardIndexLink";
import {
  addPrivateCommanderLinks,
  clearPrivateMyBuildsBundle,
  countMyBuildCopies,
  getMyBuildCards,
  getMyBuildCommanderNames,
  getMyBuildLinks,
  getMyBuildNotes,
  loadPrivateCommanderLinks,
  loadPrivateMyBuildsBundle,
  mergePrivateMyBuildBundles,
  parseCommanderNamesFromBrowserBackup,
  parseMyBuildsBundle,
  removePrivateCommanderLink,
  savePrivateMyBuildsBundle,
  type MyBuildCardRow,
  type MyBuildEntry,
  type MyBuildLink,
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
      {cards.map((card, index) => <li key={`${card.name}-${index}`} className="flex items-start justify-between gap-3 py-1.5 text-xs leading-5">
        <Link href={cardIndexHref(card.name)} className="min-w-0 break-words font-semibold text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary">{card.name}</Link>
        <span className="shrink-0 font-mono font-bold text-muted-foreground">{card.quantity}×</span>
      </li>)}
    </ul> : <p className="mt-3 text-xs text-muted-foreground">No cards are listed in this section.</p>}
  </section>;
}

function BuildLink({ link }: { link: MyBuildLink }) {
  const classes = "inline-flex min-h-9 items-center border border-primary/40 bg-primary/5 px-2.5 py-1.5 text-xs font-bold text-primary underline-offset-2 hover:border-primary hover:underline";
  return link.external
    ? <a href={link.href} target="_blank" rel="noopener noreferrer" className={classes}>{link.label} ↗</a>
    : <Link href={link.href} className={classes}>{link.label} →</Link>;
}

function BuildCard({ entry }: { entry: MyBuildEntry }) {
  const main = getMyBuildCards(entry.sourceRecord, "main");
  const sideboard = getMyBuildCards(entry.sourceRecord, "sideboard");
  const commanderZone = getMyBuildCards(entry.sourceRecord, "commander");
  const maybeboard = getMyBuildCards(entry.sourceRecord, "maybeboard");
  const notes = getMyBuildNotes(entry.sourceRecord);
  const links = getMyBuildLinks(entry.sourceRecord);
  return <article className={`border-2 bg-card ${entry.status === "complete" ? "border-emerald-700/40" : "border-amber-600/50"}`}>
    <header className="border-b border-border bg-primary/[0.035] p-4 sm:p-5">
      <span className={`inline-flex border px-2.5 py-1 font-mono text-[9px] font-black uppercase tracking-wider ${statusStyle(entry.status)}`}>{entry.statusLabel}</span>
      <h3 className="mt-3 text-lg font-black tracking-tight sm:text-xl">{entry.title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">Commander · {entry.commander}</p>
      <p className="mt-2 text-xs text-muted-foreground">
        {main.length
          ? `${countMyBuildCopies(main)} main-deck copies · ${sideboard.length ? `${countMyBuildCopies(sideboard)} sideboard copies` : "no separate sideboard"}`
          : "Concept record · no main-deck rows in this entry"}
      </p>
    </header>
    {notes.length > 0 && <section className="border-b border-border px-4 py-3 sm:px-5" aria-label="Preserved concept and source notes">
      {notes.map((note) => <p key={note.label} className="mt-1 text-xs leading-5 text-muted-foreground"><span className="font-bold text-foreground">{note.label}:</span> {note.value}</p>)}
    </section>}
    <details className="group">
      <summary className="cursor-pointer px-4 py-3 text-xs font-bold hover:text-primary sm:px-5">
        Open preserved lists · {main.length} main rows{sideboard.length ? ` + ${sideboard.length} sideboard rows` : ""}{commanderZone.length ? ` + ${commanderZone.length} commander-zone rows` : ""}{maybeboard.length ? ` + ${maybeboard.length} maybeboard rows` : ""}
      </summary>
      <div className="grid gap-3 p-4 pt-0 sm:grid-cols-2 sm:p-5 sm:pt-0">
        <CardRows label="Original main list" cards={main} />
        {sideboard.length > 0 && <CardRows label="Original sideboard" cards={sideboard} />}
        {commanderZone.length > 0 && <CardRows label="Preserved commander zone" cards={commanderZone} />}
        {maybeboard.length > 0 && <CardRows label="Preserved maybeboard" cards={maybeboard} />}
      </div>
    </details>
    {links.length > 0 && <section className="border-t border-border px-4 py-3 sm:px-5" aria-label="Related builds and source links">
      <h4 className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Related builds &amp; source lists</h4>
      <div className="mt-2 flex flex-wrap gap-2">{links.map((link) => <BuildLink key={`${link.href}-${link.label}`} link={link} />)}</div>
    </section>}
  </article>;
}

function downloadJson(bundle: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export default function ShelfMyBuilds() {
  const [bundle, setBundle] = useState(() => loadPrivateMyBuildsBundle());
  const [commanders, setCommanders] = useState(() => loadPrivateCommanderLinks().commanders);
  const [commanderInput, setCommanderInput] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function mergeBundleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    setMessage("Reading the private file in this browser…");
    try {
      const incoming = parseMyBuildsBundle(await file.text());
      const current = loadPrivateMyBuildsBundle();
      const result = mergePrivateMyBuildBundles(current, incoming);
      if (result.refreshedCount > 0 && typeof window !== "undefined") {
        const confirmed = window.confirm(`This merge will refresh ${result.refreshedCount} matching local ${result.refreshedCount === 1 ? "entry" : "entries"} from the selected bundle and keep all other entries. Continue?`);
        if (!confirmed) {
          setMessage("Merge cancelled; the existing browser-local My Builds copy is unchanged.");
          return;
        }
      }
      savePrivateMyBuildsBundle(result.bundle);
      setBundle(result.bundle);
      let stableMessage = "";
      if (result.bundle.entries.length > 0) {
        try {
          const stable = addPrivateCommanderLinks(getMyBuildCommanderNames(result.bundle));
          setCommanders(stable.bundle.commanders);
          stableMessage = ` Added ${stable.addedCount} commander link${stable.addedCount === 1 ? "" : "s"} to the local stable.`;
        } catch {
          stableMessage = " The My Builds import succeeded, but the commander stable could not be updated.";
        }
      }
      setMessage(`Merged ${result.addedCount} new and refreshed ${result.refreshedCount} matching ${result.refreshedCount === 1 ? "entry" : "entries"} in this browser.${stableMessage}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The My Builds file could not be loaded.");
    } finally {
      setBusy(false);
      input.value = "";
    }
  }

  async function importRecentCommanders(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    setMessage("Reading only recent commander names from the selected backup in this browser…");
    try {
      const names = parseCommanderNamesFromBrowserBackup(await file.text());
      const result = addPrivateCommanderLinks(names);
      setCommanders(result.bundle.commanders);
      setMessage(`Added ${result.addedCount} of ${names.length} commander link${names.length === 1 ? "" : "s"} from recent-deck records. No decklists or collection data were copied by this action.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The browser backup could not be read.");
    } finally {
      setBusy(false);
      input.value = "";
    }
  }

  function addCommander(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = commanderInput.trim();
    if (!name) return;
    try {
      const result = addPrivateCommanderLinks([name]);
      setCommanders(result.bundle.commanders);
      setMessage(result.addedCount ? `${name} was added to this browser’s commander stable.` : `${name} is already in this browser’s commander stable.`);
      setCommanderInput("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The commander link could not be saved.");
    }
  }

  function removeCommander(name: string) {
    try {
      const next = removePrivateCommanderLink(name);
      setCommanders(next.commanders);
      setMessage(`${name} was removed from this browser’s commander stable.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The commander link could not be removed.");
    }
  }

  function clearBundle() {
    clearPrivateMyBuildsBundle();
    setBundle(null);
    setMessage("The browser-local My Builds copy was cleared. Your JSON file and commander stable are unchanged.");
  }

  return <section className="space-y-4" aria-labelledby="my-builds-heading">
    <header className="border-2 border-primary/35 bg-card p-4 sm:p-5">
      <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Personal build space</p>
      <h2 id="my-builds-heading" className="mt-1 text-xl font-black">My Builds</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">Keep stable lists and alternate build lanes together, away from the public deck archive. Lists, concept notes and links are loaded only into this browser.</p>
    </header>

    <section className="flex flex-wrap items-center gap-2 border border-border bg-card p-4" aria-label="Manage local My Builds copy">
      <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 border-2 border-primary bg-primary px-3 py-2 text-xs font-black text-primary-foreground hover:opacity-90">
        <FileUp className="h-4 w-4" aria-hidden="true" /> {busy ? "Loading…" : "Merge private JSON"}
        <input type="file" accept="application/json,.json" className="sr-only" disabled={busy} onChange={(event) => { void mergeBundleFile(event); }} />
      </label>
      {bundle && <>
        <button type="button" onClick={() => downloadJson(bundle, "my-builds-local-backup.json")} className="inline-flex min-h-10 items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-bold hover:border-primary"><Download className="h-4 w-4" aria-hidden="true" /> Download local backup</button>
        <button type="button" onClick={clearBundle} disabled={busy} className="inline-flex min-h-10 items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-bold hover:border-red-700 disabled:opacity-50"><Trash2 className="h-4 w-4" aria-hidden="true" /> Clear local lists</button>
      </>}
      {message && <p role="status" className="w-full border-l-4 border-primary bg-primary/5 p-3 text-xs leading-5 text-muted-foreground">{message}</p>}
    </section>

    <section className="space-y-3 border-2 border-primary/35 bg-card p-4 sm:p-5" aria-labelledby="commander-stable-heading">
      <div>
        <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Saved locally</p>
        <h3 id="commander-stable-heading" className="mt-1 text-lg font-black">Stable of Commanders</h3>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">Add a commander card page to this browser-only list. Open its internal card page to see public archive builds with the same commander.</p>
      </div>
      <form onSubmit={addCommander} className="flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="my-stuff-commander-name">Commander card name</label>
        <input id="my-stuff-commander-name" value={commanderInput} onChange={(event) => setCommanderInput(event.target.value)} maxLength={300} placeholder="Commander card name" className="min-h-10 min-w-0 flex-1 border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none" />
        <button type="submit" disabled={!commanderInput.trim() || busy} className="inline-flex min-h-10 items-center justify-center gap-2 border-2 border-primary bg-primary px-3 py-2 text-xs font-black text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"><Plus className="h-4 w-4" aria-hidden="true" /> Add commander</button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-bold hover:border-primary">
          <FileUp className="h-4 w-4" aria-hidden="true" /> Import recent commanders from browser backup
          <input type="file" accept="application/json,.json" className="sr-only" disabled={busy} onChange={(event) => { void importRecentCommanders(event); }} />
        </label>
        {commanders.length > 0 && <button type="button" onClick={() => downloadJson({ schemaVersion: 1, privacy: "private-local-only", commanders }, "my-commanders-local-backup.json")} className="inline-flex min-h-9 items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-bold hover:border-primary"><Download className="h-4 w-4" aria-hidden="true" /> Download commander links</button>}
      </div>
      {commanders.length ? <ul className="grid gap-2 sm:grid-cols-2">
        {commanders.map((name) => <li key={name.toLocaleLowerCase()} className="flex min-w-0 items-center justify-between gap-2 border border-border bg-background px-3 py-2">
          <Link href={cardIndexHref(name)} className="min-w-0 break-words text-sm font-bold text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary">{name} <span aria-hidden="true">→</span><span className="sr-only"> internal card page</span></Link>
          <button type="button" onClick={() => removeCommander(name)} aria-label={`Remove ${name} from My Stuff`} className="min-h-9 shrink-0 border border-border px-2 text-[10px] font-bold text-muted-foreground hover:border-red-600 hover:text-red-700">Remove</button>
        </li>)}
      </ul> : <p className="border border-dashed border-border p-3 text-xs text-muted-foreground">No commanders saved in this browser yet.</p>}
    </section>

    {bundle ? <div className="space-y-4">{bundle.entries.map((entry) => <BuildCard key={entry.id} entry={entry} />)}</div> : <section className="border-2 border-dashed border-border bg-card p-7 text-center">
      <h3 className="font-black">Your local My Builds area is ready</h3>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Choose a private JSON bundle to merge its entries with this browser’s saved lists. Matching IDs refresh after confirmation; other existing entries stay in place.</p>
    </section>}

    <p className="border-t border-border pt-3 text-[11px] leading-5 text-muted-foreground"><ShieldCheck className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />Imported lists and saved commander links stay in this browser’s local storage and are not sent to an app API or synced to other devices. Browser storage is not encrypted, and scripts on this site origin can read it; use a trusted browser and keep a separate copy of your JSON file.</p>
  </section>;
}
