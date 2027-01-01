import React, { useEffect, useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Link } from "wouter";
import { SupabaseWorkspaceBackup } from "@/components/SupabaseWorkspaceBackup";
import { PodDuplicateSharing } from "@/components/PodDuplicateSharing";
import { ShelfDeckPlanner } from "@/components/ShelfDeckPlanner";
import { ShelfSetCoverage } from "@/components/ShelfSetCoverage";
import { ShelfOwnedPrecons } from "@/components/ShelfOwnedPrecons";
import { ShelfCurrentDecks } from "@/components/ShelfCurrentDecks";
import { ShelfMoverHighlights } from "@/components/ShelfMoverHighlights";
import ShelfMyBuilds from "@/components/ShelfMyBuilds";
import { ShelfAchievements } from "@/components/ShelfAchievements";
import { Breadcrumbs } from "@/components/Breadcrumbs";

function ShelfSkipTheBoxTracker() {
  const KEY = "mtgtracker-box-saved";
  const [saved, setSaved] = useState<number>(() => {
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(KEY) : null;
      const n = raw ? Number(raw) : 0;
      return Number.isFinite(n) && n >= 0 ? n : 0;
    } catch {
      return 0;
    }
  });
  const addBox = () => {
    setSaved((prev) => {
      const next = prev + 140;
      try { localStorage.setItem(KEY, String(next)); } catch { /* ignore */ }
      return next;
    });
  };
  return (
    <section className="rounded-xl border border-primary/40 bg-primary/5 p-5" aria-labelledby="skip-box-heading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="skip-box-heading" className="text-base font-semibold">&ldquo;Skip the Box&rdquo; Singles Savings Tracker</h2>
          <p className="mt-1 text-xs text-muted-foreground">Reinforce buying targeted singles over sealed booster boxes.</p>
        </div>
        <div className="flex items-center gap-4">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Saved</div>
            <div className="font-mono text-2xl font-black text-primary">${saved.toLocaleString()}</div>
          </div>
          <button type="button" onClick={addBox} className="min-h-10 rounded-lg border-2 border-primary bg-primary px-4 py-2 font-mono text-xs font-black uppercase tracking-wider text-primary-foreground hover:opacity-90">+ Skip a $140 Box</button>
        </div>
      </div>
    </section>
  );
}
import { usePrivateInventory } from "@/contexts/PrivateInventoryContext";
import { loadOwnedPrecons, OWNED_PRECONS_CHANGED_EVENT } from "@/lib/preconInventory";
import preconColorIdentities from "@/data/preconColorIdentities.json";
import { summarizeOwnedPreconAchievements } from "@/lib/shelfRpgStats";
import { computeOwnedDeckCount } from "@/lib/shelfInventoryMatcher";
import { buildUnifiedBattleBox } from "@/lib/unifiedBattleBox";
import type { UnifiedBattleBoxDeck } from "@/lib/unifiedBattleBox";
import {
  generateSurplusBattleBoxDecks,
  type SurplusSeedTheme,
} from "@/lib/battleBoxGenerator";
const PROXY_ENABLED_KEY = "mtgtracker-proxy-enabled";

