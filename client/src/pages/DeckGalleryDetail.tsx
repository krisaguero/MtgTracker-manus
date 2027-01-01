import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, Wrench } from "lucide-react";
import { Link } from "wouter";
import { SocialShare } from "@/components/SocialShare";
import { CommanderHelmPanel } from "@/components/CommanderHelmPanel";
import { MakesItHumSection } from "@/components/MakesItHumSection";
import { DeckPlaytestWidgets } from "@/components/DeckPlaytestWidgets";
import { getDeckGalleryRoleReading } from "@/lib/deckGalleryRoles";
import { resolveMakesItHum } from "@/lib/makesItHum";
import { DeckGalleryRoleReading } from "@/components/DeckGalleryRoleReading";
import { getDeckGalleryCardImageUri } from "@/lib/deckGalleryImageUris";
import { getMarketCardImageUrls } from "@/lib/marketCardArtLookup";
import { scryfallArtCropUrl } from "@/lib/unifiedBattleBox";
import {
  buildPublicBrowseHref,
  readPublicBrowseState,
} from "@/lib/publicBrowseState";
import {
  getDeckGalleryDisplayMeta,
  isDeckGalleryWip,
  loadDeckGallery,
  type DeckGalleryEntry,
} from "@/lib/deckGallery";
import {
  loadDeckGalleryTunedChildren,
  type DeckGalleryTunedChild,
} from "@/lib/deckGalleryTunedChildren";
import {
  computeOwnedDeckCount,
  computeUnmatchedCards,
  formatTcgplayerMassEntry,
} from "@/lib/shelfInventoryMatcher";
import { buildTcgplayerMassEntryUrl } from "@/lib/affiliateLinks";
import { privateInventoryOwnedMap } from "@/lib/privateInventory";
import { usePrivateInventory } from "@/contexts/PrivateInventoryContext";

import { loadPodWorkspace, matchCardAcrossPod } from "@/lib/podTrading";
import { getPreconUpgradeOptions, buildUpgradedDecklist, formatDecklistPlaintext } from "@/data/preconUpgrades";
function galleryIndexHref(entry: DeckGalleryEntry): string {
  if (entry.group === "robert_title_credit") return "/deck-gallery/robogles";
  if (isDeckGalleryWip(entry)) return "/deck-gallery/wip";
  return "/deck-gallery";
}

