import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, Download, ExternalLink } from "lucide-react";
import { Link } from "wouter";
import { CardImageZoom } from "@/components/CardImageZoom";
import { cardIndexHref } from "@/components/CardIndexLink";
import { DeckExportPanel } from "@/components/DeckExportPanel";
import { BuyOnlinePanel } from "@/components/BuyOnlinePanel";
import { MakesItHumSection } from "@/components/MakesItHumSection";
import { DeckPlaytestWidgets } from "@/components/DeckPlaytestWidgets";
import { getMakesItHumMap } from "@/lib/makesItHum";
import { loadDeckGallery } from "@/lib/deckGallery"; import { getDeckGalleryCardImageUri } from "@/lib/deckGalleryImageUris"; import { getMarketCardImageUrls } from "@/lib/marketCardArtLookup"; function scryfallNormalUrl(cardName: string): string { return `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(cardName)}&format=image&version=normal`; }
import {
  computeUnmatchedCards,
  computeOwnedDeckCount,
  formatTcgplayerMassEntry,
} from "@/lib/shelfInventoryMatcher";
import { privateInventoryOwnedMap } from "@/lib/privateInventory";
import { usePrivateInventory } from "@/contexts/PrivateInventoryContext";
import { buildTcgplayerCardSearchUrl } from "@/lib/affiliateLinks";
import {
  buildUnifiedBattleBox,
  toRetroBattleBoxDeck,
} from "@/lib/unifiedBattleBox";
import {
  deckListText,
  getRetroBattleBoxStats,
  retroBattleBoxDecks,
  type RetroBattleBoxDeck,
} from "@/lib/retroBattleBox";
import {
  battleBoxDeckPath,
  battleBoxOracleText,
  battleBoxPackageRows,
  battleBoxReferences,
  battleBoxStrategy,
  findBattleBoxDeck,
} from "@/lib/battleBoxStrategy";

