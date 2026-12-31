import React from "react";
import { Link } from "wouter";
import { ArrowRight, Download, ExternalLink } from "lucide-react";
import type { UnifiedBattleBoxDeck } from "@/lib/unifiedBattleBox";
import { battleBoxDeckPath } from "@/lib/battleBoxPaths";
import { cardIndexHref } from "@/components/CardIndexLink";
import { buildTcgplayerCardSearchUrl } from "@/lib/affiliateLinks";
import {
  computeOwnedDeckCount,
} from "@/lib/shelfInventoryMatcher";
import { privateInventoryOwnedMap } from "@/lib/privateInventory";
import { usePrivateInventory } from "@/contexts/PrivateInventoryContext";

const COLOR_HEX: Record<string, string> = {
  W: "#c8b879",
  U: "#4e81b6",
  B: "#52506d",
  R: "#b95542",
  G: "#56836b",
};

const COLOR_NAMES: Record<string, string> = {
  W: "White",
  U: "Blue",
  B: "Black",
  R: "Red",
  G: "Green",
};

function colorGradient(colors: string[]): string {
  const hex = colors.map((c) => COLOR_HEX[c]).filter(Boolean);
  if (hex.length === 0) return "linear-gradient(135deg, #394254 0%, #191c24 85%)";
  if (hex.length === 1) return `linear-gradient(140deg, ${hex[0]} 0%, #191c24 85%)`;
  return `linear-gradient(135deg, ${hex[0]} 0%, ${hex[1] || "#20242e"} 80%)`;
}

export interface BattleBoxDeckCardProps {
  deck: UnifiedBattleBoxDeck;
  deckNumber: number;
  isSelected?: boolean;
  proxyPrintEnabled?: boolean;
  onSelectDeck: (deck: UnifiedBattleBoxDeck) => void;
  onDownload: (deck: UnifiedBattleBoxDeck) => void;
}

