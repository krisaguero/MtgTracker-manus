import React from "react";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import type { MakeItHumPick } from "@/lib/makesItHum";
import type { MakesItHumRecord } from "@/lib/makesItHumGallery";

type MakesItHumSectionProps = {
  picks?: MakeItHumPick[] | null;
};

export function MakesItHumSection({ picks }: MakesItHumSectionProps) {
  if (!picks || picks.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Makes it hum"
      className="border-2 border-primary/40 bg-primary/5 p-4 sm:p-5"
    >
      <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
        Makes it hum · engine cards
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Key cards that make this deck work — highlighted below in the decklist.
      </p>
      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {picks.map((pick) => (
          <li
            key={pick.card}
            className="border border-primary/20 bg-background/70 p-3 text-sm leading-relaxed"
          >
            <Link
              href={`/card/${encodeURIComponent(pick.card)}`}
              className="font-bold text-primary hover:underline"
            >
              {pick.card}
            </Link>
            {pick.role ? (
              <span className="ml-2 inline-block rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary">
                {pick.role}
              </span>
            ) : null}
            <span className="text-muted-foreground"> — {pick.reason}</span>
          </li>
        ))}
      </ul>
      <Link href="/makes-it-hum" className="mt-4 inline-flex min-h-10 items-center gap-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-primary hover:underline">
        Browse all engine cards <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </section>
  );
}

export function MakesItHumCardSection({
  cardName,
  records,
}: {
  cardName: string;
  records: MakesItHumRecord[];
}) {
  return (
    <section
      aria-label={`Makes decks hum with ${cardName}`}
      className="border-2 border-primary/40 bg-primary/5 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-primary/20 pb-3">
        <div>
          <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
            Makes it hum · card-to-deck plans
          </p>
          <h2 className="mt-1 text-lg font-black">Decks powered by {cardName}</h2>
          <p className="mt-1 max-w-3xl text-xs leading-5 text-muted-foreground">
            These public decklists name this card as an engine or payoff and explain how it supports the deck’s plan.
          </p>
        </div>
        <Link href="/makes-it-hum" className="inline-flex min-h-10 items-center gap-1.5 border border-primary/40 bg-background px-3 font-mono text-[9px] font-black uppercase tracking-wider text-primary hover:border-primary">
          Full gallery <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {records.length > 0 ? (
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {records.slice(0, 8).map((record) => (
            <li key={`${record.deckHref}|${record.card}`} className="border border-primary/20 bg-background/80 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <Link href={record.deckHref} className="font-bold leading-5 text-foreground hover:text-primary hover:underline">
                  {record.deckTitle}
                </Link>
                <span className="border border-border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-muted-foreground">
                  {record.deckFormat}
                </span>
              </div>
              {record.role && <p className="mt-2 font-mono text-[9px] font-black uppercase tracking-wider text-primary">{record.role}</p>}
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{record.reason}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 border border-border bg-background/70 p-3 text-sm leading-6 text-muted-foreground">
          This card is not currently tagged as a named engine in the indexed public deck plans. Browse the gallery for cards that power other builds.
        </p>
      )}

      {records.length > 8 && (
        <p className="mt-3 text-xs text-muted-foreground">
          Showing 8 of {records.length} public deck pairings. <Link href={`/makes-it-hum?card=${encodeURIComponent(cardName)}`} className="font-bold text-primary hover:underline">View all {records.length} →</Link>
        </p>
      )}
    </section>
  );
}

export default MakesItHumSection;
