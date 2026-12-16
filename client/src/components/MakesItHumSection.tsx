import React from "react";
import { Link } from "wouter";
import type { MakeItHumPick } from "@/lib/makesItHum";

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
    </section>
  );
}

export default MakesItHumSection;