export function BattleBoxDeckCard({
  deck,
  deckNumber,
  isSelected = false,
  proxyPrintEnabled = false,
  onSelectDeck,
  onDownload,
}: BattleBoxDeckCardProps) {
  const total = Math.max(deck.totalCards, 1);
  const { snapshot } = usePrivateInventory();
  const ownedMap = React.useMemo(() => privateInventoryOwnedMap(snapshot), [snapshot]);
  const ownedMatch = React.useMemo(
    () => computeOwnedDeckCount(deck.cards, ownedMap),
    [deck.cards, ownedMap]
  );

  return (
    <article
      id={deck.id}
      className={`flex scroll-mt-20 flex-col border-2 bg-card shadow-sm transition-colors ${
        isSelected
          ? "border-primary ring-2 ring-primary/25"
          : "border-border"
      }`}
    >
      {/* Deck artwork opens the full, readable deck guide. */}
      <Link
        href={battleBoxDeckPath(deck.id)}
        aria-label={`Open ${deck.title} deck guide`}
        className="relative block min-h-[220px] overflow-hidden p-4 text-white"
        style={{ background: colorGradient(deck.colors) }}
      >
        {deck.artCropUrl && (
          <img
            src={deck.artCropUrl}
            alt={`${deck.leadCardName} — representative deck artwork`}
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15"
          aria-hidden="true"
        />
        <div className="relative z-10 flex h-full min-h-[188px] flex-col justify-between gap-3">
          {/* Deck # / archetype / provenance pills and mana pip badges */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <span className="border border-white/50 bg-black/25 px-2 py-1 font-mono text-[9px] font-black uppercase tracking-widest">
                Deck #{deckNumber}
              </span>
              <span className="border border-white/50 bg-black/25 px-2 py-1 font-mono text-[9px] font-black uppercase tracking-widest">
                {deck.archetype}
              </span>
              <span className="border border-white/40 bg-black/35 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-white/90">
                {deck.sourceLabel}
              </span>
            </div>
            <div
              className="flex gap-1"
              aria-label={`Colors: ${
                deck.colors.length
                  ? deck.colors.map((c) => COLOR_NAMES[c] || c).join(", ")
                  : "Colorless"
              }`}
            >
              {deck.colors.map((color) => (
                <span
                  key={color}
                  title={COLOR_NAMES[color] || color}
                  className="grid h-5 w-5 place-items-center rounded-full border border-white/60 bg-black/30 text-[9px] font-black"
                >
                  {color}
                </span>
              ))}
            </div>
          </div>

          {/* Eyebrow + title + subtitle */}
          <div>
            <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-white/75">
              {deck.eraLabel}
            </p>
            <h3 className="mt-1 max-w-[90%] text-xl font-black leading-tight">
              {deck.title}
            </h3>
            <p className="mt-1 text-xs font-semibold text-white/80">
              {deck.subtitle}
            </p>
          </div>
        </div>
      </Link>

      {/* Card body */}
      <div className="flex flex-1 flex-col p-4">
        <p className="min-h-12 text-xs leading-5 text-muted-foreground">
          {deck.summary}
        </p>
        <p className="mt-3 text-[10px] leading-4 text-muted-foreground">
          Representative artwork only · © Wizards of the Coast. Not a printing
          or ownership claim.
        </p>

        {/* Nonlands / lands / 60 cards ratio bar */}
        <div
          className="mt-4"
          aria-label={`${deck.nonlandCount} nonland cards and ${deck.landCount} lands`}
        >
          <div
            className="flex h-3 overflow-hidden rounded-sm border border-border"
            title={`${deck.nonlandCount} nonland cards / ${deck.landCount} lands`}
          >
            <span
              className="bg-primary"
              style={{ width: `${(deck.nonlandCount / total) * 100}%` }}
            />
            <span
              className="bg-muted-foreground/45"
              style={{ width: `${(deck.landCount / total) * 100}%` }}
            />
          </div>
          <div className="mt-1.5 flex justify-between font-mono text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
            <span>{deck.nonlandCount} nonlands</span>
            <span>{deck.landCount} lands</span>
            <span>{deck.totalCards} cards</span>
          </div>
        </div>

        {/* Optional house rule overlay (Retro Core Deck #14 etc.) */}
        {deck.houseRule && (
          <aside
            className="mt-4 border-2 border-primary/40 bg-primary/5 p-3"
            aria-label={`Optional house rule for ${deck.title}`}
          >
            <h4 className="font-mono text-[9px] font-black uppercase tracking-widest text-primary">
              Optional house-rule overlay · not part of the 60
            </h4>
            <p className="mt-2 text-xs leading-5">
              <strong>Boss:</strong> {deck.houseRule.bossCard}
            </p>
            <p className="mt-1 text-xs leading-5">
              <strong>Objective:</strong> {deck.houseRule.objective}
            </p>
          </aside>
        )}

        {/* "Makes it hum · engine cards" 3-bullet callout */}
        <div className="mt-4 border-t border-border pt-3">
          <p className="font-mono text-[9px] font-black uppercase tracking-widest text-primary">
            Makes it hum · engine cards
          </p>
          <ul className="mt-2 space-y-1.5">
            {deck.engines.slice(0, 3).map((engine) => {
              const buyLink = buildTcgplayerCardSearchUrl(
                engine.card,
                "battle-box-engine"
              );
              return (
                <li key={engine.card} className="text-xs leading-5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Link
                      href={cardIndexHref(engine.card)}
                      className="font-bold hover:text-primary hover:underline"
                    >
                      {engine.card}
                    </Link>
                    <a
                      href={buyLink.href}
                      target="_blank"
                      rel={
                        buyLink.isTracked
                          ? "sponsored noopener noreferrer"
                          : "noopener noreferrer"
                      }
                      aria-label={`Buy ${engine.card} on TCGplayer`}
                      className="inline-flex items-center gap-0.5 font-mono text-[9px] font-bold uppercase text-muted-foreground hover:text-primary hover:underline"
                    >
                      Buy <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                  <span className="text-muted-foreground">
                    {" "}
                    — {engine.reason}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-[9px] leading-4 text-muted-foreground">
            Card names open MTG Tracker profiles; TCGplayer searches may earn a
            commission when tracking is enabled.
          </p>
        </div>

        {/* Card-lines badge + optional bridge/proxy/owned badge */}
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="border border-border px-2 py-1 font-mono text-[9px] font-bold uppercase text-muted-foreground">
            {deck.cardLinesCount} card lines
          </span>
          {ownedMatch && (
            <span className="border border-emerald-700/40 bg-emerald-600/10 px-2 py-1 font-mono text-[9px] font-black uppercase text-emerald-800 dark:text-emerald-300">
              {Math.round((ownedMatch.owned / ownedMatch.total) * 100)}% owned · {ownedMatch.owned}/{ownedMatch.total}
            </span>
          )}
          {!snapshot && <Link href="/shelf" className="border border-border px-2 py-1 font-mono text-[9px] font-bold uppercase text-muted-foreground hover:border-primary">Coverage unknown · sign in at My Shelf</Link>}
          {deck.commanderBridge && (
            <span className="border border-primary/40 bg-primary/5 px-2 py-1 font-mono text-[9px] font-bold uppercase text-primary">
              EDH bridge: {deck.commanderBridge.commander}
            </span>
          )}
          {proxyPrintEnabled && deck.proxyCopies > 0 && (
            <span className="border border-amber-700/40 bg-amber-600/10 px-2 py-1 font-mono text-[9px] font-black uppercase text-amber-800 dark:text-amber-300">
              {deck.proxyCopies} proxy-marked
            </span>
          )}
        </div>

        {/* "Explore deck & strategy ->" link & "Download this list" button */}
        <Link
          href={battleBoxDeckPath(deck.id)}
          className="mt-4 inline-flex min-h-11 items-center justify-between gap-2 border-2 border-primary bg-primary px-3 py-3 font-mono text-[10px] font-black uppercase tracking-wide text-primary-foreground hover:opacity-90"
        >
          <span>Open full deck guide</span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </Link>

        <button
          type="button"
          onClick={() => onSelectDeck(deck)}
          className="mt-2 inline-flex min-h-10 items-center justify-center border border-border px-3 py-2 font-mono text-[9px] font-black uppercase hover:border-primary"
        >
          Open optional workbench
        </button>

        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onDownload(deck)}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 border border-border px-3 py-2 font-mono text-[9px] font-black uppercase hover:border-primary"
          >
            <Download className="h-3.5 w-3.5" /> Download this list
          </button>
          {deck.sourceUrl && !deck.sourceUrl.startsWith("#") && (
            <Link
              href={deck.sourceUrl}
              className="inline-flex min-h-10 items-center justify-center border border-border px-3 py-2 font-mono text-[9px] font-black uppercase hover:border-primary hover:text-primary"
            >
              Guide
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export default BattleBoxDeckCard;