export function DeckGalleryDetailView({
  entry,
  tunedChildren = [],
}: {
  entry: DeckGalleryEntry;
  tunedChildren?: DeckGalleryTunedChild[];
}) {
  const meta = getDeckGalleryDisplayMeta(entry); useEffect(() => { try { const key = "mtgtracker-recent-decks"; const slug = (entry as { slug?: string }).slug || entry.id; const commander = entry.commander || entry.helm?.commanders?.map((c) => c.name).filter(Boolean).join(" // ") || entry.helm?.label || ""; const raw = localStorage.getItem(key); const parsed = raw ? JSON.parse(raw) : []; const list = Array.isArray(parsed) ? parsed.filter((item): item is { slug: string; title: string; commander: string } => Boolean(item && typeof item.slug === "string" && item.slug !== slug)) : []; localStorage.setItem(key, JSON.stringify([{ slug, title: entry.title, commander }, ...list].slice(0, 5))); } catch {} }, [entry]);
  const roleReading = getDeckGalleryRoleReading(entry.id); const [helmLiveImages, setHelmLiveImages] = useState<Record<string, string>>({}); useEffect(() => { const commanders = entry.helm.commanders ?? []; const missing = commanders.filter(c => !getDeckGalleryCardImageUri(c.name, "art_crop")); if (!missing.length) return; let cancelled = false; for (const c of missing) { getMarketCardImageUrls(c.name).then(urls => { if (cancelled || !urls) return; const resolved = urls.normal ?? urls.small; if (resolved) { setHelmLiveImages(prev => (prev[c.name] === resolved ? prev : { ...prev, [c.name]: resolved })); } }); } return () => { cancelled = true; }; }, [entry]);
  const makesItHum = resolveMakesItHum({ deckId: entry.id, roleReading, cards: entry.main });
  const { snapshot: privateInventory } = usePrivateInventory();
  const shelfOwnedMap = useMemo(() => privateInventoryOwnedMap(privateInventory), [privateInventory]);
  const ownedMatch = useMemo(() => computeOwnedDeckCount(entry.main, shelfOwnedMap), [entry.main, shelfOwnedMap]);
  const isRobert = entry.group === "robert_title_credit";
  const backHref = galleryIndexHref(entry);
  const browseState = readPublicBrowseState(
    typeof window === "undefined" ? "" : window.location.search,
    "status"
  );
  const backHrefWithState = buildPublicBrowseHref(backHref, browseState, "status");
  const allGalleryHref = buildPublicBrowseHref(
    "/deck-gallery",
    browseState,
    "status"
  );

  const entryAny = entry as any;
  const isKeptSealedOnShelf =
    entry.id === "precon-c17-draconic-domination" ||
    entry.id === "precon-c17-vampiric-bloodlust" ||
    entryAny.slug === "precon-c17-draconic-domination" ||
    entryAny.slug === "precon-c17-vampiric-bloodlust";
  const [galleryEntries, setGalleryEntries] = useState<DeckGalleryEntry[]>([]);
  const upgradeOptions = useMemo(() => getPreconUpgradeOptions(entryAny.slug || entry.id), [entryAny.slug, entry.id]);
  const [selectedOptionId, setSelectedOptionId] = useState<string>("");
  const [showUpgradedList, setShowUpgradedList] = useState(false);
  const [copiedUpgradedList, setCopiedUpgradedList] = useState(false);
  const [copiedUnmatchedCards, setCopiedUnmatchedCards] = useState(false);

  useEffect(() => {
    setSelectedOptionId(upgradeOptions[0]?.id ?? "");
    setShowUpgradedList(false);
  }, [entryAny.slug, entry.id, upgradeOptions]);

  const activeUpgradeOption = useMemo(
    () => upgradeOptions.find((opt) => opt.id === selectedOptionId) ?? upgradeOptions[0],
    [upgradeOptions, selectedOptionId]
  );

  const upgradedDecklist = useMemo(
    () => (activeUpgradeOption?.hasUpgradedList ? buildUpgradedDecklist(entry.main, activeUpgradeOption.swaps) : []),
    [activeUpgradeOption, entry.main]
  );

  const upgradeTargetCards = useMemo(() => {
    if (upgradedDecklist.length > 0) return upgradedDecklist;
    if (activeUpgradeOption?.swaps?.length) {
      return activeUpgradeOption.swaps.map((swap) => ({ name: swap.add, quantity: 1 }));
    }
    return entry.main;
  }, [upgradedDecklist, activeUpgradeOption, entry.main]);

  const unmatchedUpgradeCards = useMemo(
    () => shelfOwnedMap ? computeUnmatchedCards(upgradeTargetCards, shelfOwnedMap) : [],
    [upgradeTargetCards, shelfOwnedMap]
  );

  const unmatchedUpgradeCount = useMemo(
    () => unmatchedUpgradeCards.reduce((sum, card) => sum + card.quantity, 0),
    [unmatchedUpgradeCards]
  );
  const tcgplayerMassEntryLink = buildTcgplayerMassEntryUrl("deck-gallery-upgrade");

  const handleCopyUpgradedList = () => {
    if (!upgradedDecklist.length) return;
    const text = formatDecklistPlaintext(upgradedDecklist);
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setCopiedUpgradedList(true);
          window.setTimeout(() => setCopiedUpgradedList(false), 2000);
        })
        .catch(() => {});
    }
  };

  const handleCopyUnmatchedCards = () => {
    if (!shelfOwnedMap) return;
    const payload = formatTcgplayerMassEntry(unmatchedUpgradeCards);
    if (!payload) return;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(payload)
        .then(() => {
          setCopiedUnmatchedCards(true);
          window.setTimeout(() => setCopiedUnmatchedCards(false), 2000);
        })
        .catch(() => {});
    }
  };

  useEffect(() => {
    let active = true;
    loadDeckGallery()
      .then((res) => {
        if (active) {
          setGalleryEntries(Array.isArray(res) ? res : (res?.entries ?? []));
        }
      })
      .catch(() => {
        if (active) setGalleryEntries([]);
      });
    return () => {
      active = false;
    };
  }, [entry.id]);

  const similarDecks = useMemo(() => {
    const baseColors = new Set<string>(
      Array.isArray(entryAny.colors) ? entryAny.colors.map((c: string) => String(c).toUpperCase()) : []
    );
    const baseTags = new Set<string>(
      Array.isArray(entryAny.tags) ? entryAny.tags.map((t: string) => String(t).toLowerCase()) : []
    );
    const baseFormat = String(entryAny.format || entry.savedFormat || meta.formatLabel || "").trim().toLowerCase();

    return galleryEntries
      .filter((candidate) => candidate.id !== entry.id)
      .map((candidate) => {
        const candAny = candidate as any;
        const candMeta = getDeckGalleryDisplayMeta(candidate);
        let score = 0;

        if (baseColors.size > 0 && Array.isArray(candAny.colors)) {
          for (const c of candAny.colors) {
            if (baseColors.has(String(c).toUpperCase())) score += 3;
          }
        }
        if (baseTags.size > 0 && Array.isArray(candAny.tags)) {
          for (const t of candAny.tags) {
            if (baseTags.has(String(t).toLowerCase())) score += 2;
          }
        }
        const candFormat = String(candAny.format || candidate.savedFormat || candMeta.formatLabel || "").trim().toLowerCase();
        if (baseFormat && candFormat && baseFormat === candFormat) {
          score += 2;
        }
        return { candidate, candMeta, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.candidate.title.localeCompare(b.candidate.title))
      .slice(0, 3);
  }, [galleryEntries, entry.id, entry.savedFormat, entryAny.colors, entryAny.tags, entryAny.format, meta.formatLabel]);

  return (
    <main className="container min-h-[75vh] py-8 sm:py-12">
      <nav
        aria-label="Breadcrumb"
        className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 text-xs font-bold"
      >
        <Link
          href={backHrefWithState}
          className="inline-flex min-h-11 items-center gap-2 text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {backHref === "/deck-gallery/robogles"
            ? "Robogles showcase"
            : backHref === "/deck-gallery/wip"
              ? "WIP & Offbeat"
              : "Deck Gallery"}
        </Link>
        <span aria-hidden="true">/</span>
        <span
          aria-current="page"
          className="max-w-[min(70vw,42rem)] truncate text-muted-foreground"
        >
          {entry.title}
        </span>
      </nav>

      <header className="mx-auto mt-5 max-w-7xl border-2 border-border bg-card shadow-sm">
        <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="p-5 sm:p-8">
            <p className="font-mono text-xs font-black uppercase tracking-[0.2em] text-primary">
              Individual deck page · visual source-list view
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-bold">
              <span
                className={`border px-2 py-1 ${isRobert ? "border-violet-400 bg-violet-50 text-violet-900 dark:bg-violet-950/40 dark:text-violet-100" : "border-emerald-400 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100"}`}
              >
                {isRobert ? "Guest title credit" : "DeckTune archive"}
              </span>
              {isRobert && (
                <span className="border border-violet-400 bg-background px-2 py-1">
                  Title credit
                </span>
              )}
              <span className="border border-border bg-background px-2 py-1">
                {meta.displayStatus}
              </span>
              <span className="border border-border bg-background px-2 py-1">
                {meta.formatLabel}
              </span>
              {entry.setCode && (
                <span className="border border-border bg-background px-2 py-1 font-mono uppercase">
                  {entry.setCode}{entry.releaseYear ? ` · ${entry.releaseYear}` : ""}
                </span>
              )}
              {ownedMatch && (
                <span className="border border-emerald-700/40 bg-emerald-600/10 px-2 py-1 font-mono uppercase text-emerald-800 dark:text-emerald-300">
                  {Math.round((ownedMatch.owned / ownedMatch.total) * 100)}% owned · {ownedMatch.owned}/{ownedMatch.total}
                </span>
              )}
              {!privateInventory && <Link href="/shelf" className="border border-border bg-background px-2 py-1 font-mono uppercase text-muted-foreground underline">Coverage unknown · sign in at My Shelf</Link>}
              {isKeptSealedOnShelf && (
                <span className="border border-amber-600/50 bg-amber-500/15 px-2 py-1 font-mono uppercase text-amber-900 dark:text-amber-200">
                  Kept Sealed on Shelf
                </span>
              )}
            </div>
            <h1 className="mt-4 break-words text-3xl font-black tracking-tight sm:text-5xl">
              {entry.title}
            </h1>
            <div className="mt-4 flex flex-wrap gap-3">
              {entry.helm?.evidence?.[0]?.url?.startsWith("/blog/") && (
                <Link
                  href={entry.helm.evidence[0].url}
                  className="inline-flex min-h-10 items-center gap-2 border-2 border-primary bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90"
                >
                  Read Companion Article →
                </Link>
              )}
              <Link
                href="/deck-workshop"
                className="inline-flex min-h-10 items-center gap-2 border-2 border-border bg-background px-4 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                Open in Workshop
              </Link>
              <a
                href="#deck-workbench"
                className="inline-flex min-h-10 items-center gap-2 border-2 border-border bg-background px-4 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                Workbench, Upgrades &amp; Goldfish ↓
              </a>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Stat
                label="Main deck"
                value={`${entry.mainCopies} copies`}
                detail={`${entry.mainRows} rows`}
              />
              <Stat
                label="Sideboard"
                value={`${entry.sideboardCopies} copies`}
                detail={`${entry.sideboardRows} rows`}
              />
              <Stat
                label="Saved format"
                value={entry.savedFormat || "Not specified"}
                detail="Source label retained"
              />
              <Stat
                label="List status"
                value={meta.displayStatus}
                detail={
                  meta.contextualTarget === null
                    ? "No target implied"
                    : `Contextual target: ${meta.contextualTarget}`
                }
              />
            </div>
          </div>
          <div className="border-t-2 border-border bg-muted/40 p-5 sm:p-7 lg:border-l-2 lg:border-t-0">
            <CommanderHelmPanel
              helm={entry.helm}
              className="border-0 bg-transparent p-0"
              imageUriForName={name => getDeckGalleryCardImageUri(name, "art_crop") ?? helmLiveImages[name] ?? scryfallArtCropUrl(name)}
            />
          </div>
        </div>
        {meta.formatNote && (
          <p className="border-t-2 border-amber-500 bg-amber-50 px-5 py-3 text-xs leading-5 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100 sm:px-8">
            {meta.formatNote}
          </p>
        )}
        {entry.sourceSectionsOmitted && (
          <p className="border-t-2 border-amber-500 bg-amber-50 px-5 py-3 text-xs leading-5 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100 sm:px-8">
            One or more source sections were unavailable in the export and are
            omitted here. This is not the complete Deckbox record.
          </p>
        )}
        <p className="border-t border-border px-5 py-3 text-xs leading-5 text-muted-foreground sm:px-8">
          {entry.creditLine}
        </p>
      </header>
      <div className="mx-auto max-w-7xl">
        <SocialShare path={`/deck-gallery/${encodeURIComponent(entry.id)}`} title={entry.title} />
        <div id="deck-visuals" className="mt-6 scroll-mt-24">
          <DeckGalleryRoleReading entry={entry} makesItHumPicks={makesItHum} />
        </div>

        <div id="deck-workbench" className="scroll-mt-24">
          {activeUpgradeOption && (<section aria-label="Precon Upgrade & Swerve Options" className="mt-8 border-2 border-primary bg-card p-5 sm:p-7">{upgradeOptions.length > 1 && (<div className="mb-5 flex flex-wrap gap-2 border-b border-border pb-4">{upgradeOptions.map((opt) => { const isActive = opt.id === activeUpgradeOption.id; return (<button key={opt.id} type="button" onClick={() => { setSelectedOptionId(opt.id); setShowUpgradedList(false); }} className={`inline-flex items-center gap-2 border-2 px-3 py-1.5 text-xs font-black transition ${isActive ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-primary"}`}>{opt.tabLabel}</button>); })}</div>)}<div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-mono text-xs font-black uppercase tracking-[0.2em] text-primary">{activeUpgradeOption.eyebrow}</p><h2 className="mt-1 text-xl font-black tracking-tight sm:text-2xl">{activeUpgradeOption.title}</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{activeUpgradeOption.decisionSummary}</p></div><div className="flex flex-wrap items-center gap-2"><span className={`border-2 px-3 py-1 text-xs font-black uppercase tracking-wide ${activeUpgradeOption.decision === "Buy for play" ? "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100" : activeUpgradeOption.decision === "Wait" ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-100" : activeUpgradeOption.decision === "Story Swerve" || activeUpgradeOption.decision === "2026 Tech" ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted text-muted-foreground"}`}>{activeUpgradeOption.decision}</span><span className="border border-border bg-background px-3 py-1 font-mono text-xs font-bold">{activeUpgradeOption.totalBudgetLabel}</span></div></div>{activeUpgradeOption.swaps.length > 0 && (<div className="mt-4 border border-border bg-background p-4"><p className="font-mono text-[11px] font-black uppercase tracking-wider text-primary">Stock vs. Upgraded Diff ({activeUpgradeOption.swaps.length} swap{activeUpgradeOption.swaps.length === 1 ? "" : "s"})</p><div className="mt-2 grid gap-1.5 sm:grid-cols-2 font-mono text-xs">{activeUpgradeOption.swaps.map((swap) => (<div key={`diff-${swap.add}-${swap.cut}`} className="flex flex-col gap-0.5 border border-border/60 bg-card px-2.5 py-1.5"><span className="text-rose-700 dark:text-rose-300">- Cut: {swap.cut}</span><span className="text-emerald-700 dark:text-emerald-300">+ Add: {swap.add}</span></div>))}</div></div>)}{activeUpgradeOption.swaps.length > 0 ? (<div className="mt-4 grid gap-3 sm:grid-cols-2">{activeUpgradeOption.swaps.map((swap) => (<div key={`${swap.add}-${swap.cut}`} className="border border-border bg-background p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-black text-emerald-700 dark:text-emerald-300">Add: {swap.add}</p><span className="border border-border bg-muted/50 px-2 py-0.5 font-mono text-[11px] font-bold">{swap.priceLabel}</span></div><p className="mt-1 text-xs font-bold text-rose-700 dark:text-rose-300">Cut: {swap.cut}</p><p className="mt-2 text-xs leading-5 text-muted-foreground">{swap.note}</p></div>))}</div>) : (<p className="mt-4 border border-border bg-background p-4 text-xs leading-5 text-muted-foreground">No card swaps recommended today—keep the stock list intact.</p>)}{activeUpgradeOption.synergyNotes && activeUpgradeOption.synergyNotes.length > 0 && (<div className="mt-4 border border-border bg-background p-4"><p className="font-mono text-[11px] font-black uppercase tracking-wider text-primary">Synergy &amp; Strategy Notes</p><ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-5 text-muted-foreground">{activeUpgradeOption.synergyNotes.map((note, idx) => (<li key={idx}>{note}</li>))}</ul></div>)}{activeUpgradeOption.sampleCore && activeUpgradeOption.sampleCore.length > 0 && (<div className="mt-4 border border-border bg-background p-4"><p className="font-mono text-[11px] font-black uppercase tracking-wider text-primary">{activeUpgradeOption.sampleCoreTitle || "25-Card Sample Core"}</p><ul className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3 text-xs text-foreground">{activeUpgradeOption.sampleCore.map((item, idx) => (<li key={idx} className="font-mono">{item}</li>))}</ul></div>)}<div className="mt-5 flex flex-wrap items-center gap-3"><Link href={`/blog/${activeUpgradeOption.articleSlug}`} className="inline-flex min-h-10 items-center gap-2 border-2 border-primary bg-primary px-4 py-2 text-xs font-black text-primary-foreground transition hover:opacity-90">{activeUpgradeOption.articleLinkLabel} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>{activeUpgradeOption.pairedPreconSlug && activeUpgradeOption.pairedPreconName && (<Link href={`/deck-gallery/${activeUpgradeOption.pairedPreconSlug}`} className="inline-flex min-h-10 items-center gap-2 border-2 border-border bg-background px-4 py-2 text-xs font-black text-foreground transition hover:border-primary">Paired Precon: {activeUpgradeOption.pairedPreconName} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>)}{activeUpgradeOption.hasUpgradedList && upgradedDecklist.length > 0 && (<><button type="button" onClick={() => setShowUpgradedList((prev) => !prev)} className="inline-flex min-h-10 items-center gap-2 border-2 border-border bg-background px-4 py-2 text-xs font-black text-foreground transition hover:border-primary">{showUpgradedList ? "Hide Upgraded 100-Card Decklist" : "View Upgraded 100-Card Decklist"}</button><button type="button" onClick={handleCopyUpgradedList} className="inline-flex min-h-10 items-center gap-2 border-2 border-border bg-background px-4 py-2 text-xs font-black text-foreground transition hover:border-primary">{copiedUpgradedList ? <><Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> Copied Plaintext</> : <><Copy className="h-3.5 w-3.5" aria-hidden="true" /> Copy Upgraded Decklist</>}</button></>)}<button type="button" onClick={handleCopyUnmatchedCards} disabled={!shelfOwnedMap || unmatchedUpgradeCards.length === 0} className="inline-flex min-h-10 items-center gap-2 border-2 border-primary bg-primary/10 px-4 py-2 text-xs font-black text-primary transition hover:bg-primary hover:text-primary-foreground disabled:opacity-50">{copiedUnmatchedCards ? <><Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> Copied unmatched list!</> : <><Copy className="h-3.5 w-3.5" aria-hidden="true" /> {shelfOwnedMap ? `Copy unmatched list (review scans before buying · ${unmatchedUpgradeCount})` : "Unmatched unknown · sign in to My Shelf"}</>}</button></div>{activeUpgradeOption.hasUpgradedList && showUpgradedList && upgradedDecklist.length > 0 && (<div className="mt-5 border-2 border-border bg-background p-4"><div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2"><h3 className="text-sm font-black uppercase tracking-wider">Upgraded 100-Card Decklist ({activeUpgradeOption.tabLabel})</h3><span className="font-mono text-[11px] font-bold text-primary">Highlighted = Newly Added</span></div><ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3 text-xs">{upgradedDecklist.map((card, idx) => (<li key={`${card.name}-${idx}`} className={card.isNew ? "flex items-center justify-between border border-emerald-500 bg-emerald-50 px-2.5 py-1.5 font-bold text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-100" : "flex items-center justify-between border border-transparent px-2.5 py-1 text-foreground"}><span>{card.quantity} {card.name}</span>{card.isNew && <span className="ml-2 font-mono text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-300">NEW</span>}</li>))}</ul></div>)}</section>)}

          {activeUpgradeOption && shelfOwnedMap && unmatchedUpgradeCards.length > 0 && (
            <div className="mt-2 border border-border bg-muted/20 p-3 text-xs">
              <a
                href={tcgplayerMassEntryLink.href}
                target="_blank"
                rel={tcgplayerMassEntryLink.isTracked ? "sponsored noopener noreferrer" : "noopener noreferrer"}
                className="inline-flex min-h-10 items-center font-mono font-bold text-primary underline underline-offset-4"
              >
                Open TCGplayer Mass Entry
              </a>
              <p className="text-muted-foreground">
                Copy the unmatched list in the upgrade panel, then paste and review it on TCGplayer. Nothing is sent to the retailer until you paste it there.
                {tcgplayerMassEntryLink.isTracked ? " We may earn a commission from a purchase through this link." : " This link is untracked; we earn no commission from it."}
              </p>
            </div>
          )}

          {entry.id === "borg-cube-zero-dollar-collective" && (
            <section
              aria-label="Deck Strategy and Play Paths"
              className="mt-8 border-2 border-primary bg-card p-5 sm:p-7"
            >
              <p className="font-mono text-xs font-black uppercase tracking-[0.2em] text-primary">
                Borg Cube Gameplan
              </p>
              <h2 className="mt-2 text-xl font-black tracking-tight sm:text-2xl">
                Deck Strategy &amp; Play Paths
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
                Built around artifact-creature swarm and drain engines, this Esper collective turns every turn cycle into extra bodies, mana, and life loss while protecting your board through one-sided resets.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="border border-border bg-background p-4">
                  <p className="text-sm font-black">Unwinding Clock + Clock of Omens</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Untap your artifact army on every opponent&apos;s turn for relentless assimilation, mana generation, and instant-speed activation value.
                  </p>
                </div>
                <div className="border border-border bg-background p-4">
                  <p className="text-sm font-black">Tombstone Stairwell + Teysa Karlov + Marionette Master</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Convert recurring token creation and death triggers into an explosive aristocrat drain engine that punishes the entire table.
                  </p>
                </div>
                <div className="border border-border bg-background p-4">
                  <p className="text-sm font-black">Tempered Steel</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Pump your artifact drones and thopters into a lethal go-wide overrun force that closes games fast through combat.
                  </p>
                </div>
                <div className="border border-border bg-background p-4">
                  <p className="text-sm font-black">Asymmetrical Wipes + Teferi&apos;s Protection</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Reset opposing boards while your artifact collective survives unscathed, or phase out completely to dodge sweepers and lethal swings.
                  </p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/commander/borg-cube"
                  className="inline-flex items-center gap-2 border-2 border-primary bg-primary px-4 py-2.5 text-sm font-black text-primary-foreground transition hover:opacity-90"
                >
                  Interactive Tactical Dossier &amp; 8-Card Pivot
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/blog/borg-cube-22489-cards-zero-dollar-commander"
                  className="inline-flex items-center gap-2 border-2 border-border bg-background px-4 py-2.5 text-sm font-black text-foreground transition hover:border-primary"
                >
                  Read Full Article
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </section>
          )}

          <div className="mt-6 mb-6">
            <DeckPlaytestWidgets
              deckTitle={entry.title}
              cards={entry.main}
              makesItHumCount={makesItHum.length}
              {...(entryAny.slug ? { deckSlug: entryAny.slug } : {})}
              {...(entryAny.commander ? { commander: entryAny.commander } : {})}
              {...(entryAny.colors ? { colors: entryAny.colors } : {})}
              {...(entryAny.format ? { format: entryAny.format } : {})}
            />
          </div>
          <div className="mb-6"><MakesItHumSection picks={makesItHum} /></div>
          {(() => {
            const podState = loadPodWorkspace();
            const podHits = entry.main
              .map((card) => ({
                cardName: card.name,
                matches: matchCardAcrossPod(card.name, podState, podState.activeMemberId).filter(
                  (m) => m.badge !== "DO_NOT_SUGGEST" && m.availableQty > 0
                ),
              }))
              .filter((row) => row.matches.length > 0)
              .slice(0, 8);
            if (podHits.length === 0) return null;
            return (
              <div className="mb-6 border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">
                    POD PREVIEW · SAMPLE DATA ONLY
                  </div>
                  <Link
                    href="/trade-pod"
                    className="font-mono text-[10px] font-bold uppercase tracking-wider text-primary hover:underline"
                  >
                    Open Pod Trade Desk →
                  </Link>
                </div>
                <p className="mt-2 text-[10px] text-muted-foreground">This legacy panel reads browser-local demo workspace data; it is not connected to private Supabase inventories or live member accounts.</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {podHits.map((hit) => (
                    <span
                      key={hit.cardName}
                      className="border border-border bg-background px-2.5 py-1 font-mono text-[11px]"
                    >
                      <span className="font-semibold text-foreground">{hit.cardName}:</span>{" "}
                      {hit.matches
                        .map((m) => `${m.memberName} (${m.availableQty} · ${m.setCode})`)
                        .join(", ")}
                    </span>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>

        {tunedChildren.length > 0 && (
          <section
            aria-label="Separate tuned child revisions"
            className="mt-8 border-2 border-primary bg-card p-5 sm:p-7"
          >
            <h2 className="text-xl font-black tracking-tight sm:text-2xl">
              Separate tuned child revision{tunedChildren.length === 1 ? "" : "s"}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
              These are proposed, unplayed tuned-casual builds. They do not edit
              this parent’s saved list, and no collection or ownership match is
              claimed.
            </p>
            <ul className="mt-4 grid gap-3">
              {tunedChildren.map(child => (
                <li key={child.childSlug} className="border border-border bg-background p-4">
                  <Link
                    href={`/deck-gallery/child/${child.childSlug}`}
                    className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-primary underline-offset-4 hover:underline"
                  >
                    {child.title} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {child.validation.mainCount} main + {child.validation.commanderCount} command-zone card · Proposed · unplayed
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {similarDecks.length > 0 && (
          <section
            aria-label="Similar Decks"
            className="mt-8 border-2 border-border bg-card p-5 sm:p-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <h2 className="text-xl font-black tracking-tight">Similar Decks</h2>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Matched by shared colors, format, or tags
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {similarDecks.map(({ candidate, candMeta }) => {
                const slug = (candidate as any).slug || candidate.id;
                return (
                  <Link
                    key={candidate.id}
                    href={`/deck-gallery/${slug}`}
                    className="flex flex-col justify-between border-2 border-border bg-background p-4 transition-colors hover:border-primary"
                  >
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase text-primary">
                        {candMeta.formatLabel}
                      </span>
                      <h3 className="mt-1.5 text-sm font-bold leading-snug">
                        {candidate.title}
                      </h3>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-border pt-2 font-mono text-[11px] text-muted-foreground">
                      <span>{candidate.mainCopies} main</span>
                      <span className="font-bold text-primary">View deck →</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        <footer className="mt-8 border-t-2 border-border pt-4 text-xs leading-5 text-muted-foreground">
          Representative card images are loaded from{" "}
          <a
            href="https://scryfall.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            Scryfall
          </a>
          ; card imagery © Wizards of the Coast. Images do not identify a
          specific printing or imply ownership. The saved source rows remain the
          reference for the exact list. Owned coverage, when shown, is loaded only
          from your authenticated private inventory in this tab. Pod results above
          are labeled sample data and are not live member holdings.
        </footer>

        <nav
          aria-label="More Deck Gallery pages"
          className="mt-8 flex flex-wrap gap-3 border-t-2 border-border pt-5"
        >
          <Link
            href={backHrefWithState}
            className="inline-flex min-h-11 items-center gap-2 border-2 border-border bg-card px-4 py-2 text-xs font-bold hover:border-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to{" "}
            {backHref === "/deck-gallery/robogles"
              ? "Robogles showcase"
              : backHref === "/deck-gallery/wip"
                ? "WIP & Offbeat"
                : "Deck Gallery"}
          </Link>
          <Link
            href={allGalleryHref}
            className="inline-flex min-h-11 items-center gap-2 border-2 border-border bg-card px-4 py-2 text-xs font-bold hover:border-primary"
          >
            Browse all decks{" "}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/deck-workshop"
            className="inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary/10 px-4 py-2 text-xs font-bold text-primary hover:bg-primary hover:text-primary-foreground"
          >
            <Wrench className="h-4 w-4" aria-hidden="true" />
            Open in Workshop
          </Link>
        </nav>
        <p className="mt-6 border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
          A precon-inspired visual layout for this saved list—not an official
          preconstructed deck, format certification, or claim that the source is
          complete. Card names, quantities, order, and main/sideboard separation
          stay as saved.
        </p>
      </div>
    </main>
  );
}

function Stat({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="border border-border bg-background p-3">
      <p className="font-mono text-[10px] font-black uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-bold">{value}</p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">{detail}</p>
    </div>
  );
}

export default function DeckGalleryDetail({
  params,
}: {
  params: { deckId: string };
}) {
  const [entries, setEntries] = useState<DeckGalleryEntry[] | null>(null);
  const [tunedChildren, setTunedChildren] = useState<DeckGalleryTunedChild[]>([]);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Loading deck page · Deck Gallery | MTG Tracker";
    setTunedChildren([]);
    let active = true;
    Promise.all([
      loadDeckGallery(),
      loadDeckGalleryTunedChildren()
        .then(payload => payload.children)
        .catch(() => [] as DeckGalleryTunedChild[]),
    ])
      .then(([payload, children]) => {
        if (active) {
          setEntries(payload.entries);
          setTunedChildren(children);
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setLoadError(
            reason instanceof Error
              ? reason.message
              : "Deck Gallery is temporarily unavailable."
          );
        }
      });
    return () => {
      active = false;
      document.title = previousTitle;
    };
  }, [params.deckId]);

  const entry = entries?.find(
    candidate => candidate.id === params.deckId || candidate.slug === params.deckId
  );
  useEffect(() => {
    if (entry) document.title = `${entry.title} · Deck Gallery | MTG Tracker`;
  }, [entry?.title]);

  if (loadError) {
    return (
      <main className="container min-h-[60vh] py-12">
        <h1 className="text-3xl font-black">Deck page unavailable</h1>
        <p
          className="mt-3 text-sm leading-6 text-muted-foreground"
          role="alert"
        >
          {loadError}
        </p>
        <Link
          href="/deck-gallery"
          className="mt-6 inline-flex min-h-11 items-center gap-2 text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Deck Gallery
        </Link>
      </main>
    );
  }
  if (!entries) {
    return (
      <main className="container min-h-[60vh] py-12">
        <p
          className="border-2 border-border bg-card p-5 text-sm text-muted-foreground"
          role="status"
        >
          Loading approved public deck list…
        </p>
      </main>
    );
  }
  if (!entry) {
    return (
      <main className="container min-h-[60vh] py-12">
        <h1 className="text-3xl font-black">Deck page not found</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          This list is not in the public Deck Gallery.
        </p>
        <Link
          href="/deck-gallery"
          className="mt-6 inline-flex min-h-11 items-center gap-2 text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Deck Gallery
        </Link>
      </main>
    );
  }
  return (
    <DeckGalleryDetailView
      entry={entry}
      tunedChildren={tunedChildren.filter(
        child => child.parentHref === `/deck-gallery/${params.deckId}`
      )}
    />
  );
}
