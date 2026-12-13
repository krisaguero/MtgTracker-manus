import React, { useEffect, useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Link } from "wouter";
import { computeOwnedDeckCount } from "@/lib/shelfInventoryMatcher";
import { buildUnifiedBattleBox } from "@/lib/unifiedBattleBox";
import type { UnifiedBattleBoxDeck } from "@/lib/unifiedBattleBox";
import {
  synthesizeBattleBoxWithGroqFallback,
  saveGeneratedBattleBoxDecks,
  loadGeneratedBattleBoxDecks,
  type SurplusSeedTheme,
} from "@/lib/battleBoxGenerator";
interface ImportHistoryEntry {
  fileHash: string;
  fileName: string;
  rowCount: number;
  importedAt: string;
  mode: "new" | "merge" | "replace";
}

interface InventoryCardSummary {
  name: string;
  setCode: string;
  finish: string;
  quantity: number;
}

interface PendingDuplicate {
  fileHash: string;
  fileName: string;
  rowCount: number;
  rows: InventoryCardSummary[];
  previous: ImportHistoryEntry;
}

const IMPORT_HISTORY_KEY = "mtgtracker-import-history";
const INVENTORY_SUMMARY_KEY = "mtgtracker-inventory-summary";
const PROXY_ENABLED_KEY = "mtgtracker-proxy-enabled";

const NEON_SQL_PREVIEW = `-- server/db/neon-schema.sql
-- Run in Neon SQL Editor after setting DATABASE_URL:
-- Tables: users, inventory_imports (unique user_id + file_hash),
--         inventory_cards (unique user_id + card_name + set_code + finish),
--         user_decks (deck_slug, status, lent_to, notes, proxy_enabled)`;

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function parseCsvRows(csvText: string): InventoryCardSummary[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.replace(/^"|"$/g, "").trim().toLowerCase());
  const nameIdx = headers.findIndex((h) => h === "name" || h === "card name" || h === "card_name");
  const setIdx = headers.findIndex((h) => h === "set" || h === "set code" || h === "set_code" || h === "edition");
  const finishIdx = headers.findIndex((h) => h === "finish" || h === "foil");
  const qtyIdx = headers.findIndex((h) => h === "quantity" || h === "qty" || h === "count");

  const resolvedNameIdx = nameIdx >= 0 ? nameIdx : 0;
  const rows: InventoryCardSummary[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
    const name = cols[resolvedNameIdx] || "";
    if (!name) continue;
    const setCode = setIdx >= 0 ? (cols[setIdx] || "").toUpperCase() : "";
    const finishRaw = finishIdx >= 0 ? (cols[finishIdx] || "nonfoil").toLowerCase() : "nonfoil";
    const finish = finishRaw === "true" || finishRaw === "foil" ? "foil" : finishRaw || "nonfoil";
    const quantity = qtyIdx >= 0 ? Math.max(1, parseInt(cols[qtyIdx] || "1", 10) || 1) : 1;
    rows.push({ name, setCode, finish, quantity });
  }
  return rows;
}