type ShelfTab = "collection" | "decks" | "builds";
const SHELF_TABS: ShelfTab[] = ["collection", "decks", "builds"];
function readShelfTab(): ShelfTab {
  if (typeof window === "undefined") return "collection";
  const fromQuery = new URLSearchParams(window.location.search).get("tab");
  const fromHash = window.location.hash.replace(/^#/, "");
  const candidate = fromQuery ?? fromHash;
  return SHELF_TABS.includes(candidate as ShelfTab) ? (candidate as ShelfTab) : "collection";
}

export default function AccountShelf() {
  const [activeTab, setActiveTabState] = useState<ShelfTab>(() => readShelfTab());
  const setActiveTab = (tab: ShelfTab) => {
    setActiveTabState(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (tab === "collection") url.searchParams.delete("tab");
      else url.searchParams.set("tab", tab);
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  };
  useEffect(() => {
    const syncFromUrl = () => setActiveTabState(readShelfTab());
    window.addEventListener("hashchange", syncFromUrl);
    window.addEventListener("popstate", syncFromUrl);
    return () => {
      window.removeEventListener("hashchange", syncFromUrl);
      window.removeEventListener("popstate", syncFromUrl);
    };
  }, []);
  const [ownedPreconMarkers, setOwnedPreconMarkers] = useState(() => loadOwnedPrecons());
  const [proxyEnabled, setProxyEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PROXY_ENABLED_KEY) === "true";
    } catch {
      return false;
    }
  });
  const { snapshot: privateInventory } = usePrivateInventory();
  const inventorySummary = privateInventory?.cards ?? [];
  useEffect(() => {
    const refreshOwnedPrecons = () => setOwnedPreconMarkers(loadOwnedPrecons());
    window.addEventListener("storage", refreshOwnedPrecons);
    window.addEventListener(OWNED_PRECONS_CHANGED_EVENT, refreshOwnedPrecons);
    return () => {
      window.removeEventListener("storage", refreshOwnedPrecons);
      window.removeEventListener(OWNED_PRECONS_CHANGED_EVENT, refreshOwnedPrecons);
    };
  }, []);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [copiedCarePackage, setCopiedCarePackage] = useState<boolean>(false);
  const [seedTheme, setSeedTheme] = useState<SurplusSeedTheme>("auto");
  const [generatedDecks, setGeneratedDecks] = useState<UnifiedBattleBoxDeck[]>([]);
  const [isGeneratingBox, setIsGeneratingBox] = useState<boolean>(false);
  const [generationNote, setGenerationNote] = useState<string>("");
  const [planUnmatched, setPlanUnmatched] = useState<Array<{ name: string; quantity: number }>>([]);
  const handleGenerateBattleBox = async () => {
    if (inventorySummary.length === 0 || isGeneratingBox) return;
    setIsGeneratingBox(true);
    setGenerationNote("");
    try {
      const decks = generateSurplusBattleBoxDecks(inventorySummary, seedTheme);
      if (decks.length > 0) {
        setGeneratedDecks(decks);
        setGenerationNote("Built locally in this page session. Your inventory was not sent to the app API or saved as a deck.");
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

  const handleExportBackup = () => {
    const payload: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("mtgtracker-") && !["mtgtracker-inventory-summary", "mtgtracker-import-history", "mtgtracker-generated-battle-boxes"].includes(key)) {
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
        if (key.startsWith("mtgtracker-") && !["mtgtracker-inventory-summary", "mtgtracker-import-history", "mtgtracker-generated-battle-boxes"].includes(key) && typeof value === "string") {
          localStorage.setItem(key, value);
        }
      });
      setProxyEnabled(localStorage.getItem(PROXY_ENABLED_KEY) === "true");
      setStatusMessage(`Restored backup from "${file.name}".`);
    } catch {
      setStatusMessage("Invalid backup JSON file.");
    }
    e.target.value = "";
  };

  const totalCards = inventorySummary.reduce((sum, item) => sum + item.quantity, 0);
  const physicalCopies = inventorySummary.reduce((sum, item) => sum + (item.proxy ? 0 : Math.max(0, Number(item.quantity) || 0)), 0);
  const preconAchievements = useMemo(() => summarizeOwnedPreconAchievements(ownedPreconMarkers, preconColorIdentities.records), [ownedPreconMarkers]);

  const ownedMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of inventorySummary) {
      if (row.proxy) continue;
      const key = String(row?.name ?? "").trim().toLowerCase();
      if (!key) continue;
      const qty = Math.max(0, Number(row?.quantity ?? 0) || 0);
      if (!qty) continue;
      map.set(key, (map.get(key) ?? 0) + qty);
    }
    return map;
  }, [inventorySummary]);
  const collectionStats = privateInventory ? { totalCopies: physicalCopies, uniqueNames: ownedMap.size } : null;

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

  const duplicateCards = useMemo(() => {
    const totals = new Map<string, { name: string; copies: number; tradeCopies: number }>();
    for (const card of inventorySummary) {
      const name = String(card.name ?? '').trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const row = totals.get(key) ?? { name, copies: 0, tradeCopies: 0 };
      row.copies += Math.max(0, Number(card.quantity) || 0);
      row.tradeCopies += Math.min(Math.max(0, Number(card.quantity) || 0), Math.max(0, Number(card.tradeQuantity) || 0));
      totals.set(key, row);
    }
    return Array.from(totals.values()).filter((row) => row.copies > 1)
      .sort((a, b) => b.copies - a.copies || a.name.localeCompare(b.name)).slice(0, 12);
  }, [inventorySummary]);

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
          unmatched: Math.max(0, (match?.total ?? deck.totalCards) - (match?.owned ?? 0)),
          percent: match?.total ? Math.round((match.owned / match.total) * 100) : 0,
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
        <Breadcrumbs items={[{ label: 'My Shelf' }]} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold tracking-tight">My Shelf &amp; Account</h1>
          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-wider ${privateInventory ? 'border-emerald-600/60 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300' : 'border-border bg-muted/50 text-muted-foreground'}`}>
            {privateInventory ? 'SYNCED' : 'LOCAL ONLY'}
          </span>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Private account inventory, owned coverage, scan-unmatched cards, and pod/deck tools.
        </p>
      </header>

      {statusMessage && (
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
          {statusMessage}
        </div>
      )}

      <div role="tablist" aria-label="My Shelf sections" className="grid grid-cols-1 gap-2 rounded-xl border border-border bg-muted/50 p-2 sm:grid-cols-3">
        <button type="button" role="tab" aria-selected={activeTab === "collection"} onClick={() => setActiveTab("collection")} className={`min-h-12 rounded-lg px-4 text-sm font-bold transition-colors ${activeTab === "collection" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:bg-card/70"}`}>Collection &amp; precons</button>
        <button type="button" role="tab" aria-selected={activeTab === "decks"} onClick={() => setActiveTab("decks")} className={`min-h-12 rounded-lg px-4 text-sm font-bold transition-colors ${activeTab === "decks" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:bg-card/70"}`}>Current decks &amp; profile</button>
        <button type="button" role="tab" aria-selected={activeTab === "builds"} onClick={() => setActiveTab("builds")} className={`min-h-12 rounded-lg px-4 text-sm font-bold transition-colors ${activeTab === "builds" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:bg-card/70"}`}>My Builds · local</button>
      </div>

      {activeTab === "builds" ? <ShelfMyBuilds /> : activeTab === "decks" ? <ShelfCurrentDecks collectionStats={collectionStats} preconAchievements={preconAchievements} ownedMap={privateInventory ? ownedMap : null} /> : <>
      <nav aria-label="Shelf tools" className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h2 className="text-base font-semibold">Plan, collect &amp; trade</h2>
        <p className="text-xs leading-5 text-muted-foreground">Your signed-in shelf stays private. Collection and Dupe-Decks use separate browser-local data; they do not automatically contain your shelf scans.</p>
        <div className="grid gap-2 sm:grid-cols-3">
          <a href="#deck-coordination" className="inline-flex min-h-10 items-center justify-center border border-primary bg-primary/10 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground">Compare two decks</a>
          <a href="#friend-duplicates" className="inline-flex min-h-10 items-center justify-center border border-border bg-background px-3 py-2 text-xs font-semibold hover:border-primary">Friend duplicates &amp; sharing</a>
          <Link href="/trade-pod" className="inline-flex min-h-10 items-center justify-center border border-border bg-background px-3 py-2 text-xs font-semibold hover:border-primary">Pod trade desk</Link>
          <Link href="/dupe-decks" className="inline-flex min-h-10 items-center justify-center border border-border bg-background px-3 py-2 text-xs font-semibold hover:border-primary">Dupe-Decks builder</Link>
          <Link href="/collection" className="inline-flex min-h-10 items-center justify-center border border-border bg-background px-3 py-2 text-xs font-semibold hover:border-primary">Local collection</Link>
          <Link href="/collection/sets" className="inline-flex min-h-10 items-center justify-center border border-border bg-background px-3 py-2 text-xs font-semibold hover:border-primary">Set checklists</Link>
          <Link href="/precons" className="inline-flex min-h-10 items-center justify-center border border-border bg-background px-3 py-2 text-xs font-semibold hover:border-primary">Owned precon checklist</Link>
          <Link href="/movers#precon-upgrade-ledger" className="inline-flex min-h-10 items-center justify-center border border-border bg-background px-3 py-2 text-xs font-semibold hover:border-primary">Movers &amp; precon ledger</Link>
        </div>
      </nav>

      <SupabaseWorkspaceBackup mode="shelf" />
      <ShelfOwnedPrecons ownedPrecons={ownedPreconMarkers} />
      <ShelfAchievements marduUnits={preconAchievements.mardu} abzanUnits={preconAchievements.abzan} />
      <ShelfSkipTheBoxTracker />
      <ShelfMoverHighlights inventory={privateInventory ? inventorySummary : null} />

      <ShelfDeckPlanner ownedMap={privateInventory ? ownedMap : null} onUnmatchedChange={setPlanUnmatched} />
      <PodDuplicateSharing refreshKey={privateInventory} unmatchedCards={planUnmatched} />
      <ShelfSetCoverage snapshot={privateInventory} />

      {/* Free Battle Box Detector & Shelf Stats */}
      <section className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Free Battle Box Detector &amp; Shelf Stats</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {privateInventory ? `${totalCards.toLocaleString()} total copies · ${ownedMap.size.toLocaleString()} unique card names` : "Sign in and import to view private inventory counts"}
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
            Sign in to the private inventory above and complete an import to detect Battle Box coverage and personal duplicates. Inventory stays account-scoped.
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
              {topBattleBoxMatches.map(({ deck, owned, total, unmatched, percent }) => (
                <Link
                  key={deck.id}
                  href={`/battle-box/${deck.id}`}
                  className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-xs hover:border-primary"
                >
                  <span className="font-semibold truncate pr-2">{deck.title}</span>
                  <span className="shrink-0 text-right font-mono font-bold text-emerald-700 dark:text-emerald-300">
                    <span className="block">{percent}% · {owned}/{total} owned</span>
                    <span className="block text-[10px] font-normal text-muted-foreground">{unmatched} unmatched · unknown</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-border bg-card p-5 space-y-3" aria-labelledby="private-duplicates-heading">
        <div>
          <h2 id="private-duplicates-heading" className="text-base font-semibold">Duplicates in your private inventory</h2>
          <p className="mt-1 text-xs text-muted-foreground">Names and copy counts below are shown only inside your signed-in private inventory view.</p>
        </div>
        {!privateInventory ? (
          <p className="text-xs text-muted-foreground">Ownership is unknown until you sign in and complete a private import.</p>
        ) : duplicateCards.length === 0 ? (
          <p className="text-xs text-muted-foreground">No card names have more than one copy in the loaded snapshot.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {duplicateCards.map((item) => (
              <li key={item.name.toLowerCase()} className="flex items-center justify-between gap-3 border border-border bg-background px-3 py-2 text-xs">
                <span className="truncate font-semibold">{item.name}</span>
                <span className="shrink-0 font-mono text-muted-foreground">{item.copies} copies · {item.tradeCopies} marked tradeable</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Auto-Build 60-Card Battle Box From Surplus */}
      <section className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Auto-Build 60-Card Battle Box From Surplus</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Preview a 60-card Battle Box deck from your private shelf. This calculation stays in this page session.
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
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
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
              <span className="text-xs text-muted-foreground">Private preview</span>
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
            Export or restore local app settings as JSON. Private inventory and inventory-derived decklists are excluded.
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
      </>}
    </div>
  );
}
