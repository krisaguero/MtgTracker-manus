import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import "./battleBoxPrint.css";
import {
  ArrowDownToLine,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  FileUp,
  FolderOpen,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Swords,
  Upload,
  X,
} from "lucide-react";
import {
  loadOwnedCollection,
  parseManaBoxImport,
  type OwnedCard,
} from "@/lib/manaboxParser";
import {
  formatSelectedProxyPrintList,
  loadProxyPrintSupportEnabled,
  proxyPrintQuantity,
  saveProxyPrintSupportEnabled,
} from "@/lib/proxyPrint";
import {
  battleBoxPullListCsv,
  createBattleBoxPullList,
  getRetroBattleBoxStats,
  mergeBattleBoxInventorySnapshots,
  retroBattleBoxDecks,
} from "@/lib/retroBattleBox";
import { loadDeckGallery, type DeckGalleryPayload } from "@/lib/deckGallery";
import { PERIOD_BATTLE_BOXES, type MtgColor } from "@/data/periodBattleBoxes";
import {
  buildUnifiedBattleBox,
  COLOR_FILTERS,
  PLAYSTYLE_FILTERS,
  toRetroBattleBoxDeck,
  unifiedDeckListText,
  type PlaystyleFilter,
  type UnifiedBattleBoxDeck,
} from "@/lib/unifiedBattleBox";
import BattleBoxDeckCard from "@/components/BattleBoxDeckCard";
import { DeckPlaytestWidgets } from "@/components/DeckPlaytestWidgets";
import { BattleBoxPrintKit } from "@/components/BattleBoxPrintKit";
import { TabletopScoreboard, loadClanceyLog, saveClanceyLog, type ClanceyLogState } from "@/components/TabletopScoreboard";
import BattleBoxPublicRelease from "@/components/BattleBoxPublicRelease";

const cardSearch = (name: string) =>
  `https://scryfall.com/search?q=${encodeURIComponent(`!"${name}"`)}`;

type InventoryState = { cards: OwnedCard[]; loaded: boolean; source: string };
type SourceTab = "all" | "retro-core" | "period-box" | "deckbox-archive" | "generated-surplus";