export default function AccountShelf() {
  const [showNeonSql, setShowNeonSql] = useState(false);
  const [proxyEnabled, setProxyEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PROXY_ENABLED_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [importHistory, setImportHistory] = useState<ImportHistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(IMPORT_HISTORY_KEY);
      return raw ? (JSON.parse(raw) as ImportHistoryEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [inventorySummary, setInventorySummary] = useState<InventoryCardSummary[]>(() => {
    try {
      const raw = localStorage.getItem(INVENTORY_SUMMARY_KEY);
      return raw ? (JSON.parse(raw) as InventoryCardSummary[]) : [];
    } catch {
      return [];
    }
  });
  const [pendingDuplicate, setPendingDuplicate] = useState<PendingDuplicate | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [copiedCarePackage, setCopiedCarePackage] = useState<boolean>(false);
  const [seedTheme, setSeedTheme] = useState<SurplusSeedTheme>("auto");
  const [generatedDecks, setGeneratedDecks] = useState<UnifiedBattleBoxDeck[]>(() =>
    loadGeneratedBattleBoxDecks()
  );
  const [isGeneratingBox, setIsGeneratingBox] = useState<boolean>(false);
  const [generationNote, setGenerationNote] = useState<string>("");

  const handleGenerateBattleBox = async () => {
    if (inventorySummary.length === 0 || isGeneratingBox) return;
    setIsGeneratingBox(true);
    setGenerationNote("");
    try {
      const result = await synthesizeBattleBoxWithGroqFallback(inventorySummary, seedTheme);
      if (result.decks.length > 0) {
        const existing = loadGeneratedBattleBoxDecks();
        const byId = new Map<string, UnifiedBattleBoxDeck>();
        for (const d of result.decks) byId.set(d.id, d);
        for (const d of existing) {
          if (!byId.has(d.id)) byId.set(d.id, d);
        }
        saveGeneratedBattleBoxDecks(Array.from(byId.values()));
        setGeneratedDecks(result.decks);
        setGenerationNote(
          result.source === "api"
            ? "Synthesized via Groq AI (/api/battle-box/synthesize) and saved to localStorage."
            : result.fallbackReason ?? "Synthesized locally via Surplus-First Method A and saved to localStorage."
        );
      } else {
        setGenerationNote("Could not build a 60-card Battle Box from the current shelf inventory.");
      }
    } finally {
      setIsGeneratingBox(false);
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(PROXY_ENABLED_KEY, String(proxyEnabled));
    } catch {
      // ignore storage errors
    }
  }, [proxyEnabled]);

  const applyImport = (
    rows: InventoryCardSummary[],
    fileHash: string,
    fileName: string,
    mode: "new" | "merge" | "replace"
  ) => {
    let nextSummary: InventoryCardSummary[];
    if (mode === "replace") {
      nextSummary = rows;
    } else {
      const map = new Map<string, InventoryCardSummary>();
      for (const item of inventorySummary) {
        const key = `${item.name}::${item.setCode}::${item.finish}`;
        map.set(key, { ...item });
      }
      for (const item of rows) {
        const key = `${item.name}::${item.setCode}::${item.finish}`;
        const existing = map.get(key);
        if (existing) {
          existing.quantity += item.quantity;
        } else {
          map.set(key, { ...item });
        }
      }
      nextSummary = Array.from(map.values());
    }

    const entry: ImportHistoryEntry = {
      fileHash,
      fileName,
      rowCount: rows.length,
      importedAt: new Date().toISOString(),
      mode,
    };
    const nextHistory = [entry, ...importHistory.filter((h) => h.fileHash !== fileHash)];

    setInventorySummary(nextSummary);
    setImportHistory(nextHistory);
    localStorage.setItem(INVENTORY_SUMMARY_KEY, JSON.stringify(nextSummary));
    localStorage.setItem(IMPORT_HISTORY_KEY, JSON.stringify(nextHistory));
    setPendingDuplicate(null);
    setStatusMessage(`Imported ${rows.length} rows from "${fileName}" (${mode}).`);
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMessage("");
    const buffer = await file.arrayBuffer();
    const fileHash = await sha256Hex(buffer);
    const text = new TextDecoder().decode(buffer);
    const rows = parseCsvRows(text);

    const existing = importHistory.find((h) => h.fileHash === fileHash);
    if (existing) {
      setPendingDuplicate({
        fileHash,
        fileName: file.name,
        rowCount: rows.length,
        rows,
        previous: existing,
      });
    } else {
      applyImport(rows, fileHash, file.name, "new");
    }
    e.target.value = "";
  };

  const handleExportBackup = () => {
    const payload: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("mtgtracker-")) {
        const val = localStorage.getItem(key);
        if (val !== null) payload[key] = val;
      }
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mtgtracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage("Exported localStorage backup JSON.");
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Record<string, string>;
      Object.entries(parsed).forEach(([key, value]) => {
        if (key.startsWith("mtgtracker-") && typeof value === "string") {
          localStorage.setItem(key, value);
        }
      });
      setProxyEnabled(localStorage.getItem(PROXY_ENABLED_KEY) === "true");
      const rawHist = localStorage.getItem(IMPORT_HISTORY_KEY);
      setImportHistory(rawHist ? (JSON.parse(rawHist) as ImportHistoryEntry[]) : []);
      const rawInv = localStorage.getItem(INVENTORY_SUMMARY_KEY);
      setInventorySummary(rawInv ? (JSON.parse(rawInv) as InventoryCardSummary[]) : []);
      setStatusMessage(`Restored backup from "${file.name}".`);
    } catch {
      setStatusMessage("Invalid backup JSON file.");
    }
    e.target.value = "";
  };

  const totalCards = inventorySummary.reduce((sum, item) => sum + item.quantity, 0);

  const ownedMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of inventorySummary) {
      const key = String(row?.name ?? "").trim().toLowerCase();
      if (!key) continue;
      const qty = Math.max(1, Number(row?.quantity ?? 1) || 1);
      map.set(key, (map.get(key) ?? 0) + qty);
    }
    return map;
  }, [inventorySummary]);

  const surplusDuplicates = useMemo(() => {
    const totals = new Map<string, { name: string; quantity: number }>();
    for (const row of inventorySummary) {
      const trimmed = String(row?.name ?? "").trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      const qty = Math.max(1, Number(row?.quantity ?? 1) || 1);
      const existing = totals.get(key);
      if (existing) {
        existing.quantity += qty;
      } else {
        totals.set(key, { name: trimmed, quantity: qty });
      }
    }
    return Array.from(totals.values())
      .filter((item) => item.quantity > 4)
      .map((item) => ({ name: item.name, surplus: item.quantity - 4, total: item.quantity }))
      .sort((a, b) => b.surplus - a.surplus || a.name.localeCompare(b.name));
  }, [inventorySummary]);

  const surplusCopyCount = useMemo(
    () => surplusDuplicates.reduce((sum, item) => sum + item.surplus, 0),
    [surplusDuplicates]
  );

  const topBattleBoxMatches = useMemo(() => {
    if (ownedMap.size === 0) return [];
    const catalog = buildUnifiedBattleBox(null).defaultAll;
    return catalog
      .map((deck) => {
        const match = computeOwnedDeckCount(deck.cards, ownedMap);
        return {
          deck,
          owned: match?.owned ?? 0,
          total: match?.total ?? deck.totalCards,
        };
      })
      .filter((item) => item.owned > 0)
      .sort((a, b) => b.owned - a.owned || a.deck.title.localeCompare(b.deck.title))
      .slice(0, 5);
  }, [ownedMap]);

  const handleCopyCarePackage = async () => {
    if (surplusDuplicates.length === 0) return;
    const text = surplusDuplicates
      .map((item) => `${item.surplus} ${item.name}`)
      .join("\n");
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedCarePackage(true);
      setTimeout(() => setCopiedCarePackage(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
      <header className="border-b border-border pb-4">
        <h1 className="text-2xl font-bold tracking-tight">My Shelf &amp; Account</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your local shelf, CSV inventory imports, proxy tools, and JSON backups.
        </p>
      </header>

      {statusMessage && (
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
          {statusMessage}
        </div>
      )}

      {/* 1. Account Mode Indicator */}
      <section className="rounded-lg border border-border bg-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Account Mode</h2>
            <p className="text-sm text-muted-foreground">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 mr-2" />
              Local Shelf active now &middot; Neon Postgres Sync ready when{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">DATABASE_URL</code> is connected
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNeonSql((v) => !v)}
            className="rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
          >
            {showNeonSql ? "Hide Neon Setup SQL" : "Neon Setup SQL"}
          </button>
        </div>

        {showNeonSql && (
          <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs leading-relaxed">
            {NEON_SQL_PREVIEW}
          </pre>
        )}
      </section>

      {/* 2. CSV Inventory Importer with SHA-256 Duplicate File Detection */}
      <section className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">CSV Inventory Importer</h2>
            <p className="text-sm text-muted-foreground">
              SHA-256 duplicate file detection &middot; {inventorySummary.length} unique entries ({totalCards} total cards)
            </p>
          </div>
          <label className="cursor-pointer rounded-md bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground hover:opacity-90">
            Upload .csv
            <input type="file" accept=".csv,text/csv" onChange={handleCsvUpload} className="hidden" />
          </label>
        </div>

        {pendingDuplicate && (
          <div className="rounded-md border border-amber-500/50 bg-amber-500/10 p-4 space-y-3">
            <div className="text-sm">
              <p className="font-semibold">Duplicate CSV detected</p>
              <p className="text-muted-foreground mt-0.5">
                &ldquo;{pendingDuplicate.fileName}&rdquo; ({pendingDuplicate.rowCount} rows, SHA-256{" "}
                <code>{pendingDuplicate.fileHash.slice(0, 12)}...</code>) was already imported on{" "}
                {new Date(pendingDuplicate.previous.importedAt).toLocaleString()}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingDuplicate(null);
                  setStatusMessage(`Skipped duplicate file "${pendingDuplicate.fileName}".`);
                }}
                className="rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted"
              >
                Skip Duplicate
              </button>
              <button
                type="button"
                onClick={() =>
                  applyImport(
                    pendingDuplicate.rows,
                    pendingDuplicate.fileHash,
                    pendingDuplicate.fileName,
                    "merge"
                  )
                }
                className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
              >
                Merge Quantities
              </button>
              <button
                type="button"
                onClick={() =>
                  applyImport(
                    pendingDuplicate.rows,
                    pendingDuplicate.fileHash,
                    pendingDuplicate.fileName,
                    "replace"
                  )
                }
                className="rounded-md bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground hover:opacity-90"
              >
                Replace Previous Import
              </button>
            </div>
          </div>
        )}

        {importHistory.length > 0 && (
          <div className="text-xs text-muted-foreground space-y-1">
            <p className="font-medium text-foreground">Recent Imports</p>
            {importHistory.slice(0, 5).map((item) => (
              <div key={item.fileHash} className="flex items-center justify-between border-t border-border/50 pt-1">
                <span>
                  {item.fileName} ({item.rowCount} rows &middot; {item.mode})
                </span>
                <code>{item.fileHash.slice(0, 10)}</code>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Free Battle Box Detector & Shelf Stats */}
      <section className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Free Battle Box Detector &amp; Shelf Stats</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {totalCards} total copies &middot; {ownedMap.size} unique cards loaded
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyCarePackage()}
            disabled={surplusDuplicates.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-primary bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
          >
            {copiedCarePackage ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Copied Clancey Care-Package!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Clancey Care-Package ({surplusCopyCount} surplus &gt;4x)
              </>
            )}
          </button>
        </div>

        {ownedMap.size === 0 ? (
          <p className="text-xs text-muted-foreground">
            Upload a CSV above to detect which Battle Box decks you can build from your shelf and find surplus &gt;4x duplicates.
          </p>
        ) : topBattleBoxMatches.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No Battle Box card matches found in your loaded shelf yet.
          </p>
        ) : (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Top Battle Box Matches
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {topBattleBoxMatches.map(({ deck, owned, total }) => (
                <Link
                  key={deck.id}
                  href={`/battle-box/${deck.id}`}
                  className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-xs hover:border-primary"
                >
                  <span className="font-semibold truncate pr-2">{deck.title}</span>
                  <span className="shrink-0 font-mono font-bold text-emerald-700 dark:text-emerald-300">
                    Owned {owned}/{total}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Auto-Build 60-Card Battle Box From Surplus */}
      <section className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Auto-Build 60-Card Battle Box From Surplus</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Synthesize a 60-card Battle Box deck from your shelf inventory and save it to localStorage.
            </p>
          </div>
          <Link
            href="/battle-box"
            className="rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
          >
            Open /battle-box &rarr;
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium">
            <span className="text-muted-foreground">Theme:</span>
            <select
              value={seedTheme}
              onChange={(e) => setSeedTheme(e.target.value as SurplusSeedTheme)}
              className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs"
            >
              <option value="auto">Auto-Detect Best Surplus</option>
              <option value="two-color-synergy">2-Color Synergy</option>
              <option value="mono-color-swarm">Mono-Color Swarm</option>
              <option value="cross-era-jank">Old-School / Cross-Era Jank</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => void handleGenerateBattleBox()}
            disabled={inventorySummary.length === 0 || isGeneratingBox}
            className="rounded-md bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {isGeneratingBox ? "Generating..." : "Generate 60-Card Battle Box"}
          </button>
        </div>

        {generationNote && (
          <p className="text-xs text-muted-foreground">{generationNote}</p>
        )}

        {generatedDecks.length > 0 && (
          <div className="rounded-md border border-border bg-background p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">{generatedDecks[0].title}</h3>
                <p className="text-xs text-muted-foreground">
                  {generatedDecks[0].subtitle} &middot; {generatedDecks[0].nonlandCount} spells /{" "}
                  {generatedDecks[0].landCount} lands ({generatedDecks[0].totalCards} total)
                </p>
              </div>
              <Link
                href={`/battle-box/${generatedDecks[0].id}`}
                className="text-xs font-medium text-primary hover:underline"
              >
                View Deck &rarr;
              </Link>
            </div>

            {generatedDecks[0].engines.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Makes It Hum (3 Engines)
                </p>
                <ul className="space-y-1 text-xs">
                  {generatedDecks[0].engines.slice(0, 3).map((engine) => (
                    <li key={engine.card} className="rounded border border-border/60 px-2.5 py-1.5">
                      <span className="font-semibold">{engine.card}:</span>{" "}
                      <span className="text-muted-foreground">{engine.reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                60-Card Decklist
              </p>
              <div className="grid gap-1 sm:grid-cols-2 text-xs">
                {generatedDecks[0].cards.map((card) => (
                  <div key={`${card.role}-${card.name}`} className="flex justify-between gap-2">
                    <span className="truncate">{card.quantity}x {card.name}</span>
                    <span className="text-muted-foreground shrink-0">{card.role}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 3. Minimalist Proxy Tools Toggle (OFF by default) */}
      <section className="rounded-lg border border-border bg-card p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Proxy Tools</h2>
          <p className="text-sm text-muted-foreground">
            Show minimalist proxy printing and deck-testing helpers (OFF by default).
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={proxyEnabled}
          onClick={() => setProxyEnabled((prev) => !prev)}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
            proxyEnabled
              ? "bg-emerald-600 text-white"
              : "border border-border bg-muted text-muted-foreground"
          }`}
        >
          {proxyEnabled ? "ON" : "OFF"}
        </button>
      </section>

      {/* 4. 1-Click Export / Import localStorage Backup JSON */}
      <section className="rounded-lg border border-border bg-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">LocalStorage Backup</h2>
          <p className="text-sm text-muted-foreground">
            1-click export or restore all <code className="text-xs">mtgtracker-*</code> local data as JSON.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportBackup}
            className="rounded-md border border-border px-3.5 py-2 text-xs font-medium hover:bg-muted"
          >
            Export Backup JSON
          </button>
          <label className="cursor-pointer rounded-md border border-border px-3.5 py-2 text-xs font-medium hover:bg-muted">
            Import Backup JSON
            <input type="file" accept=".json,application/json" onChange={handleImportBackup} className="hidden" />
          </label>
        </div>
      </section>
    </div>
  );
}
