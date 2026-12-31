import React, { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Download, FileUp, Plus, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { cardIndexHref } from "@/components/CardIndexLink";
import { MyStuffAccountSyncPanel } from "@/components/MyStuffAccountSyncPanel";
import {
  addCardToMyBuildEntry,
  addPrivateCommanderLinks,
  clearPrivateMyBuildsBundle,
  countMyBuildCopies,
  createManualMyBuildEntry,
  decrementMyBuildCardInEntry,
  getMyBuildCards,
  getMyBuildCommanderNames,
  getMyBuildLinks,
  getMyBuildNotes,
  loadPrivateCommanderLinks,
  loadPrivateMyBuildsBundle,
  localizeImportedMyBuildBundle,
  mergePrivateMyBuildBundles,
  myBuildStatusLabel,
  parseCommanderNamesFromBrowserBackup,
  parseMyBuildsBundle,
  PRIVATE_MY_STUFF_LOCAL_STATE_KEY,
  removePrivateCommanderLink,
  savePrivateMyBuildsBundle,
  type MyBuildBundle,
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

function emptyBundle(): MyBuildBundle {
  return { schemaVersion: 1, privacy: "private-local-only", title: "My Stuff", entries: [] };
}

function CardRows({ label, cards, onRemoveCopy }: { label: string; cards: MyBuildCardRow[]; onRemoveCopy: (name: string) => void }) {
  return <section className="border border-border bg-background p-3 sm:p-4" aria-label={label}>
    <h4 className="border-b border-border pb-2 font-mono text-[10px] font-black uppercase tracking-widest">{label} · {countMyBuildCopies(cards)} copies · {cards.length} rows</h4>
    {cards.length ? <ul className="mt-2 divide-y divide-border/70">
      {cards.map((card, index) => <li key={`${card.name}-${index}`} className="flex min-w-0 items-start gap-2 py-1.5 text-xs leading-5">
        <Link href={cardIndexHref(card.name)} className="min-w-0 break-words font-semibold text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary">{card.name}</Link>
        <span className="ml-auto shrink-0 font-mono font-bold text-muted-foreground">{card.quantity}×</span>
        <button type="button" onClick={() => onRemoveCopy(card.name)} aria-label={card.quantity === 1 ? `Remove ${card.name} from ${label}` : `Remove one ${card.name} from ${label}`} title={card.quantity === 1 ? "Remove this card row" : "Remove one copy"} className="min-h-8 min-w-8 shrink-0 border border-border bg-card px-1.5 text-[10px] font-bold hover:border-red-600 hover:text-red-700">−1</button>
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

function BuildCard({
  entry,
  onToggleStatus,
  onRemove,
  onAddCard,
  onRemoveCard,
}: {
  entry: MyBuildEntry;
  onToggleStatus: (entry: MyBuildEntry) => void;
  onRemove: (entry: MyBuildEntry) => void;
  onAddCard: (entry: MyBuildEntry, zone: "main" | "sideboard" | "commander" | "maybeboard", name: string, quantity: number) => boolean;
  onRemoveCard: (entry: MyBuildEntry, zone: "main" | "sideboard" | "commander" | "maybeboard", name: string) => boolean;
}) {
  const [cardName, setCardName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [zone, setZone] = useState<"main" | "sideboard" | "commander" | "maybeboard">("main");
  const main = getMyBuildCards(entry.sourceRecord, "main");
  const sideboard = getMyBuildCards(entry.sourceRecord, "sideboard");
  const commanderZone = getMyBuildCards(entry.sourceRecord, "commander");
  const maybeboard = getMyBuildCards(entry.sourceRecord, "maybeboard");
  const notes = getMyBuildNotes(entry.sourceRecord);
  const links = getMyBuildLinks(entry.sourceRecord);

  function submitCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (onAddCard(entry, zone, cardName, Number(quantity))) {
      setCardName("");
      setQuantity("1");
    }
  }

  return <article className={`border-2 bg-card ${entry.status === "complete" ? "border-emerald-700/40" : "border-amber-600/50"}`}>
    <header className="border-b border-border bg-primary/[0.035] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <span className={`inline-flex border px-2.5 py-1 font-mono text-[9px] font-black uppercase tracking-wider ${statusStyle(entry.status)}`}>{myBuildStatusLabel(entry.status)}</span>
          <h3 className="mt-3 break-words text-lg font-black tracking-tight [overflow-wrap:anywhere] sm:text-xl">{entry.title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">Commander · <Link href={cardIndexHref(entry.commander)} className="font-semibold text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary">{entry.commander}</Link></p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onToggleStatus(entry)} className="min-h-9 border border-border bg-background px-2.5 py-1.5 text-[10px] font-bold hover:border-primary">{entry.status === "complete" ? "Move to In the Brewery" : "Mark complete"}</button>
          <button type="button" onClick={() => onRemove(entry)} aria-label={`Remove ${entry.title}`} className="min-h-9 border border-border bg-background px-2.5 py-1.5 text-[10px] font-bold text-muted-foreground hover:border-red-600 hover:text-red-700">Remove build</button>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {main.length
          ? `${countMyBuildCopies(main)} main-deck copies · ${sideboard.length ? `${countMyBuildCopies(sideboard)} sideboard copies` : "no separate sideboard"}`
          : "Build in progress · add cards as you go"}
      </p>
    </header>
    {notes.length > 0 && <section className="border-b border-border px-4 py-3 sm:px-5" aria-label="Preserved concept and source notes">
      {notes.map((note) => <p key={note.label} className="mt-1 text-xs leading-5 text-muted-foreground"><span className="font-bold text-foreground">{note.label}:</span> {note.value}</p>)}
    </section>}
    <details className="group">
      <summary className="cursor-pointer px-4 py-3 text-xs font-bold hover:text-primary sm:px-5">
        Open build cards · {main.length} main rows{sideboard.length ? ` + ${sideboard.length} sideboard rows` : ""}{commanderZone.length ? ` + ${commanderZone.length} commander-zone rows` : ""}{maybeboard.length ? ` + ${maybeboard.length} maybeboard rows` : ""}
      </summary>
      <div className="space-y-4 p-4 pt-0 sm:p-5 sm:pt-0">
        <div className="grid gap-3 sm:grid-cols-2">
          <CardRows label="Main deck" cards={main} onRemoveCopy={(name) => onRemoveCard(entry, "main", name)} />
          <CardRows label="Sideboard" cards={sideboard} onRemoveCopy={(name) => onRemoveCard(entry, "sideboard", name)} />
          {(commanderZone.length > 0 || maybeboard.length > 0) && <>
            {commanderZone.length > 0 && <CardRows label="Commander zone" cards={commanderZone} onRemoveCopy={(name) => onRemoveCard(entry, "commander", name)} />}
            {maybeboard.length > 0 && <CardRows label="Maybeboard" cards={maybeboard} onRemoveCopy={(name) => onRemoveCard(entry, "maybeboard", name)} />}
          </>}
        </div>
        <form onSubmit={submitCard} className="grid gap-2 border border-border bg-background p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:items-end" aria-label={`Add a card to ${entry.title}`}>
          <label className="grid gap-1 text-[10px] font-bold">Card name
            <input value={cardName} onChange={(event) => setCardName(event.target.value)} maxLength={300} required className="min-h-10 border border-border bg-card px-3 text-sm" placeholder="Add a card" />
          </label>
          <label className="grid gap-1 text-[10px] font-bold">Zone
            <select value={zone} onChange={(event) => setZone(event.target.value as typeof zone)} className="min-h-10 border border-border bg-card px-3 text-xs">
              <option value="main">Main deck</option>
              <option value="sideboard">Sideboard</option>
              <option value="commander">Commander zone</option>
              <option value="maybeboard">Maybeboard</option>
            </select>
          </label>
          <label className="grid gap-1 text-[10px] font-bold">Copies
            <input type="number" min="1" max="100000" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} required className="min-h-10 w-24 border border-border bg-card px-3 text-xs" />
          </label>
          <button type="submit" disabled={!cardName.trim()} className="inline-flex min-h-10 items-center justify-center gap-2 border-2 border-primary bg-primary px-3 py-2 text-xs font-black text-primary-foreground disabled:opacity-50"><Plus className="h-4 w-4" aria-hidden="true" /> Add card</button>
        </form>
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

export default function ShelfMyBuilds({ onOpenAccountSettings = () => undefined }: { onOpenAccountSettings?: () => void }) {
  const [bundle, setBundle] = useState(() => loadPrivateMyBuildsBundle());
  const [commanders, setCommanders] = useState(() => loadPrivateCommanderLinks().commanders);
  const [commanderInput, setCommanderInput] = useState("");
  const [buildTitle, setBuildTitle] = useState("");
  const [buildCommander, setBuildCommander] = useState("");
  const [buildStatus, setBuildStatus] = useState<MyBuildStatus>("in_brewery");
  const [undoEntry, setUndoEntry] = useState<{ entry: MyBuildEntry; index: number } | null>(null);
  const [undoClearedBundle, setUndoClearedBundle] = useState<MyBuildBundle | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function refreshFromOtherTab(event: StorageEvent) {
      if (event.key === null || event.key === PRIVATE_MY_STUFF_LOCAL_STATE_KEY) {
        const local = loadPrivateCommanderLinks();
        setBundle(loadPrivateMyBuildsBundle());
        setCommanders(local.commanders);
      }
    }
    window.addEventListener("storage", refreshFromOtherTab);
    return () => window.removeEventListener("storage", refreshFromOtherTab);
  }, []);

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

  async function replaceBundleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    setMessage("Reading the private file in this browser…");
    try {
      const incoming = parseMyBuildsBundle(await file.text());
      const currentCount = loadPrivateMyBuildsBundle()?.entries.length ?? 0;
      if (currentCount > 0 && !window.confirm(`Replace all ${currentCount} local My Builds entries with ${incoming.entries.length} entries from this file? This replaces only the local build list; commander links and the account copy stay in place. You cannot undo this replacement from this screen.`)) {
        setMessage("Replacement cancelled; the existing browser-local My Builds copy is unchanged.");
        return;
      }
      const replacement: MyBuildBundle = localizeImportedMyBuildBundle(incoming);
      savePrivateMyBuildsBundle(replacement);
      setBundle(replacement);
      let stableMessage = "";
      if (replacement.entries.length > 0) {
        try {
          const stable = addPrivateCommanderLinks(getMyBuildCommanderNames(replacement));
          setCommanders(stable.bundle.commanders);
          stableMessage = ` Added ${stable.addedCount} commander link${stable.addedCount === 1 ? "" : "s"} to the local stable.`;
        } catch {
          stableMessage = " The build replacement succeeded, but the commander stable could not be updated.";
        }
      }
      setMessage(`Replaced the local My Builds list with ${replacement.entries.length} imported entries. Imported builds remain local-only until you add them manually as syncable builds.${stableMessage}`);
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

  function addBuild(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const entry = createManualMyBuildEntry(buildTitle, buildCommander, buildStatus);
      const current = loadPrivateMyBuildsBundle() ?? emptyBundle();
      if (current.entries.some((saved) => saved.id === entry.id)) throw new Error("A build with that ID already exists. Try again.");
      const next: MyBuildBundle = { ...current, entries: [...current.entries, entry] };
      savePrivateMyBuildsBundle(next);
      setBundle(next);
      let stableMessage = "";
      try {
        const stable = addPrivateCommanderLinks([entry.commander]);
        setCommanders(stable.bundle.commanders);
        stableMessage = ` ${entry.commander} was added to the Stable of Commanders.`;
      } catch {
        stableMessage = " The build was saved, but its commander shortcut could not be added.";
      }
      setBuildTitle("");
      setBuildCommander("");
      setBuildStatus("in_brewery");
      setMessage(`${entry.title} was added to My Stuff.${stableMessage}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The build could not be added.");
    }
  }

  function updateEntry(id: string, update: (current: MyBuildEntry) => MyBuildEntry): MyBuildEntry | null {
    try {
      const current = loadPrivateMyBuildsBundle() ?? emptyBundle();
      const latestEntry = current.entries.find((saved) => saved.id === id);
      if (!latestEntry) {
        setBundle(current);
        setMessage("This build changed in another browser tab. The latest local copy was kept; try again.");
        return null;
      }
      const updatedEntry = update(latestEntry);
      const entries = current.entries.map((saved) => saved.id === id ? updatedEntry : saved);
      const next = { ...current, entries };
      savePrivateMyBuildsBundle(next);
      setBundle(next);
      return updatedEntry;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The build could not be updated.");
      return null;
    }
  }

  function toggleBuildStatus(entry: MyBuildEntry) {
    const updated = updateEntry(entry.id, (current) => {
      const status = current.status === "complete" ? "in_brewery" : "complete";
      return { ...current, status, statusLabel: myBuildStatusLabel(status) };
    });
    if (updated) {
      setMessage(`${updated.title} is now ${myBuildStatusLabel(updated.status)}.`);
    }
  }

  function addCard(entry: MyBuildEntry, zone: "main" | "sideboard" | "commander" | "maybeboard", name: string, quantity: number): boolean {
    try {
      const updated = updateEntry(entry.id, (current) => addCardToMyBuildEntry(current, zone, name, quantity));
      if (!updated) return false;
      setMessage(`${name.trim()} was added to ${updated.title}.`);
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The card could not be added.");
      return false;
    }
  }

  function removeCard(entry: MyBuildEntry, zone: "main" | "sideboard" | "commander" | "maybeboard", name: string): boolean {
    try {
      const updated = updateEntry(entry.id, (current) => decrementMyBuildCardInEntry(current, zone, name));
      if (!updated) return false;
      setMessage(`Removed one ${name} from ${updated.title}.`);
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The card could not be removed.");
      return false;
    }
  }

  function removeBuild(entry: MyBuildEntry) {
    const current = loadPrivateMyBuildsBundle() ?? emptyBundle();
    const index = current.entries.findIndex((saved) => saved.id === entry.id);
    if (index < 0) return;
    const removedEntry = current.entries[index];
    const next = { ...current, entries: current.entries.filter((saved) => saved.id !== entry.id) };
    try {
      savePrivateMyBuildsBundle(next);
      setBundle(next.entries.length ? next : null);
      setUndoEntry({ entry: removedEntry, index });
      setUndoClearedBundle(null);
      setMessage(`${removedEntry.title} was removed. Undo is available.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The build could not be removed.");
    }
  }

  function undoRemove() {
    if (!undoEntry) return;
    const current = loadPrivateMyBuildsBundle() ?? emptyBundle();
    if (current.entries.some((entry) => entry.id === undoEntry.entry.id)) {
      setMessage("That build is already back in My Stuff.");
      setUndoEntry(null);
      return;
    }
    const entries = [...current.entries];
    entries.splice(Math.min(undoEntry.index, entries.length), 0, undoEntry.entry);
    const next = { ...current, entries };
    try {
      savePrivateMyBuildsBundle(next);
      setBundle(next);
      setMessage(`${undoEntry.entry.title} was restored.`);
      setUndoEntry(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The build could not be restored.");
    }
  }

  function clearBundle() {
    const current = loadPrivateMyBuildsBundle();
    if (!current?.entries.length) return;
    const confirmed = window.confirm(`Clear ${current.entries.length} local ${current.entries.length === 1 ? "build" : "builds"}? The commander stable, account copy, and downloaded JSON remain unchanged. You can undo this here.`);
    if (!confirmed) return;
    try {
      clearPrivateMyBuildsBundle();
      setBundle(null);
      setUndoEntry(null);
      setUndoClearedBundle(current);
      setMessage("Local builds were cleared. Undo is available.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The local builds could not be cleared.");
    }
  }

  function undoClearBundle() {
    if (!undoClearedBundle) return;
    try {
      const current = loadPrivateMyBuildsBundle();
      if (current?.entries.length) {
        setMessage("A new local build was added after the clear. It was kept; undo clear was not applied.");
        setUndoClearedBundle(null);
        return;
      }
      savePrivateMyBuildsBundle(undoClearedBundle);
      setBundle(undoClearedBundle);
      setUndoClearedBundle(null);
      setMessage("The cleared local builds were restored.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The local builds could not be restored.");
    }
  }

  function applyAccountCopy(nextBundle: MyBuildBundle, nextCommanders: string[]) {
    setBundle(nextBundle);
    setCommanders(nextCommanders);
    setUndoEntry(null);
    setUndoClearedBundle(null);
  }

  return <section className="space-y-4" aria-labelledby="my-builds-heading">
    <header className="border-2 border-primary/35 bg-card p-4 sm:p-5">
      <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Personal build space</p>
      <h2 id="my-builds-heading" className="mt-1 text-xl font-black">My Stuff</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">Build a Commander deck by hand, track cards and status, and keep alternate build lanes together. Your private plans stay separate from public deck pages.</p>
    </header>

    <section className="space-y-3 border-2 border-primary/30 bg-card p-4 sm:p-5" aria-labelledby="add-build-heading">
      <div>
        <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Start a build</p>
        <h3 id="add-build-heading" className="mt-1 text-lg font-black">Add a Commander deck</h3>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">Create the build now; add cards over time. The commander name opens its internal card page.</p>
      </div>
      <form onSubmit={addBuild} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] sm:items-end">
        <label className="grid gap-1 text-[10px] font-bold">Build name
          <input value={buildTitle} onChange={(event) => setBuildTitle(event.target.value)} maxLength={300} required placeholder="e.g. Alesha sacrifice brew" className="min-h-10 border border-border bg-background px-3 text-sm" />
        </label>
        <label className="grid gap-1 text-[10px] font-bold">Commander
          <input value={buildCommander} onChange={(event) => setBuildCommander(event.target.value)} maxLength={300} required placeholder="Commander card name" className="min-h-10 border border-border bg-background px-3 text-sm" />
        </label>
        <label className="grid gap-1 text-[10px] font-bold">Status
          <select value={buildStatus} onChange={(event) => setBuildStatus(event.target.value as MyBuildStatus)} className="min-h-10 border border-border bg-background px-3 text-xs">
            <option value="in_brewery">In the Brewery</option>
            <option value="complete">Complete · upgrade paths open</option>
          </select>
        </label>
        <button type="submit" disabled={!buildTitle.trim() || !buildCommander.trim() || busy} className="inline-flex min-h-10 items-center justify-center gap-2 border-2 border-primary bg-primary px-3 py-2 text-xs font-black text-primary-foreground disabled:opacity-50"><Plus className="h-4 w-4" aria-hidden="true" /> Add build</button>
      </form>
    </section>

    <MyStuffAccountSyncPanel bundle={bundle} commanders={commanders} onApplyAccountCopy={applyAccountCopy} onOpenAccountSettings={onOpenAccountSettings} />

    <section className="flex flex-wrap items-center gap-2 border border-border bg-card p-4" aria-label="Manage local My Builds copy">
      <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 border-2 border-primary bg-primary px-3 py-2 text-xs font-black text-primary-foreground hover:opacity-90 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2">
        <FileUp className="h-4 w-4" aria-hidden="true" /> {busy ? "Loading…" : "Merge private JSON"}
        <input type="file" accept="application/json,.json" className="sr-only" disabled={busy} onChange={(event) => { void mergeBundleFile(event); }} />
      </label>
      <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-bold hover:border-primary focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2">
        <FileUp className="h-4 w-4" aria-hidden="true" /> Replace local builds from JSON
        <input type="file" accept="application/json,.json" className="sr-only" disabled={busy} onChange={(event) => { void replaceBundleFile(event); }} />
      </label>
      {bundle && <>
        <button type="button" onClick={() => downloadJson(bundle, "my-builds-local-backup.json")} className="inline-flex min-h-10 items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-bold hover:border-primary"><Download className="h-4 w-4" aria-hidden="true" /> Download local backup</button>
        <button type="button" onClick={clearBundle} disabled={busy} className="inline-flex min-h-10 items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-bold hover:border-red-700 disabled:opacity-50"><Trash2 className="h-4 w-4" aria-hidden="true" /> Clear local builds</button>
      </>}
      {message && <p role="status" className="w-full border-l-4 border-primary bg-primary/5 p-3 text-xs leading-5 text-muted-foreground">{message}</p>}
    </section>

    {undoEntry && <section className="flex flex-wrap items-center justify-between gap-2 border border-amber-700/30 bg-amber-500/10 p-3" aria-label="Undo build removal">
      <p className="text-xs">{undoEntry.entry.title} was removed from this browser.</p>
      <button type="button" onClick={undoRemove} className="inline-flex min-h-9 items-center gap-2 border border-amber-700/50 bg-background px-3 py-1.5 text-xs font-bold hover:border-amber-800"><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Undo remove</button>
    </section>}

    {undoClearedBundle && <section className="flex flex-wrap items-center justify-between gap-2 border border-amber-700/30 bg-amber-500/10 p-3" aria-label="Undo clearing local builds">
      <p className="text-xs">{undoClearedBundle.entries.length} local {undoClearedBundle.entries.length === 1 ? "build was" : "builds were"} cleared.</p>
      <button type="button" onClick={undoClearBundle} className="inline-flex min-h-9 items-center gap-2 border border-amber-700/50 bg-background px-3 py-1.5 text-xs font-bold hover:border-amber-800"><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Undo clear</button>
    </section>}

    <section className="space-y-3 border-2 border-primary/35 bg-card p-4 sm:p-5" aria-labelledby="commander-stable-heading">
      <div>
        <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Commander shortcuts</p>
        <h3 id="commander-stable-heading" className="mt-1 text-lg font-black">Stable of Commanders</h3>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">Add a commander card page here to see public archive builds with the same commander. Adding a build above also adds its commander.</p>
      </div>
      <form onSubmit={addCommander} className="flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="my-stuff-commander-name">Commander card name</label>
        <input id="my-stuff-commander-name" value={commanderInput} onChange={(event) => setCommanderInput(event.target.value)} maxLength={300} placeholder="Commander card name" className="min-h-10 min-w-0 flex-1 border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none" />
        <button type="submit" disabled={!commanderInput.trim() || busy} className="inline-flex min-h-10 items-center justify-center gap-2 border-2 border-primary bg-primary px-3 py-2 text-xs font-black text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"><Plus className="h-4 w-4" aria-hidden="true" /> Add commander</button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-bold hover:border-primary focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2">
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
      </ul> : <p className="border border-dashed border-border p-3 text-xs text-muted-foreground">No commanders saved here yet.</p>}
    </section>

    {bundle && bundle.entries.length > 0 ? <div className="space-y-4">{bundle.entries.map((entry) => <BuildCard key={entry.id} entry={entry} onToggleStatus={toggleBuildStatus} onRemove={removeBuild} onAddCard={addCard} onRemoveCard={removeCard} />)}</div> : <section className="border-2 border-dashed border-border bg-card p-7 text-center">
      <h3 className="font-black">Your My Stuff workspace is ready</h3>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Add a Commander build above, or merge a private JSON bundle. You can keep each build in the Brewery until it is complete.</p>
    </section>}

    <p className="border-t border-border pt-3 text-[11px] leading-5 text-muted-foreground"><ShieldCheck className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />Private My Stuff is kept apart from collection inventory and public pages. Account reads and transfers happen only after you choose an action in the sync panel; existing local lists stay in this browser. Browser storage is not encrypted, and scripts on this site origin can read it; use a trusted browser and keep a separate JSON copy.</p>
  </section>;
}