function downloadFile(content: string, filename: string, type = "text/plain") {
  const blob = new Blob([content], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function loadPullState(deckId: string): Record<string, boolean> {
  if (typeof window === "undefined" || !deckId) return {};
  try {
    const raw = window.localStorage.getItem(`mtgtracker-pull-${deckId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function savePullState(deckId: string, state: Record<string, boolean>): void {
  if (typeof window === "undefined" || !deckId) return;
  try {
    window.localStorage.setItem(
      `mtgtracker-pull-${deckId}`,
      JSON.stringify(state)
    );
  } catch {
    // ignore storage errors
  }
}

export default function RetroBattleBox() {
  const [galleryPayload, setGalleryPayload] =
    useState<DeckGalleryPayload | null>(null);
  const [sourceTab, setSourceTab] = useState<SourceTab>("all");
  const [selectedBoxId, setSelectedBoxId] = useState<string>("all");
  const [includeOther60, setIncludeOther60] = useState<boolean>(false);
  const [selectedPlaystyles, setSelectedPlaystyles] = useState<
    PlaystyleFilter[]
  >([]);
  const [selectedColors, setSelectedColors] = useState<MtgColor[]>([]);
  const [query, setQuery] = useState("");
  const [dealtPodIds, setDealtPodIds] = useState<string[] | null>(null);
const [onlyUnplayedByClancey, setOnlyUnplayedByClancey] = useState(false);
const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
const [copiedPodLink, setCopiedPodLink] = useState(false);
const [clanceyLog, setClanceyLog] = useState<ClanceyLogState>(() => loadClanceyLog());

  const [selectedDeckId, setSelectedDeckId] = useState<string>(
    retroBattleBoxDecks[0]?.id ?? ""
  );
  const [showPullSheet, setShowPullSheet] = useState(false);
  const [showRareSeasoning, setShowRareSeasoning] = useState(false);
  const [showRpgSupercharge, setShowRpgSupercharge] = useState(false);
  const [checkedCards, setCheckedCards] = useState<Record<string, boolean>>({});
  const [copiedRemoteKit, setCopiedRemoteKit] = useState(false);

  const initialCollection = useMemo(() => loadOwnedCollection(), []);
  const [inventory, setInventory] = useState<InventoryState>({
    cards: initialCollection,
    loaded: initialCollection.length > 0,
    source: initialCollection.length
      ? "Saved browser collection"
      : "No inventory loaded",
  });
  const [inventoryMessage, setInventoryMessage] = useState("");
  const [mergeMode, setMergeMode] = useState<"deduplicate" | "add">(
    "deduplicate"
  );
  const [showInventoryQueue, setShowInventoryQueue] = useState(false);
  const [proxyPrintEnabled, setProxyPrintEnabled] = useState(() =>
    loadProxyPrintSupportEnabled()
  );
  const [selectedProxyNames, setSelectedProxyNames] = useState<string[]>([]);
  const [proxyPrintMessage, setProxyPrintMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    loadDeckGallery()
      .then((payload) => {
        if (active) setGalleryPayload(payload);
      })
      .catch(() => {
        // non-fatal: Retro Core and Period Boxes still render
      });
    return () => {
      active = false;
    };
  }, []);
useEffect(() => {
if (typeof window === "undefined") return;
const params = new URLSearchParams(window.location.search);
const podParam = params.get("pod");
if (!podParam) return;
const ids = podParam.split(",").map((id) => id.trim()).filter(Boolean).slice(0, 4);
if (ids.length > 0) { setDealtPodIds(ids); setSelectedDeckId(ids[0]); }
}, []);

  const unified = useMemo(
    () => buildUnifiedBattleBox(galleryPayload),
    [galleryPayload]
  );

  const activeCatalog = includeOther60
    ? unified.withOtherAll
    : unified.defaultAll;

  const totalHeroDecks = activeCatalog.length;
  const totalHeroCards = activeCatalog.reduce(
    (sum, deck) => sum + deck.totalCards,
    0
  );

  const retroStats = useMemo(() => getRetroBattleBoxStats(), []); const unplayedByClanceyCount = useMemo(() => activeCatalog.filter((d) => !clanceyLog.pilotedDeckIds.includes(d.id)).length, [activeCatalog, clanceyLog.pilotedDeckIds]);

  const filteredDecks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeCatalog.filter((deck) => {
      if (sourceTab === "retro-core" && deck.sourceGroup !== "retro-core")
        return false;
      if (sourceTab === "period-box") {
        if (deck.sourceGroup !== "period-box") return false;
        if (selectedBoxId !== "all" && deck.boxId !== selectedBoxId)
          return false;
      }
      if (
        sourceTab === "deckbox-archive" &&
        deck.sourceGroup !== "deckbox-archive") return false; if (sourceTab === "generated-surplus" && deck.sourceGroup !== "generated-surplus"
      )
        return false;

      if (
        selectedPlaystyles.length > 0 &&
        !selectedPlaystyles.some((p) => deck.playstyles.includes(p))
      ) {
        return false;
      }

      if (
        selectedColors.length > 0 &&
        !selectedColors.every((c) => deck.colors.includes(c))
      ) {
        return false;
      }

      if (onlyUnplayedByClancey && clanceyLog.pilotedDeckIds.includes(deck.id)) return false; if (q) { const hay = [
          deck.title,
          deck.subtitle,
          deck.summary,
          deck.archetype,
          deck.eraLabel,
          deck.sourceLabel,
          ...deck.engines.map((e) => e.card),
          ...deck.cards.map((c) => c.name),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    activeCatalog,
    sourceTab,
    selectedBoxId,
    selectedPlaystyles,
    selectedColors, query, onlyUnplayedByClancey, clanceyLog.pilotedDeckIds ]);

  const visibleDecks = useMemo(() => {
    if (!dealtPodIds) return filteredDecks;
    const byId = new Map(activeCatalog.map((d) => [d.id, d]));
    return dealtPodIds
      .map((id) => byId.get(id))
      .filter((d): d is UnifiedBattleBoxDeck => Boolean(d));
  }, [dealtPodIds, filteredDecks, activeCatalog]);

  const podBalancer = useMemo(() => {
    if (!dealtPodIds || visibleDecks.length !== 4) return null;
    const archetypes = Array.from(
      new Set(
        visibleDecks.flatMap((d) =>
          d.playstyles.length > 0 ? d.playstyles : [d.archetype]
        )
      )
    );
    const wubrg: MtgColor[] = ["W", "U", "B", "R", "G"];
    const coveredColors = new Set<MtgColor>();
    for (const deck of visibleDecks) {
      for (const c of deck.colors) {
        if (wubrg.includes(c)) coveredColors.add(c);
      }
    }
    const colorCount = coveredColors.size;
    const archetypeCount = archetypes.length;
    const score = Math.min(
      100,
      Math.round((colorCount / 5) * 55 + (Math.min(archetypeCount, 4) / 4) * 45)
    );
    const rating =
      score >= 85 ? "Balanced Pod" : score >= 65 ? "Good Mix" : "Skewed Pod";
    return {
      score,
      rating,
      archetypes,
      coveredColors: Array.from(coveredColors),
      wubrg,
    };
  }, [dealtPodIds, visibleDecks]);

  const activePeriodBox = useMemo(() => {
    if (sourceTab !== "period-box" || selectedBoxId === "all") return null;
    return PERIOD_BATTLE_BOXES.find((b) => b.id === selectedBoxId) ?? null;
  }, [sourceTab, selectedBoxId]);

  const selectedDeck = useMemo(
    () =>
      activeCatalog.find((d) => d.id === selectedDeckId) ??
      visibleDecks[0] ??
      activeCatalog[0] ??
      null,
    [activeCatalog, selectedDeckId, visibleDecks]
  );

  useEffect(() => {
    if (selectedDeck?.id) {
      setCheckedCards(loadPullState(selectedDeck.id));
    }
  }, [selectedDeck?.id]);

  const retroPullDecks = useMemo(
    () => activeCatalog.map(toRetroBattleBoxDeck),
    [activeCatalog]
  );
  const pullList = useMemo(
    () => createBattleBoxPullList(retroPullDecks, inventory.cards),
    [retroPullDecks, inventory.cards]
  );
  const proxyPrintCandidates = proxyPrintEnabled
    ? pullList.filter((item) => proxyPrintQuantity(item, inventory.loaded) > 0)
    : [];
  const selectedProxyPrintList = formatSelectedProxyPrintList(
    proxyPrintCandidates,
    new Set(selectedProxyNames),
    inventory.loaded
  );
  const queuedItems = proxyPrintEnabled
    ? pullList.filter(
        (item) => item.proxyMarked > 0 || (inventory.loaded && item.shortage > 0)
      )
    : inventory.loaded
      ? pullList.filter((item) => item.shortage > 0)
      : [];

  function togglePlaystyle(style: PlaystyleFilter) {
    setDealtPodIds(null);
    setSelectedPlaystyles((prev) =>
      prev.includes(style) ? prev.filter((s) => s !== style) : [...prev, style]
    );
  }

  function toggleColor(color: MtgColor) {
    setDealtPodIds(null);
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
  }

  function dealFourDeckPod() {
    const pool = filteredDecks.length >= 4 ? filteredDecks : activeCatalog;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const pod = shuffled.slice(0, 4);
    setDealtPodIds(pod.map((d) => d.id));
    if (pod[0]) setSelectedDeckId(pod[0].id); } function handleClanceyLogChange(next: ClanceyLogState) { setClanceyLog(next); saveClanceyLog(next); } async function handleCopyPodLink() { if (!dealtPodIds || dealtPodIds.length === 0 || typeof window === "undefined") return; const url = new URL(window.location.href); url.searchParams.set("pod", dealtPodIds.join(",")); try { await navigator.clipboard?.writeText(url.toString()); } catch { /* ignore */ } setCopiedPodLink(true); setTimeout(() => setCopiedPodLink(false), 2500); }

  function handleSelectDeck(deck: UnifiedBattleBoxDeck) {
    setSelectedDeckId(deck.id);
    if (typeof document !== "undefined") {
      document
        .getElementById("zone-2-workbench")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function toggleCard(cardName: string) {
    if (!selectedDeck) return;
    setCheckedCards((prev) => {
      const next = { ...prev, [cardName]: !prev[cardName] };
      savePullState(selectedDeck.id, next);
      return next;
    });
  }

  function resetChecklist() {
    if (!selectedDeck) return;
    setCheckedCards({});
    savePullState(selectedDeck.id, {});
  }

  async function handleCopyRemoteKit() {
    if (!activePeriodBox) return;
    const deckSections = activePeriodBox.decks
      .map((deck) => {
        const cardLines = deck.cards
          .map((c) => `${c.count} ${c.name}`)
          .join("\n");
        return `=== ${deck.name} (${deck.colorIdentity} · ${deck.rpgClass}) ===\n${cardLines}`;
      })
      .join("\n\n");
    const kitText = `${activePeriodBox.title} (${activePeriodBox.drawerId})\nSets: ${activePeriodBox.sets.join(", ")}\n\n${deckSections}`;
    try {
      await navigator.clipboard?.writeText(kitText);
    } catch {
      // ignore clipboard errors
    }
    setCopiedRemoteKit(true);
    setTimeout(() => setCopiedRemoteKit(false), 2500);
  }

  async function handleInventoryFile(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const input = event.currentTarget;
    const files = Array.from(input.files || []);
    if (!files.length) return;
    try {
      const snapshots = await Promise.all(
        files.map(async (file) => ({
          file,
          cards: parseManaBoxImport(await file.text()),
        }))
      );
      const unreadable = snapshots.find((s) => !s.cards.length);
      if (unreadable) {
        setInventoryMessage(
          `No card rows could be read from ${unreadable.file.name}.`
        );
      } else {
        const merged = mergeBattleBoxInventorySnapshots(
          snapshots.map((s) => s.cards),
          mergeMode
        );
        setInventory({
          cards: merged,
          loaded: true,
          source: `Temporary import · ${files.length} file${files.length === 1 ? "" : "s"}`,
        });
        setInventoryMessage(
          `${merged.length.toLocaleString()} inventory rows matched locally.`
        );
      }
    } catch {
      setInventoryMessage(
        "Could not read that local file. Try exporting a CSV or plain text list."
      );
    } finally {
      input.value = "";
    }
  }

  function refreshSavedCollection() {
    const cards = loadOwnedCollection();
    setInventory({
      cards,
      loaded: cards.length > 0,
      source: cards.length ? "Saved browser collection" : "No inventory loaded",
    });
    setInventoryMessage(
      cards.length
        ? `Refreshed ${cards.length.toLocaleString()} locally saved inventory rows.`
        : "No collection is saved in this browser yet."
    );
  }

  function printQueue() {
    const cleanup = () =>
      document.body.classList.remove("print-battle-box-queue");
    document.body.classList.add("print-battle-box-queue");
    window.addEventListener("afterprint", cleanup, { once: true });
    window.print();
  }

  function updateProxyPrintSupport(enabled: boolean) {
    saveProxyPrintSupportEnabled(enabled);
    setProxyPrintEnabled(enabled);
    setSelectedProxyNames([]);
    setProxyPrintMessage(
      enabled
        ? "Proxy-print support is enabled in this browser."
        : "Proxy-print support is off; the ordinary order-gap queue remains available."
    );
  }

  function toggleProxyPrintCard(name: string, checked: boolean) {
    setSelectedProxyNames((current) =>
      checked
        ? current.includes(name)
          ? current
          : [...current, name]
        : current.filter((selected) => selected !== name)
    );
    setProxyPrintMessage("");
  }

  async function copySelectedProxyList() {
    if (!selectedProxyPrintList) return;
    try {
      await navigator.clipboard.writeText(selectedProxyPrintList);
      setProxyPrintMessage("Selected card names and quantities copied.");
    } catch {
      setProxyPrintMessage(
        "Clipboard access unavailable. Use Download selected list instead."
      );
    }
  }

  const fullDeckText = activeCatalog.map(unifiedDeckListText).join("\n\n");

  const spellCards =
    selectedDeck?.cards.filter((c) => c.role === "spell") ?? [];
  const landCards = selectedDeck?.cards.filter((c) => c.role === "land") ?? [];
  const pulledCards =
    selectedDeck?.cards.reduce(
      (sum, c) => sum + (checkedCards[c.name] ? c.quantity : 0),
      0
    ) ?? 0;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* HERO */}
      <header className="relative isolate overflow-hidden border-b-2 border-border bg-card">
        <img
          src="/images/decktune/hero-battle-box-obsidian-16x9-fullbleed.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-background via-background/90 to-background/10 sm:via-background/80 sm:to-transparent"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-end">
            <div>
              <p className="font-mono text-xs font-black uppercase tracking-[0.22em] text-primary">
                Unified 60-Card Casual 1v1 · {totalHeroDecks}-deck Battle Box
              </p>
              <h1 className="mt-3 max-w-4xl text-4xl font-black leading-[0.98] tracking-tight sm:text-6xl">
                2026 Unified Battle Box
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground sm:text-lg">
                {totalHeroDecks} decks · {totalHeroCards.toLocaleString()} cards
                spanning the Retro Core ({unified.retroCore.length}), Period
                Boxes ({unified.periodBoxes.length} across{" "}
                {PERIOD_BATTLE_BOXES.length} boxes), and the Deckbox &amp; Star
                Trek 60-Card Archive ({unified.deckboxArchive.length}), plus{" "}
                {unified.other60.length} optional gallery 60-card lists.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href="#deck-library"
                  className="inline-flex min-h-11 items-center gap-2 border border-primary bg-primary px-4 py-2 font-mono text-xs font-black uppercase text-primary-foreground hover:opacity-90"
                >
                  Browse {totalHeroDecks} decks{" "}
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#zone-2-workbench"
                  className="inline-flex min-h-11 items-center gap-2 border border-border bg-background px-4 py-2 font-mono text-xs font-black uppercase hover:border-primary"
                >
                  Goldfish &amp; Pull-Sheet <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#inventory-queue"
                  className="inline-flex min-h-11 items-center gap-2 border border-border bg-background px-4 py-2 font-mono text-xs font-black uppercase hover:border-primary"
                >
                  <FolderOpen className="h-4 w-4" /> Order / print queue
                </a>
                <Link
                  href="/battle-box-method"
                  className="inline-flex min-h-11 items-center gap-2 border border-border bg-background px-4 py-2 font-mono text-xs font-black uppercase hover:border-primary"
                >
                  Method <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="/gemini/MTG_Tracker_Battle_Box_Gemini_Reference.md"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 border border-border bg-background px-4 py-2 font-mono text-xs font-black uppercase hover:border-primary"
                >
                  <ExternalLink className="h-4 w-4" /> Gemini deck reference
                </a>
                <Link
                  href="/daily-gemini-ideas"
                  className="inline-flex min-h-11 items-center gap-2 border border-primary/60 bg-primary/5 px-4 py-2 font-mono text-xs font-black uppercase text-primary hover:bg-primary/10"
                >
                  <Sparkles className="h-4 w-4" /> Daily Gemini Ideas <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/classic-duel-boxes"
                  className="inline-flex min-h-11 items-center gap-2 border border-border bg-background px-4 py-2 font-mono text-xs font-black uppercase hover:border-primary"
                >
                  Classic Duel Boxes <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="border border-border bg-background/90 p-3 text-center sm:p-4">
                <strong className="block text-2xl font-black text-primary sm:text-3xl">
                  {totalHeroDecks}
                </strong>
                <span className="mt-1 block font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground sm:text-[10px]">
                  decks
                </span>
              </div>
              <div className="border border-border bg-background/90 p-3 text-center sm:p-4">
                <strong className="block text-2xl font-black text-primary sm:text-3xl">
                  {totalHeroCards.toLocaleString()}
                </strong>
                <span className="mt-1 block font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground sm:text-[10px]">
                  cards
                </span>
              </div>
              {proxyPrintEnabled && (
                <div className="col-span-2 border border-border bg-background/90 p-2.5 text-center">
                  <strong className="text-lg font-black text-primary">
                    {retroStats.proxyCopies}
                  </strong>{" "}
                  <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                    proxy copies in core
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
        </header>

      <main className="mx-auto max-w-7xl space-y-10 px-4 py-7 sm:px-8 sm:py-10">
        <BattleBoxPublicRelease />

        {/* ZONE 1: UNIFIED DECK LIBRARY */}
        <section id="deck-library" className="scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-border pb-4">
            <div>
              <p className="font-mono text-xs font-black uppercase tracking-widest text-primary">
                Zone 1 · Unified Battle Box Grid
              </p>
              <h2 className="mt-2 text-3xl font-black">
                {totalHeroDecks} decks · {totalHeroCards.toLocaleString()} cards
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    fullDeckText,
                    `unified-battle-box-${totalHeroDecks}-decks.txt`
                  )
                }
                className="inline-flex min-h-10 items-center gap-2 border border-border bg-card px-3 py-2 font-mono text-[10px] font-black uppercase hover:border-primary"
              >
                <Download className="h-4 w-4" /> Download all ({totalHeroDecks})
              </button>
            </div>
          </div>

          {/* Row 1: Source Tabs + Include Other 60-Card Toggle */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex flex-wrap gap-2"
              role="tablist"
              aria-label="Battle Box Sources"
            >
              {[
                {
                  id: "all" as const,
                  label: `All (${totalHeroDecks})`,
                },
                {
                  id: "retro-core" as const,
                  label: `Retro Core (${unified.retroCore.length})`,
                },
                {
                  id: "period-box" as const,
                  label: `Period Boxes (${unified.periodBoxes.length})`,
                },
                {
                  id: "deckbox-archive" as const,
                  label: `Deckbox & Star Trek (${unified.deckboxArchive.length})`,
                },
              ...(unified.generatedSurplus.length > 0 ? [{ id: "generated-surplus" as const, label: `Surplus Forge (${unified.generatedSurplus.length})` }] : [])].map((tab) => {
                const active = sourceTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSourceTab(tab.id);
                      setDealtPodIds(null);
                    }}
                    className={`min-h-10 border px-3 py-1.5 font-mono text-xs font-black uppercase tracking-wider transition-colors ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-foreground hover:border-primary"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 border border-border bg-card px-3 py-1.5 font-mono text-[11px] font-black uppercase">
              <input
                type="checkbox"
                checked={includeOther60}
                onChange={(e) => {
                  setIncludeOther60(e.target.checked);
                  setDealtPodIds(null);
                }}
                className="h-4 w-4 accent-primary"
              />
              Include Other 60-Card ({unified.other60.length})
            </label>
          </div>

          {/* 7 Period Box Sub-Pills when Period Boxes tab is active */}
          {sourceTab === "period-box" && (
            <div className="mt-3 flex flex-wrap gap-2 border border-border bg-card p-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedBoxId("all");
                  setDealtPodIds(null);
                }}
                className={`border px-2.5 py-1 font-mono text-[10px] font-black uppercase ${
                  selectedBoxId === "all"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background hover:border-primary"
                }`}
              >
                All 7 Boxes ({unified.periodBoxes.length})
              </button>
              {[...PERIOD_BATTLE_BOXES].reverse().map((box) => {
                const active = selectedBoxId === box.id;
                return (
                  <button
                    key={box.id}
                    type="button"
                    onClick={() => {
                      setSelectedBoxId(box.id);
                      setDealtPodIds(null);
                      if (box.decks[0]) setSelectedDeckId(box.decks[0].id);
                    }}
                    className={`border px-2.5 py-1 font-mono text-[10px] font-black uppercase ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background hover:border-primary"
                    }`}
                  >
                    {box.drawerId} · {box.sets.join("/")} ({box.decks.length})
                  </button>
                );
              })}
            </div>
          )}

          {/* Contextual Box Story / Clancey Banner */}
          {activePeriodBox && (
            <div className="mt-4 border border-primary/40 bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                  Booster Box Memory · {activePeriodBox.drawerId}
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyRemoteKit()}
                  className="inline-flex items-center gap-1.5 border border-primary/50 bg-primary/10 px-2.5 py-1 font-mono text-[10px] font-black uppercase text-primary hover:bg-primary hover:text-primary-foreground"
                >
                  {copiedRemoteKit ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Copied Remote Kit!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy Remote Kit for Pod Member
                    </>
                  )}
                </button>
              </div>
              <h3 className="mt-1 text-lg font-black">
                {activePeriodBox.title}
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                {activePeriodBox.boosterMemory}
              </p>
            </div>
          )}

          {/* Row 2: Cross-source Playstyle & Color Filters + Search + Deal 4-Deck Pod */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border border-border bg-card p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {PLAYSTYLE_FILTERS.map((style) => {
                const active = selectedPlaystyles.includes(style);
                return (
                  <button
                    key={style}
                    type="button"
                    aria-pressed={active}
                    onClick={() => togglePlaystyle(style)}
                    className={`border px-2.5 py-1 font-mono text-[10px] font-black uppercase transition-colors ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground"
                    }`}
                  >
                    {style}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 border-l border-border pl-2">
              {COLOR_FILTERS.map((color) => {
                const active = selectedColors.includes(color);
                return (
                  <button
                    key={color}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleColor(color)}
                    className={`grid h-7 w-7 place-items-center rounded-full border font-mono text-[10px] font-black transition-colors ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:border-primary"
                    }`}
                  >
                    {color}
                  </button>
                );
              })}
            </div>

            <button type="button" aria-pressed={onlyUnplayedByClancey} onClick={() => { setDealtPodIds(null); setOnlyUnplayedByClancey((prev) => !prev); }} className={`border px-2.5 py-1 font-mono text-[10px] font-black uppercase transition-colors ${onlyUnplayedByClancey ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground"}`}>Unplayed by Pod Member ({unplayedByClanceyCount})</button> <input type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setDealtPodIds(null);
              }}
              placeholder="Search deck, card, or engine…"
              className="min-h-9 min-w-[12rem] flex-1 border border-border bg-background px-3 text-xs outline-none focus:border-primary"
            />

            <button
              type="button"
              onClick={dealFourDeckPod}
              className="inline-flex min-h-9 items-center gap-1.5 border border-primary bg-primary px-3 py-1.5 font-mono text-[10px] font-black uppercase text-primary-foreground hover:opacity-90"
            >
              <Shuffle className="h-3.5 w-3.5" /> Deal 4-Deck Pod
            </button>

            {dealtPodIds && (<button type="button" onClick={() => void handleCopyPodLink()} className="inline-flex min-h-9 items-center gap-1 border border-primary/60 bg-background px-2.5 py-1.5 font-mono text-[10px] font-black uppercase text-primary hover:bg-primary/10">{copiedPodLink ? <><Check className="h-3.5 w-3.5" /> Copied Pod Link</> : <><Copy className="h-3.5 w-3.5" /> Copy Pod Link</>}</button>)} {dealtPodIds && (<button
                type="button"
                onClick={() => setDealtPodIds(null)}
                className="inline-flex min-h-9 items-center gap-1 border border-border bg-background px-2.5 py-1.5 font-mono text-[10px] font-black uppercase hover:border-primary"
              >
                <X className="h-3.5 w-3.5" /> Clear Pod
              </button>
            )}
          </div>

          <div className="mt-2 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            <span>
              {dealtPodIds
                ? "Dealt 4-Deck Pod"
                : `Showing ${visibleDecks.length} of ${totalHeroDecks} decks`}
            </span>
            <div className="flex flex-wrap items-center gap-3">{(selectedPlaystyles.length > 0 || selectedColors.length > 0 || onlyUnplayedByClancey || query.trim()) && (<button type="button" onClick={() => { setSelectedPlaystyles([]); setSelectedColors([]); setOnlyUnplayedByClancey(false); setQuery(""); setDealtPodIds(null); }} className="text-primary underline">Reset filters</button>)}<div className="flex items-center gap-1"><button type="button" aria-pressed={viewMode === "grid"} onClick={() => setViewMode("grid")} className={`border px-2 py-1 font-mono text-[10px] font-black uppercase ${viewMode === "grid" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:border-primary"}`}>Grid</button><button type="button" aria-pressed={viewMode === "table"} onClick={() => setViewMode("table")} className={`border px-2 py-1 font-mono text-[10px] font-black uppercase ${viewMode === "table" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:border-primary"}`}>Compact Table</button></div></div>
          </div>

          {podBalancer && (
            <div
              role="status"
              aria-label="Pod Balancer Score"
              className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-primary/50 bg-primary/5 px-4 py-3 text-xs"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="border border-primary bg-primary px-2 py-0.5 font-mono text-[10px] font-black uppercase text-primary-foreground">
                  Pod Balancer Score: {podBalancer.score}/100 · {podBalancer.rating}
                </span>
                <span className="font-mono text-[11px]">
                  <strong>Archetype Variety:</strong> {podBalancer.archetypes.join(" · ")}
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-black">
                <span className="mr-1 uppercase text-muted-foreground">WUBRG:</span>
                {podBalancer.wubrg.map((color) => {
                  const active = podBalancer.coveredColors.includes(color);
                  return (
                    <span
                      key={color}
                      className={`grid h-6 w-6 place-items-center rounded-full border ${
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground opacity-45"
                      }`}
                    >
                      {color}
                    </span>
                  );
                })}
                <span className="ml-1 text-muted-foreground">
                  ({podBalancer.coveredColors.length}/5)
                </span>
              </div>
            </div>
          )}

          {/* Unified 4-Column Grid */}
          {viewMode === "grid" ? (<div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{visibleDecks.map((deck, idx) => (<BattleBoxDeckCard key={deck.id} deck={deck} deckNumber={idx + 1} isSelected={selectedDeck?.id === deck.id} proxyPrintEnabled={proxyPrintEnabled} onSelectDeck={handleSelectDeck} onDownload={(d) => downloadFile(unifiedDeckListText(d), `${d.id}.txt`)} />))}</div>) : (<div className="mt-4 overflow-x-auto border border-border bg-card"><table className="w-full text-left text-xs"><thead className="border-b border-border bg-muted/40 font-mono text-[10px] uppercase text-muted-foreground"><tr><th className="p-2.5">#</th><th className="p-2.5">Deck</th><th className="p-2.5">Colors</th><th className="p-2.5">Archetype</th><th className="p-2.5">Source / Era</th><th className="p-2.5">Pod Member</th><th className="p-2.5 text-right">Actions</th></tr></thead><tbody>{visibleDecks.map((deck, idx) => { const piloted = clanceyLog.pilotedDeckIds.includes(deck.id); const active = selectedDeck?.id === deck.id; return (<tr key={deck.id} className={`border-b border-border last:border-b-0 ${active ? "bg-primary/5" : "hover:bg-muted/20"}`}><td className="p-2.5 font-mono text-muted-foreground">{idx + 1}</td><td className="p-2.5 font-bold">{deck.title}</td><td className="p-2.5 font-mono">{deck.colors.join("") || "C"}</td><td className="p-2.5">{deck.archetype}</td><td className="p-2.5 text-muted-foreground">{deck.sourceLabel} · {deck.eraLabel}</td><td className="p-2.5 font-mono text-[10px] uppercase">{piloted ? <span className="text-emerald-600 dark:text-emerald-400">Piloted</span> : <span className="text-muted-foreground">Unplayed</span>}</td><td className="p-2.5 text-right"><div className="inline-flex gap-1.5"><button type="button" onClick={() => handleSelectDeck(deck)} className="border border-primary px-2 py-0.5 font-mono text-[10px] font-black uppercase text-primary hover:bg-primary hover:text-primary-foreground">Inspect</button><button type="button" onClick={() => downloadFile(unifiedDeckListText(deck), `${deck.id}.txt`)} className="border border-border px-2 py-0.5 font-mono text-[10px] font-black uppercase hover:border-primary">TXT</button></div></td></tr>); })}</tbody></table></div>)}

          {visibleDecks.length === 0 && (
            <p className="mt-4 border border-border bg-card p-5 text-sm text-muted-foreground">
              No deck matches those filters. Try clearing one of the playstyle
              or color pills.
            </p>
          )}
        </section>

        {/* ZONE 2: SHARED GOLDFISH BENCH + COLLAPSED PULL-SHEET + COLLAPSED PRINT QUEUE */}
        {selectedDeck && (
          <section
            id="zone-2-workbench"
            className="scroll-mt-20 space-y-6 border-t-4 border-primary pt-8"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-black uppercase tracking-widest text-primary">
                  Zone 2 · Active Deck Workbench
                </p>
                <h2 className="mt-1 text-3xl font-black">
                  {selectedDeck.title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {selectedDeck.sourceLabel} · {selectedDeck.eraLabel} ·{" "}
                  {selectedDeck.nonlandCount} spells / {selectedDeck.landCount}{" "}
                  lands
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      unifiedDeckListText(selectedDeck),
                      `${selectedDeck.id}.txt`
                    )
                  }
                  className="inline-flex min-h-10 items-center gap-2 border border-border bg-card px-3 py-2 font-mono text-[10px] font-black uppercase hover:border-primary"
                >
                  <Download className="h-4 w-4" /> Download .txt
                </button>
                {selectedDeck.sourceUrl &&
                  !selectedDeck.sourceUrl.startsWith("#") && (
                    <Link
                      href={selectedDeck.sourceUrl}
                      className="inline-flex min-h-10 items-center gap-2 border border-primary bg-primary px-3 py-2 font-mono text-[10px] font-black uppercase text-primary-foreground hover:opacity-90"
                    >
                      Open full deck guide <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
              </div>
            </div>

            {/* Shared Goldfish Bench */}
            <DeckPlaytestWidgets
              deckTitle={selectedDeck.title}
              deckSlug={selectedDeck.id}
              cards={selectedDeck.cards.map((c) => ({
                name: c.name,
                quantity: c.quantity,
              }))}
              format={`60-Card ${selectedDeck.sourceLabel}`}
              colors={selectedDeck.colorIdentity}
            />

            {/* Optional Rare Seasoning / RPG Supercharge / Rivals for Period Box decks */}
            {(selectedDeck.rareSeasoning || selectedDeck.rivalDecks?.length) && (
              <div className="grid gap-4 md:grid-cols-2">
                {selectedDeck.rareSeasoning && (
                  <div className="border border-border bg-card">
                    <button
                      type="button"
                      aria-expanded={showRareSeasoning}
                      onClick={() => setShowRareSeasoning((v) => !v)}
                      className="flex w-full items-center justify-between gap-2 p-3 text-left hover:bg-background"
                    >
                      <span className="inline-flex items-center gap-2 font-mono text-xs font-black uppercase tracking-wide text-primary">
                        <Sparkles className="h-4 w-4" /> Season With Your Rares
                      </span>
                      {showRareSeasoning ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                    {showRareSeasoning && (
                      <div className="space-y-2 border-t border-border p-3 text-xs leading-5">
                        <p>{selectedDeck.rareSeasoning}</p>
                        {selectedDeck.boxRareSeasoning && (
                          <p className="text-muted-foreground">
                            <strong>Box Note:</strong>{" "}
                            {selectedDeck.boxRareSeasoning}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="border border-border bg-card">
                  <button
                    type="button"
                    aria-expanded={showRpgSupercharge}
                    onClick={() => setShowRpgSupercharge((v) => !v)}
                    className="flex w-full items-center justify-between gap-2 p-3 text-left hover:bg-background"
                  >
                    <span className="inline-flex items-center gap-2 font-mono text-xs font-black uppercase tracking-wide text-primary">
                      <Swords className="h-4 w-4" /> Strategy &amp; Rivals
                    </span>
                    {showRpgSupercharge ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                  {showRpgSupercharge && (
                    <div className="space-y-2 border-t border-border p-3 text-xs leading-5">
                      <p>{selectedDeck.summary}</p>
                      {selectedDeck.rivalDecks &&
                        selectedDeck.rivalDecks.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-2">
                            {selectedDeck.rivalDecks.map((rival) => (
                              <Link
                                key={`${rival.path}-${rival.label}`}
                                href={rival.path}
                                className="inline-flex items-center gap-1 border border-primary/40 bg-primary/10 px-2 py-1 font-mono text-[10px] font-bold text-primary"
                              >
                                {rival.label}
                              </Link>
                            ))}
                          </div>
                        )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Collapsed-by-default Interactive Pull-Sheet (#period-pull-sheet) */}
            <div
              id="period-pull-sheet"
              className="scroll-mt-20 border border-border bg-card p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                    Interactive Pull-Sheet Checklist
                  </p>
                  <h3 className="mt-1 text-lg font-black">
                    {selectedDeck.title}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-expanded={showPullSheet}
                    onClick={() => setShowPullSheet((v) => !v)}
                    className="inline-flex items-center gap-1.5 border border-primary bg-primary px-3 py-1.5 font-mono text-[10px] font-black uppercase text-primary-foreground"
                  >
                    {showPullSheet ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" /> Collapse Pull
                        Sheet
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" /> Expand Pull
                        Sheet
                      </>
                    )}
                  </button>
                  <span className="border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-xs font-black text-primary">
                    {pulledCards} / {selectedDeck.totalCards} Pulled
                  </span>
                  <button
                    type="button"
                    onClick={resetChecklist}
                    className="inline-flex items-center gap-1.5 border border-border bg-background px-2.5 py-1.5 font-mono text-[10px] font-black uppercase hover:border-primary"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 border border-border bg-background px-2.5 py-1.5 font-mono text-[10px] font-black uppercase hover:border-primary"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print Pull Sheet
                  </button>
                </div>
              </div>

              {showPullSheet && (
                <div className="mt-4 grid gap-4 border-t border-border pt-4 md:grid-cols-2">
                  <div>
                    <p className="mb-2 font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      Spells ({selectedDeck.nonlandCount})
                    </p>
                    <ul className="space-y-1.5">
                      {spellCards.map((card) => {
                        const isChecked = Boolean(checkedCards[card.name]);
                        return (
                          <li
                            key={card.name}
                            className={`flex items-center justify-between gap-2 border px-3 py-2 text-xs ${
                              isChecked
                                ? "border-emerald-600/40 bg-emerald-500/10 text-muted-foreground"
                                : "border-border bg-background"
                            }`}
                          >
                            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleCard(card.name)}
                                className="h-4 w-4 shrink-0 accent-primary"
                              />
                              <span className="font-mono font-bold text-primary">
                                {card.quantity}x
                              </span>
                              <span
                                className={`truncate font-medium ${
                                  isChecked ? "line-through" : ""
                                }`}
                              >
                                {card.name}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-2 font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      Lands ({selectedDeck.landCount})
                    </p>
                    <ul className="space-y-1.5">
                      {landCards.map((card) => {
                        const isChecked = Boolean(checkedCards[card.name]);
                        return (
                          <li
                            key={card.name}
                            className={`flex items-center justify-between gap-2 border px-3 py-2 text-xs ${
                              isChecked
                                ? "border-emerald-600/40 bg-emerald-500/10 text-muted-foreground"
                                : "border-border bg-background"
                            }`}
                          >
                            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleCard(card.name)}
                                className="h-4 w-4 shrink-0 accent-primary"
                              />
                              <span className="font-mono font-bold text-primary">
                                {card.quantity}x
                              </span>
                              <span
                                className={`truncate font-medium ${
                                  isChecked ? "line-through" : ""
                                }`}
                              >
                                {card.name}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          <TabletopScoreboard decks={visibleDecks} allDecks={activeCatalog} selectedDeck={selectedDeck} clanceyLog={clanceyLog} onClanceyLogChange={handleClanceyLogChange} /> <BattleBoxPrintKit decks={visibleDecks} contextLabel={dealtPodIds ? "Dealt 4-Deck Pod" : activePeriodBox ? activePeriodBox.title : sourceTab === "all" ? "All Active Decks" : sourceTab} /> </section> )} {/* Collapsed-by-default Print / Order Queue (#inventory-queue) */}
        <section
          id="inventory-queue"
          className="scroll-mt-20 border border-border bg-card p-4 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-black uppercase tracking-widest text-primary">
                Private inventory tool
              </p>
              <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                {proxyPrintEnabled
                  ? "Printable pull / order / proxy queue"
                  : "Printable pull / order queue"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Aggregates card requirements across all {totalHeroDecks} active
                Battle Box decks locally in your browser.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => setShowInventoryQueue((prev) => !prev)}
                aria-expanded={showInventoryQueue}
                className="inline-flex min-h-10 items-center gap-2 border border-primary bg-primary px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider text-primary-foreground"
              >
                {showInventoryQueue
                  ? "Collapse Print Queue"
                  : "Expand Print Queue"}
              </button>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="inline-flex min-h-10 items-center gap-2 border border-border px-3 py-2 font-mono text-[10px] font-black uppercase hover:border-primary"
              >
                <Upload className="h-4 w-4" /> Load local scans
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    battleBoxPullListCsv(
                      pullList,
                      inventory.loaded,
                      proxyPrintEnabled
                    ),
                    proxyPrintEnabled
                      ? "battle-box-order-proxy-queue.csv"
                      : "battle-box-order-queue.csv",
                    "text/csv"
                  )
                }
                className="inline-flex min-h-10 items-center gap-2 border border-border px-3 py-2 font-mono text-[10px] font-black uppercase hover:border-primary"
              >
                <FileUp className="h-4 w-4" /> Export CSV
              </button>
              <input
                ref={fileInput}
                type="file"
                accept=".csv,.txt,text/csv,text/plain"
                multiple
                onChange={(e) => void handleInventoryFile(e)}
                className="hidden"
                aria-label="Choose one or more local collection exports"
              />
            </div>
          </div>

          {showInventoryQueue && (
            <div className="mt-5 space-y-4 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-l-4 border-primary bg-muted/30 px-4 py-3">
                <div>
                  <p className="text-sm font-bold">
                    Inventory source: {inventory.source}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {inventory.loaded
                      ? `${inventory.cards.length.toLocaleString()} distinct rows available for name matching.`
                      : "No inventory is loaded. Import a ManaBox CSV/list to calculate shortages."}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={mergeMode}
                    onChange={(e) =>
                      setMergeMode(e.target.value as "deduplicate" | "add")
                    }
                    className="min-h-9 border border-border bg-background px-2 text-xs"
                  >
                    <option value="deduplicate">Deduplicate by max</option>
                    <option value="add">Add all quantities</option>
                  </select>
                  <button
                    type="button"
                    onClick={refreshSavedCollection}
                    className="inline-flex min-h-9 items-center gap-1.5 border border-border px-2.5 py-1 font-mono text-[10px] font-black uppercase hover:border-primary"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Refresh
                  </button>
                  <button
                    type="button"
                    onClick={printQueue}
                    className="inline-flex min-h-9 items-center gap-1.5 border border-border px-2.5 py-1 font-mono text-[10px] font-black uppercase hover:border-primary"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print
                  </button>
                </div>
              </div>

              <div className="border border-border bg-background p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-mono text-xs font-black uppercase tracking-widest">
                      Optional proxy-print support ·{" "}
                      {proxyPrintEnabled ? "enabled" : "disabled"}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Off by default. Controls proxy-specific selection and
                      print-service links.
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 border border-border bg-card px-3 py-2 font-mono text-[10px] font-black uppercase">
                    <input
                      type="checkbox"
                      checked={proxyPrintEnabled}
                      onChange={(e) =>
                        updateProxyPrintSupport(e.target.checked)
                      }
                      className="h-4 w-4 accent-primary"
                    />
                    Enable proxy-print support
                  </label>
                </div>

                {proxyPrintEnabled && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                    <button
                      type="button"
                      disabled={!proxyPrintCandidates.length}
                      onClick={() =>
                        setSelectedProxyNames(
                          proxyPrintCandidates.map((i) => i.name)
                        )
                      }
                      className="border border-border px-2.5 py-1.5 font-mono text-[10px] font-black uppercase disabled:opacity-40"
                    >
                      Select all eligible
                    </button>
                    <button
                      type="button"
                      disabled={!selectedProxyPrintList}
                      onClick={() => void copySelectedProxyList()}
                      className="border border-primary bg-primary px-2.5 py-1.5 font-mono text-[10px] font-black uppercase text-primary-foreground disabled:opacity-40"
                    >
                      <Copy className="mr-1 inline h-3 w-3" /> Copy selected
                    </button>
                    <a
                      href="https://mtgprint.net/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 border border-border px-2.5 py-1.5 font-mono text-[10px] font-black uppercase"
                    >
                      MTG Print <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
                {proxyPrintMessage && (
                  <p className="mt-2 text-xs font-semibold text-primary">
                    {proxyPrintMessage}
                  </p>
                )}
              </div>

              {inventoryMessage && (
                <p className="text-xs font-semibold text-primary">
                  {inventoryMessage}
                </p>
              )}

              <div>
                <h3 className="font-black">
                  Cards that need attention ({queuedItems.length})
                </h3>
                {queuedItems.length > 0 ? (
                  <div className="mt-2 max-h-96 overflow-auto border border-border">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="bg-muted/50 font-mono text-[10px] font-black uppercase">
                        <tr>
                          {proxyPrintEnabled && (
                            <th className="p-2 print:hidden">Select</th>
                          )}
                          <th className="p-2">Card</th>
                          <th className="p-2">Needed</th>
                          <th className="p-2">Owned</th>
                          <th className="p-2">Gap</th>
                          <th className="p-2">Decks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {queuedItems.map((item) => (
                          <tr key={item.name}>
                            {proxyPrintEnabled && (
                              <td className="p-2 print:hidden">
                                <input
                                  type="checkbox"
                                  checked={selectedProxyNames.includes(
                                    item.name
                                  )}
                                  onChange={(e) =>
                                    toggleProxyPrintCard(
                                      item.name,
                                      e.target.checked
                                    )
                                  }
                                  className="h-4 w-4 accent-primary"
                                />
                              </td>
                            )}
                            <td className="p-2 font-bold">
                              <a
                                href={cardSearch(item.name)}
                                target="_blank"
                                rel="noreferrer"
                                className="hover:text-primary hover:underline"
                              >
                                {item.name}
                              </a>
                            </td>
                            <td className="p-2 font-mono">{item.quantity}</td>
                            <td className="p-2 font-mono">
                              {inventory.loaded ? item.owned : "—"}
                            </td>
                            <td className="p-2 font-mono">
                              {inventory.loaded ? item.shortage : "—"}
                            </td>
                            <td className="p-2 text-muted-foreground">
                              {item.usedBy.slice(0, 3).join(", ")}
                              {item.usedBy.length > 3
                                ? ` +${item.usedBy.length - 3}`
                                : ""}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {inventory.loaded
                      ? "No shortages found for the active Battle Box."
                      : "Load a local collection scan to calculate shortages."}
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Privacy & attribution footer */}
        <section className="grid gap-3 md:grid-cols-2">
          <div className="flex gap-3 border border-emerald-700/40 bg-emerald-700/5 p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <div>
              <h2 className="font-mono text-xs font-black uppercase tracking-widest">
                Inventory stays local
              </h2>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                No collection file or ownership record is sent to a server.
              </p>
            </div>
          </div>
          <div className="flex gap-3 border border-border bg-card p-4">
            <ArrowDownToLine className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <h2 className="font-mono text-xs font-black uppercase tracking-widest">
                Curated by DeckTune
              </h2>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Static shared 60-card lists across Retro Core, Period Boxes, and
                Deckbox &amp; Star Trek Archives.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