export default function BattleBoxDeckDetail({
  params,
}: {
  params: { deckId: string };
}) {
  const staticDeck = findBattleBoxDeck(params.deckId);
  const syncUnifiedDeck = React.useMemo(() => {
    if (staticDeck) return null;
    const targetId = decodeURIComponent(params.deckId);
    const match = buildUnifiedBattleBox(null).withOtherAll.find(
      (entry) => entry.id === params.deckId || entry.id === targetId
    );
    return match ? toRetroBattleBoxDeck(match) : null;
  }, [params.deckId, staticDeck]);

  const [galleryDeck, setGalleryDeck] = useState<RetroBattleBoxDeck | null>(null);
  const [loadingGallery, setLoadingGallery] = useState(false);

  useEffect(() => {
    if (staticDeck || syncUnifiedDeck) {
      setGalleryDeck(null);
      setLoadingGallery(false);
      return;
    }
    let cancelled = false;
    setLoadingGallery(true);
    loadDeckGallery()
      .then((galleryPayload) => {
        if (cancelled) return;
        const targetId = decodeURIComponent(params.deckId);
        const matched = buildUnifiedBattleBox(galleryPayload).withOtherAll.find(
          (entry) => entry.id === params.deckId || entry.id === targetId
        );
        setGalleryDeck(matched ? toRetroBattleBoxDeck(matched) : null);
      })
      .catch(() => {
        if (!cancelled) setGalleryDeck(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingGallery(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params.deckId, staticDeck, syncUnifiedDeck]);

  const deck = staticDeck ?? syncUnifiedDeck ?? galleryDeck;
  const [view, setView] = useState<"visual" | "list">("visual");
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null); const [liveImages, setLiveImages] = useState<Record<string, string>>({}); useEffect(() => { if (!deck) return; const names = new Set<string>(); for (const group of deck.groups) { for (const card of group.cards) { names.add(card.name); } } const bridge = "commanderBridge" in deck ? (deck as { commanderBridge?: { groups: Array<{ cards: Array<{ name: string }> }> } }).commanderBridge : undefined; if (bridge?.groups) { for (const group of bridge.groups) { for (const card of group.cards) { names.add(card.name); } } } const missing = Array.from(names).filter((name) => { const ref = battleBoxReferences[name]; const refImage = ref?.image_uris?.normal ?? ref?.card_faces?.[0]?.image_uris?.normal ; return !refImage && !getDeckGalleryCardImageUri(name, "normal"); }); if (!missing.length) return; let cancelled = false; for (const name of missing) { getMarketCardImageUrls(name).then((urls) => { if (cancelled || !urls) return; const resolved = urls.normal ?? urls.small; if (resolved) { setLiveImages((prev) => (prev[name] === resolved ? prev : { ...prev, [name]: resolved })); } }); } return () => { cancelled = true; }; }, [deck]);
  const { snapshot: privateInventory } = usePrivateInventory();
  const ownedMap = React.useMemo(() => privateInventoryOwnedMap(privateInventory), [privateInventory]);

  useEffect(() => {
    setView("visual");
    setCopiedFormat(null);
  }, [params.deckId]);

  useEffect(() => {
    const title = document.title;
    document.title = `${deck?.name ?? (loadingGallery ? "Loading deck" : "Deck not found")} · Retro Battle Box | MTG Sets Tracker`;
    return () => {
      document.title = title;
    };
  }, [deck, loadingGallery]);

  if (!deck) {
    if (loadingGallery) {
      return (
        <main className="mx-auto min-h-[60vh] max-w-4xl px-4 py-12">
          <h1 className="text-3xl font-black">Loading Battle Box deck…</h1>
          <p className="mt-4 text-muted-foreground">
            Resolving deck list, engine cards, and Goldfish Bench.
          </p>
        </main>
      );
    }
    return (
      <main className="mx-auto min-h-[60vh] max-w-4xl px-4 py-12">
        <h1 className="text-3xl font-black">Battle Box deck not found</h1>
        <p className="mt-4 text-muted-foreground">
          Choose one of the shared lists from the Retro Battle Box.
        </p>
        <Link
          href="/battle-box"
          className="mt-6 inline-flex min-h-11 items-center text-primary underline"
        >
          Back to the Battle Box
        </Link>
      </main>
    );
  }

  const makesItHumMap = getMakesItHumMap(deck.engines);
  const strategy = battleBoxStrategy(deck);
  const allCards = deck.groups.flatMap((group) => group.cards);
  const ownedMatch = computeOwnedDeckCount(allCards, ownedMap);
  const unmatchedCards = ownedMap ? computeUnmatchedCards(allCards, ownedMap) : [];
  const unmatchedCopyCount = unmatchedCards.reduce((sum, card) => sum + card.quantity, 0);
  const total = allCards.reduce((sum, card) => sum + card.quantity, 0);
  const landCount = deck.groups
    .filter((group) => group.label.toLowerCase().includes("land"))
    .flatMap((group) => group.cards)
    .reduce((sum, card) => sum + card.quantity, 0);
  const nonlandCount = Math.max(0, total - landCount);
  const safeTotal = Math.max(total, 1);
  const copyWarnings = getRetroBattleBoxStats([deck]).copyLimitWarnings;
  const houseRule = "houseRule" in deck ? deck.houseRule : null;
  type CommanderBridge = { commander: string; status: string; groups: Array<{ label: string; expected: number; cards: Array<{ name: string; quantity: number }> }> }; const commanderBridge: CommanderBridge | null = "commanderBridge" in deck ? ((deck as { commanderBridge?: CommanderBridge }).commanderBridge ?? null) : null;

  function download() {
    if (!deck) return;
    const url = URL.createObjectURL(
      new Blob([deckListText(deck)], { type: "text/plain;charset=utf-8" })
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${deck.id}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function copyRemoteFormat(format: "plaintext" | "moxfield" | "cockatrice") {
    const lines = allCards.map((card) => `${card.quantity} ${card.name}`);
    const payload =
      format === "cockatrice"
        ? `//Main\n${lines.join("\n")}`
        : lines.join("\n");
    navigator.clipboard?.writeText(payload).then(() => {
      setCopiedFormat(format);
      window.setTimeout(() => {
        setCopiedFormat((prev) => (prev === format ? null : prev));
      }, 2000);
    });
  }

  function copyUnmatchedTcgplayer() {
    if (!ownedMap) return;
    const payload = formatTcgplayerMassEntry(unmatchedCards);
    if (!payload) return;
    navigator.clipboard?.writeText(payload).then(() => {
      setCopiedFormat("tcgplayer-unmatched");
      window.setTimeout(() => {
        setCopiedFormat((prev) => (prev === "tcgplayer-unmatched" ? null : prev));
      }, 2000);
    });
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-8 sm:py-10">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs font-bold"
        >
          <Link
            href="/"
            className="min-h-11 content-center text-primary hover:underline"
          >
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href="/battle-box#deck-library"
            className="inline-flex min-h-11 items-center gap-1 text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Retro Battle Box
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{deck.name}</span>
        </nav>
        <article className="border-2 border-border bg-card">
          <header className="border-b border-border bg-primary/5 p-5 sm:p-7">
            <p className="font-mono text-xs font-black uppercase tracking-widest text-primary">
              Shared Battle Box · casual 1v1 · non-Commander
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">
              {deck.name}
            </h1>
            <p className="mt-3 text-base text-muted-foreground">
              {deck.subtitle} · {deck.era}
            </p>
            <div className="mt-5 border-l-4 border-primary bg-background p-4">
              <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                The game plan
              </p>
              <p className="mt-2 max-w-4xl text-sm leading-7">
                {strategy?.plan ?? deck.summary}
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="border border-border bg-background px-3 py-2">
                <strong>{total}</strong> card copies
              </span>
              <span className="border border-border bg-background px-3 py-2">
                {deck.colorLabel}
              </span>
              <span className="border border-border bg-background px-3 py-2">
                {deck.archetype}
              </span>
              {ownedMatch ? (
                <span className="border border-emerald-700/40 bg-emerald-600/10 px-3 py-2">
                  <strong>{Math.round((ownedMatch.owned / ownedMatch.total) * 100)}%</strong> confirmed owned · {ownedMatch.owned}/{ownedMatch.total} copies · {unmatchedCopyCount} unmatched (unknown)
                </span>
              ) : (
                <Link href="/shelf" className="border border-border bg-background px-3 py-2 text-muted-foreground underline">
                  Ownership unknown · sign in to My Shelf
                </Link>
              )}
            </div>
            <div
              className="mt-4 max-w-md"
              aria-label={`${nonlandCount} nonland cards and ${landCount} lands`}
            >
              <div
                className="flex h-3 overflow-hidden rounded-sm border border-border bg-background"
                title={`${nonlandCount} nonland cards / ${landCount} lands`}
              >
                <span
                  className="bg-primary"
                  style={{ width: `${(nonlandCount / safeTotal) * 100}%` }}
                />
                <span
                  className="bg-muted-foreground/45"
                  style={{ width: `${(landCount / safeTotal) * 100}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between font-mono text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                <span>{nonlandCount} nonlands</span>
                <span>{landCount} lands</span>
                <span>{total} cards</span>
              </div>
            </div>
            <p className="mt-4 text-xs leading-6 text-muted-foreground">
              <strong className="text-foreground">
                Site creator &amp; curator: Kris Aguero.
              </strong>{" "}
              Shared source: {deck.sourceTitle}. This is the same static list
              for every visitor; it does not describe anyone’s collection or
              ownership.
            </p>
            <nav aria-label="Jump to deck sections" className="mt-4 flex flex-wrap gap-2">
              <a
                href="#battle-box-cards"
                className="inline-flex min-h-9 items-center border-2 border-primary bg-primary/10 px-3 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-primary hover:bg-primary hover:text-primary-foreground"
              >
                Visual Spoiler &amp; Decklist ↓
              </a>
              <a
                href="#battle-box-tools"
                className="inline-flex min-h-9 items-center border border-border bg-background px-3 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider hover:border-primary"
              >
                Engine, Goldfish &amp; Export ↓
              </a>
              <a
                href="#source-list"
                className="inline-flex min-h-9 items-center border border-border bg-background px-3 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider hover:border-primary"
              >
                Original List ↓
              </a>
              {deck.rareSeasoning && (
                <a
                  href="#rare-upgrade-ideas"
                  className="inline-flex min-h-9 items-center border border-primary/50 bg-primary/5 px-3 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-primary hover:border-primary"
                >
                  Optional rare upgrade ideas ↓
                </a>
              )}
            </nav>
          </header>
          <div className="border-b border-border p-4 sm:p-6">
            <div className="flex flex-wrap justify-between gap-3">
              <div
                role="group"
                aria-label={`${deck.name} deck view`}
                className="flex flex-wrap gap-2"
              >
                {(["visual", "list"] as const).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={view === mode}
                    aria-controls="battle-box-cards"
                    onClick={() => setView(mode)}
                    className={`min-h-11 border-2 px-4 py-2 font-mono text-xs font-black uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${view === mode ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}
                  >
                    {mode === "visual" ? "Visual spoiler" : "Readable decklist"}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={download}
                className="inline-flex min-h-11 items-center gap-2 border-2 border-border px-3 py-2 text-xs font-bold hover:border-primary"
              >
                <Download className="h-4 w-4" /> Download source list
              </button>
            </div>
            <p className="mt-4 text-xs leading-6 text-muted-foreground">
              Strategy packages explain how the supplied cards work together.
              Every source row appears once; repeated rows retain their
              quantities and proxy labels. Representative Scryfall editions are
              not a claim about the submitted printing or ownership. Select art
              to enlarge it; card names open internal MTG Tracker profiles.
              Separate TCGplayer searches may earn a commission when affiliate
              tracking is enabled; Scryfall remains a secondary printing and
              rules reference.
            </p>
            <nav
              aria-label="Strategy packages"
              className="mt-4 flex flex-wrap gap-2"
            >
              {strategy
                ? strategy.packages.map(group => (
                    <a
                      key={group.id}
                      href={`#package-${group.id}`}
                      className="inline-flex min-h-11 items-center border border-border px-3 py-2 text-xs font-bold hover:border-primary"
                    >
                      {group.title}
                    </a>
                  ))
                : deck.groups.map((group, idx) => (
                    <a
                      key={group.label}
                      href={`#package-group-${idx}`}
                      className="inline-flex min-h-11 items-center border border-border px-3 py-2 text-xs font-bold hover:border-primary"
                    >
                      {group.label}
                    </a>
                  ))}
              <a
                href="#source-list"
                className="inline-flex min-h-11 items-center border border-border px-3 py-2 text-xs font-bold hover:border-primary"
              >
                Original list order
              </a>
            </nav>
          </div>
          <div
            id="battle-box-cards"
            data-view={view}
            className="scroll-mt-24 space-y-8 p-4 sm:p-6"
          >
            {strategy
              ? strategy.packages.map((group, packageIndex) => {
                  const rows = battleBoxPackageRows(deck, group);
                  return (
                    <section
                      key={group.id}
                      id={`package-${group.id}`}
                      className="scroll-mt-24"
                      aria-labelledby={`heading-${group.id}`}
                    >
                      <header className="border-b-2 border-border pb-4">
                        <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                          Package {String(packageIndex + 1).padStart(2, "0")} ·{" "}
                          {rows.reduce((sum, card) => sum + card.quantity, 0)}{" "}
                          copies
                        </p>
                        <h2
                          id={`heading-${group.id}`}
                          className="mt-2 text-2xl font-black"
                        >
                          {group.title}
                        </h2>
                        <p className="mt-3 max-w-4xl text-sm leading-7 text-muted-foreground">
                          {group.intro}
                        </p>
                      </header>
                      <div
                        className={
                          view === "visual"
                            ? "mt-4 grid grid-cols-2 items-start gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5"
                            : "mt-4 divide-y divide-border"
                        }
                      >
                        {rows.map(card => {
                          const ref = battleBoxReferences[card.name];
                          const image =
                            ref?.image_uris?.normal ??
                            ref?.card_faces?.[0]?.image_uris?.normal ?? getDeckGalleryCardImageUri(card.name, "normal") ?? liveImages[card.name];
                          const humPick = makesItHumMap.get(card.name.trim().toLowerCase());
                          const buyLink = buildTcgplayerCardSearchUrl(card.name, "battle-box-card");
                          return (
                            <article
                              key={card.sourceKey}
                              data-source-row={card.sourceKey}
                              className={
                                view === "visual"
                                  ? (humPick ? "min-w-0 border border-primary ring-2 ring-primary/60 bg-primary/5" : "min-w-0 border border-border bg-background")
                                  : (humPick ? "min-w-0 border-t border-primary ring-2 ring-primary/60 bg-primary/5 py-4" : "min-w-0 border-t border-border py-4")
                              }
                            >
                              {view === "visual" && (
                                <div className="aspect-[488/680] bg-muted">
                                  <CardImageZoom src={image} fallbackSrc={[scryfallNormalUrl(card.name)]} alt={card.name} />
                                </div>
                              )}
                              <div
                                className={
                                  view === "visual" ? "min-w-0 p-3" : "min-w-0"
                                }
                              >
                                <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                                  <span className="border border-border px-1.5 py-0.5">
                                    {card.quantity}×
                                  </span>
                                  {card.proxy && (
                                    <span className="border border-amber-700/40 bg-amber-500/10 px-1.5 py-0.5 text-amber-800 dark:text-amber-300">
                                      Source proxy
                                    </span>
                                  )}
                                  {humPick && (<span title={humPick.reason} className="inline-block bg-primary px-1.5 py-0.5 font-mono text-[9px] font-black uppercase tracking-wider text-primary-foreground">Makes it hum</span>)}
                                </div>
                                <h3 className="mt-2 break-words text-sm font-black leading-5">
                                  <Link
                                    href={cardIndexHref(card.name)}
                                    aria-label={`Open ${card.name} in MTG Tracker`}
                                    className="hover:text-primary hover:underline"
                                  >
                                    {card.name}
                                  </Link>
                                </h3>
                                <p className="mt-2 text-xs leading-6 text-muted-foreground">
                                  {card.role}
                                </p>
                                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold">
                                  <a
                                    href={buyLink.href}
                                    target="_blank"
                                    rel={buyLink.isTracked ? "sponsored noopener noreferrer" : "noopener noreferrer"}
                                    aria-label={`Buy ${card.name} on TCGplayer`}
                                    className="inline-flex min-h-9 items-center gap-1 text-primary underline"
                                  >
                                    Buy on TCGplayer <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                  <a
                                    href={ref?.scryfall_uri ?? `https://scryfall.com/search?q=${encodeURIComponent(`!"${card.name}"`)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-9 items-center text-muted-foreground underline"
                                  >
                                    {ref ? "Scryfall printing reference" : "Scryfall search"}
                                  </a>
                                </div>
                                <details className="mt-1 text-xs leading-6">
                                  <summary className="min-h-9 cursor-pointer content-center font-bold text-primary">
                                    Rules evidence
                                  </summary>
                                  <p className="mt-2 whitespace-pre-line break-words text-muted-foreground">
                                    {battleBoxOracleText(ref) ||
                                      (ref?.type_line.includes("Basic Land")
                                        ? "Basic land · intrinsic mana ability follows its land subtype."
                                        : "Rules text unavailable. No ability inferred.")}
                                  </p>
                                </details>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  );
                })
              : deck.groups.map((group, groupIndex) => (
                  <section
                    key={group.label}
                    id={`package-group-${groupIndex}`}
                    className="scroll-mt-24"
                    aria-labelledby={`heading-group-${groupIndex}`}
                  >
                    <header className="border-b-2 border-border pb-4">
                      <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                        Group {String(groupIndex + 1).padStart(2, "0")} ·{" "}
                        {group.cards.reduce((sum, card) => sum + card.quantity, 0)}{" "}
                        copies
                      </p>
                      <h2
                        id={`heading-group-${groupIndex}`}
                        className="mt-2 text-2xl font-black"
                      >
                        {group.label}
                      </h2>
                    </header>
                    <div
                      className={
                        view === "visual"
                          ? "mt-4 grid grid-cols-2 items-start gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5"
                          : "mt-4 divide-y divide-border"
                      }
                    >
                      {group.cards.map((card, cardIdx) => {
                        const ref = battleBoxReferences[card.name];
                        const image =
                          ref?.image_uris?.normal ??
                          ref?.card_faces?.[0]?.image_uris?.normal ?? getDeckGalleryCardImageUri(card.name, "normal") ?? liveImages[card.name];
                        const humPick = makesItHumMap.get(card.name.trim().toLowerCase());
                        const buyLink = buildTcgplayerCardSearchUrl(card.name, "battle-box-card");
                        return (
                          <article
                            key={`${group.label}-${card.name}-${cardIdx}`}
                            className={
                              view === "visual"
                                ? (humPick ? "min-w-0 border border-primary ring-2 ring-primary/60 bg-primary/5" : "min-w-0 border border-border bg-background")
                                : (humPick ? "min-w-0 border-t border-primary ring-2 ring-primary/60 bg-primary/5 py-4" : "min-w-0 border-t border-border py-4")
                            }
                          >
                            {view === "visual" && (
                              <div className="aspect-[488/680] bg-muted">
                                <CardImageZoom src={image} fallbackSrc={[scryfallNormalUrl(card.name)]} alt={card.name} />
                              </div>
                            )}
                            <div
                              className={
                                view === "visual" ? "min-w-0 p-3" : "min-w-0"
                              }
                            >
                              <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                                <span className="border border-border px-1.5 py-0.5">
                                  {card.quantity}×
                                </span>
                                {card.proxy && (
                                  <span className="border border-amber-700/40 bg-amber-500/10 px-1.5 py-0.5 text-amber-800 dark:text-amber-300">
                                    Source proxy
                                  </span>
                                )}
                                {humPick && (<span title={humPick.reason} className="inline-block bg-primary px-1.5 py-0.5 font-mono text-[9px] font-black uppercase tracking-wider text-primary-foreground">Makes it hum</span>)}
                              </div>
                              <h3 className="mt-2 break-words text-sm font-black leading-5">
                                <Link
                                  href={cardIndexHref(card.name)}
                                  aria-label={`Open ${card.name} in MTG Tracker`}
                                  className="hover:text-primary hover:underline"
                                >
                                  {card.name}
                                </Link>
                              </h3>
                              {humPick && (
                                <p className="mt-2 text-xs leading-6 text-muted-foreground">
                                  {humPick.reason}
                                </p>
                              )}
                              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold">
                                <a
                                  href={buyLink.href}
                                  target="_blank"
                                  rel={buyLink.isTracked ? "sponsored noopener noreferrer" : "noopener noreferrer"}
                                  aria-label={`Buy ${card.name} on TCGplayer`}
                                  className="inline-flex min-h-9 items-center gap-1 text-primary underline"
                                >
                                  Buy on TCGplayer <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                </a>
                                <a
                                  href={ref?.scryfall_uri ?? `https://scryfall.com/search?q=${encodeURIComponent(`!"${card.name}"`)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-9 items-center text-muted-foreground underline"
                                >
                                  {ref ? "Scryfall printing reference" : "Scryfall search"}
                                </a>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                ))}
          </div>
          <div id="battle-box-tools" className="scroll-mt-24 border-t-2 border-border">
            {(deck.warnings.length > 0 || copyWarnings.length > 0 || houseRule) && (
              <div className="space-y-4 border-b border-border p-4 sm:p-6">
                {(deck.warnings.length > 0 || copyWarnings.length > 0) && (
                  <aside
                    className="border-l-4 border-amber-600 bg-amber-500/10 p-4 text-sm leading-6"
                    aria-label="Source-list review notes"
                  >
                    <h2 className="font-bold">Source-list review notes</h2>
                    {deck.warnings.map(warning => (
                      <p key={warning} className="mt-2">
                        {warning}
                      </p>
                    ))}
                    {copyWarnings.map(warning => (
                      <p key={warning.card} className="mt-2">
                        {warning.copies} copies of {warning.card}; the supplied list
                        exceeds the usual four-copy constructed limit.
                      </p>
                    ))}
                    <p className="mt-2">
                      Names, quantities, and source proxy annotations are preserved,
                      not silently corrected.
                    </p>
                  </aside>
                )}
                {houseRule && (
                  <aside
                    className="border-2 border-primary/40 bg-background p-4 text-sm leading-6"
                    aria-label="Optional house-rule overlay"
                  >
                    <h2 className="font-bold">
                      Optional house-rule overlay · not card text or part of the{" "}
                      {total}
                    </h2>
                    <p className="mt-2">
                      <strong>Boss:</strong> {houseRule.bossCard}
                    </p>
                    <p>
                      <strong>Overlay activation:</strong> {houseRule.activation}
                    </p>
                    <p>
                      <strong>Secret objective:</strong> {houseRule.objective}
                    </p>
                    <p>
                      <strong>Trigger:</strong> {houseRule.trigger}
                    </p>
                    <p>
                      <strong>Reward:</strong> {houseRule.reward}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {houseRule.rulesNote}
                    </p>
                  </aside>
                )}
              </div>
            )}
            <MakesItHumSection picks={deck.engines} />
            {commanderBridge && (
              <section className="border-b border-border bg-primary/5 p-4 sm:p-6" aria-labelledby="commander-companion-heading">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-4xl">
                    <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Connected Commander path</p>
                    <h2 id="commander-companion-heading" className="mt-2 text-2xl font-black sm:text-3xl">{commanderBridge.commander} companion shell</h2>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">The 60-card Battle Box list stays intact above. This separate Commander view expands its play pattern into a proposed 100-card singleton shell for visualization and future tuning.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="border border-border bg-background px-3 py-2"><strong className="block text-xl font-black text-primary">100</strong><span className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">cards incl. commander</span></div>
                    <div className="border border-border bg-background px-3 py-2"><strong className="block text-xl font-black text-primary">{commanderBridge.groups.length}</strong><span className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">visual groups</span></div>
                  </div>
                </div>
                <p className="mt-4 border-l-4 border-amber-600 bg-amber-500/10 p-3 text-xs leading-5 text-muted-foreground"><strong className="text-foreground">{commanderBridge.status}.</strong> Exact printings, color identity, format legality, ownership, and market records are not inferred from this editorial bridge.</p>
                <div className="mt-5 grid gap-4 lg:grid-cols-2">
                  {commanderBridge.groups.map((group, groupIndex) => (
                    <section key={group.label} className="border border-border bg-background p-4" aria-labelledby={`commander-group-${groupIndex}`}>
                      <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2">
                        <h3 id={`commander-group-${groupIndex}`} className="font-mono text-xs font-black uppercase tracking-widest">{group.label}</h3>
                        <span className="font-mono text-[10px] font-bold text-muted-foreground">{group.expected} copies</span>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {group.cards.map(card => {
                          const ref = battleBoxReferences[card.name];
                          const buyLink = buildTcgplayerCardSearchUrl(card.name, "battle-box-card");
                          const image = ref?.image_uris?.normal ?? ref?.card_faces?.[0]?.image_uris?.normal ?? getDeckGalleryCardImageUri(card.name, "normal") ?? liveImages[card.name];
                          return (
                            <article key={`${group.label}-${card.name}`} className="min-w-0 border border-border bg-card">
                              <div className="aspect-[488/680] bg-muted"><CardImageZoom src={image} fallbackSrc={[scryfallNormalUrl(card.name)]} alt={card.name} /></div>
                              <div className="p-2">
                                <Link href={cardIndexHref(card.name)} aria-label={`Open ${card.name} in MTG Tracker`} className="text-xs font-black leading-4 hover:text-primary hover:underline">{card.name}</Link>
                                <p className="mt-1 font-mono text-[10px] text-muted-foreground">{card.quantity}× · proposed companion</p>
                                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-semibold">
                                  <a href={buyLink.href} target="_blank" rel={buyLink.isTracked ? "sponsored noopener noreferrer" : "noopener noreferrer"} aria-label={`Buy ${card.name} on TCGplayer`} className="inline-flex items-center gap-1 text-primary underline">Buy on TCGplayer <ExternalLink className="h-3 w-3" aria-hidden="true" /></a>
                                  <a href={ref?.scryfall_uri ?? `https://scryfall.com/search?q=${encodeURIComponent(`!"${card.name}"`)}`} target="_blank" rel="noopener noreferrer" className="text-muted-foreground underline">Scryfall reference</a>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              </section>
            )}
            <DeckPlaytestWidgets deckTitle={deck.name} cards={allCards} makesItHumCount={deck.engines.length} />
            <div className="border-b border-border p-4 sm:p-6">
              <BuyOnlinePanel cards={allCards} sourceLabel="Shared Battle Box source list." proxyHelpHref="/battle-box-proxy-print" />
              <div className="my-4 border border-border bg-background p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                      Remote Play Export
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Copy this list in two clicks for SpellTable, Moxfield, or Cockatrice.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: "plaintext", label: "Plaintext" },
                        { id: "moxfield", label: "Moxfield" },
                        { id: "cockatrice", label: "Cockatrice //Main" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => copyRemoteFormat(opt.id)}
                        className="inline-flex min-h-10 items-center gap-1.5 border-2 border-border bg-card px-3 py-2 font-mono text-[10px] font-black uppercase hover:border-primary"
                      >
                        {copiedFormat === opt.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedFormat === opt.id ? "Copied!" : opt.label}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={copyUnmatchedTcgplayer}
                      disabled={!ownedMap || unmatchedCards.length === 0}
                      className="inline-flex min-h-10 items-center gap-1.5 border-2 border-primary bg-primary/10 px-3 py-2 font-mono text-[10px] font-black uppercase text-primary hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
                    >
                      {copiedFormat === "tcgplayer-unmatched" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {copiedFormat === "tcgplayer-unmatched"
                          ? "Copied!"
                          : ownedMap
                            ? `Copy unmatched list (review scans before buying · ${unmatchedCopyCount})`
                            : "Unmatched unknown · sign in to My Shelf"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
              <DeckExportPanel
                filename={`${deck.id}-battle-box`}
                sections={{
                  main: allCards.map(card => ({ name: card.name, quantity: card.quantity })),
                }}
                sourceNote="This is the supplied non-Commander Battle Box list. Source proxy labels, repeated rows, and warnings are preserved; no card availability or legality is asserted."
              />
            </div>
          </div>
          <section
            id="source-list"
            className="scroll-mt-24 border-t-2 border-border p-4 sm:p-6"
          >
            <h2 className="text-2xl font-black">Original list order</h2>
            <p className="mt-2 text-xs leading-6 text-muted-foreground">
              An unchanged reference for the source categories, quantities, and
              annotations. Strategy grouping above is editorial, not a deck
              modification.
            </p>
            <details className="mt-4">
              <summary className="min-h-11 cursor-pointer content-center font-bold text-primary">
                Show original source list · {total} copies
              </summary>
              <pre className="mt-3 overflow-x-auto border border-border bg-background p-4 text-xs leading-6">
                {deckListText(deck)}
              </pre>
            </details>
          </section>
          {deck.rareSeasoning && (
            <section
              id="rare-upgrade-ideas"
              className="border-t-2 border-primary/40 bg-primary/5 p-4 sm:p-6"
              aria-labelledby="rare-upgrade-ideas-heading"
            >
              <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                Optional · separate from the supplied 60-card list
              </p>
              <h2
                id="rare-upgrade-ideas-heading"
                className="mt-2 text-2xl font-black"
              >
                Optional rare upgrade ideas
              </h2>
              <p className="mt-3 max-w-4xl text-sm leading-7">
                {deck.rareSeasoning}
              </p>
              <p className="mt-3 text-xs leading-6 text-muted-foreground">
                These are optional ideas to try with cards you already own; the
                supplied decklist above stays unchanged unless you choose to
                make a swap.
              </p>
            </section>
          )}
        </article>
        <section
          className="border-2 border-border bg-card p-5 text-sm leading-7"
          aria-label="Sources and credit"
        >
          <h2 className="text-xl font-black">About this shared deck</h2>
          <p className="mt-3">
            Strategy notes explain the supplied list using linked Scryfall Oracle
            text. Optional rare-upgrade ideas are kept separate and do not
            change the decklist above; optional house rules are separate from
            card abilities.
          </p>
          <p className="mt-3">
            Kris Aguero created and curates the shared Battle Box feature.
            Community submissions and remixes must retain their original author
            and source credit. No personal scans or private ownership records
            are used on this page.
          </p>
          <p className="mt-3">
            Card text and representative imagery:{" "}
            <a
              className="text-primary underline"
              href="https://scryfall.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Scryfall
            </a>
            . Card imagery © Wizards of the Coast.{" "}
            <Link href="/battle-box-method" className="text-primary underline">
              Read the original Battle Box method and source notes.
            </Link>
          </p>
        </section>
        <nav
          aria-label="Explore shared Battle Box decks"
          className="border-t-2 border-border pt-5"
        >
          <h2 className="text-xl font-black">Pick another play pattern</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {retroBattleBoxDecks
              .filter(entry => entry.id !== deck.id)
              .map(entry => (
                <Link
                  key={entry.id}
                  href={battleBoxDeckPath(entry.id)}
                  className="inline-flex min-h-11 items-center gap-2 border-2 border-border bg-card px-4 py-2 text-xs font-bold hover:border-primary"
                >
                  {entry.name}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ))}
          </div>
        </nav>
      </div>
    </main>
  );
}
