import React from "react";
import { Link } from "wouter";
import { ExternalLink } from "lucide-react";
import { CardImageZoom } from "@/components/CardImageZoom";
import { cardIndexHref } from "@/components/CardIndexLink";
import { buildTcgplayerCardSearchUrl } from "@/lib/affiliateLinks";
import { battleBoxOracleText, battleBoxReferences } from "@/lib/battleBoxStrategy";
import type { MakeItHumPick } from "@/lib/makesItHum";

type GuideCard = {
  name: string;
  quantity: number;
  proxy?: boolean;
  role?: string;
  sourceKey?: string;
};

export function BattleBoxGuideCard({
  card,
  view,
  image,
  humPick,
}: {
  card: GuideCard;
  view: "visual" | "list";
  image?: string;
  humPick?: MakeItHumPick;
}) {
  const ref = battleBoxReferences[card.name];
  const cardHref = cardIndexHref(card.name);
  const buyLink = buildTcgplayerCardSearchUrl(card.name, "battle-box-card");
  const scryfallHref = ref?.scryfall_uri ?? `https://scryfall.com/search?q=${encodeURIComponent(`!"${card.name}"`)}`;
  const fallbackImage = `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(card.name)}&format=image&version=normal`;
  const frame = view === "visual" ? "border" : "border-t py-4";
  const emphasis = humPick ? "border-primary ring-2 ring-primary/60 bg-primary/5" : "border-border bg-background";
  return (
    <article data-source-row={card.sourceKey} className={`min-w-0 ${frame} ${emphasis}`}>
      {view === "visual" && (
        <div className="aspect-[488/680] bg-muted">
          <CardImageZoom src={image} fallbackSrc={[fallbackImage]} alt={card.name} cardHref={cardHref} />
        </div>
      )}
      <div className={view === "visual" ? "min-w-0 p-3" : "min-w-0"}>
        <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
          <span className="border border-border px-1.5 py-0.5">{card.quantity}×</span>
          {card.proxy && <span className="border border-amber-700/40 bg-amber-500/10 px-1.5 py-0.5 text-amber-800 dark:text-amber-300">Source proxy</span>}
          {humPick && <span className="bg-primary px-1.5 py-0.5 font-mono text-[9px] font-black uppercase tracking-wider text-primary-foreground">Makes it hum</span>}
        </div>
        <h3 className="mt-2 break-words text-sm font-black leading-5">
          <Link href={cardHref} className="hover:text-primary hover:underline">{card.name}</Link>
        </h3>
        {humPick ? (
          <p className="mt-2 text-xs leading-6 text-muted-foreground">{humPick.reason}</p>
        ) : card.role ? (
          <p className="mt-2 text-xs leading-6 text-muted-foreground">{card.role}</p>
        ) : null}
        <Link href={cardHref} aria-label={`View ${card.name} in MTG Tracker`} className="mt-2 inline-flex min-h-10 items-center border border-primary px-2 py-1 font-mono text-[10px] font-black uppercase tracking-wide text-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
          View Card
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 text-[10px] font-semibold">
          <a href={buyLink.href} target="_blank" rel={buyLink.isTracked ? "sponsored noopener noreferrer" : "noopener noreferrer"} aria-label={`Buy ${card.name} on TCGplayer`} className="inline-flex min-h-11 items-center gap-1 text-primary underline">
            Buy on TCGplayer <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a href={scryfallHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center text-muted-foreground underline">
            {ref ? "Scryfall printing reference" : "Scryfall search"}
          </a>
        </div>
        <details className="mt-1 text-xs leading-6">
          <summary className="min-h-10 cursor-pointer content-center font-bold text-primary">Rules evidence</summary>
          <p className="mt-2 whitespace-pre-line break-words text-muted-foreground">
            {battleBoxOracleText(ref) || (ref?.type_line.includes("Basic Land") ? "Basic land · intrinsic mana ability follows its land subtype." : "Rules text unavailable. No ability inferred.")}
          </p>
        </details>
      </div>
    </article>
  );
}
