import React from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import {
  SHARED_CONCEPT_ENTRIES,
  SHARED_CONCEPT_SHELF_DESCRIPTION,
  SHARED_CONCEPT_SHELF_TITLE,
} from "@/data/sharedConceptShelf";

const STATUS_STYLES = {
  ASSEMBLING:
    "border-amber-500/60 bg-amber-500/10 text-amber-800 dark:text-amber-200",
  CONCEPT:
    "border-slate-500/60 bg-slate-500/10 text-slate-800 dark:text-slate-200",
  TESTING: "border-sky-500/60 bg-sky-500/10 text-sky-800 dark:text-sky-200",
} as const;

export function SharedConceptCards({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={
        compact
          ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
          : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      }
    >
      {SHARED_CONCEPT_ENTRIES.map(entry => (
        <article
          key={entry.id}
          className={`min-w-0 border-2 border-border bg-background ${compact ? "p-3" : "p-4 sm:p-5"}`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="min-w-0 break-words text-base font-black tracking-tight sm:text-lg">
              {entry.title}
            </h3>
            <span
              className={`shrink-0 border px-2 py-1 font-mono text-[10px] font-black tracking-wide ${STATUS_STYLES[entry.status]}`}
            >
              {entry.status}
            </span>
          </div>
          <p className="mt-2 break-words text-sm leading-6">
            <span className="font-bold">Commander:</span> {entry.commander}
          </p>
          <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold">
            {entry.theme && (
              <span className="border border-violet-500/50 bg-violet-500/10 px-2 py-1 text-violet-800 dark:text-violet-200">
                {entry.theme}
              </span>
            )}
            <span className="border border-border bg-card px-2 py-1">
              {entry.colors}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs font-bold">{entry.shaped}% shaped</span>
            <div
              className="h-2 min-w-20 flex-1 overflow-hidden border border-border bg-muted"
              role="progressbar"
              aria-label={`${entry.title} shaped`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={entry.shaped}
            >
              <div
                className="h-full bg-primary"
                style={{ width: `${entry.shaped}%` }}
              />
            </div>
          </div>
          {entry.statusNote && (
            <p className="mt-3 border-l-2 border-amber-500 pl-2 text-xs leading-5 text-muted-foreground">
              {entry.statusNote}
            </p>
          )}
        </article>
      ))}
    </div>
  );
}

export function SharedConceptShelfFeature() {
  return (
    <section
      aria-labelledby="stable-o-commanders-heading"
      className="mx-auto mt-7 max-w-7xl border-2 border-primary bg-card p-4 shadow-sm sm:p-5"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-border pb-4">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-black uppercase tracking-[0.18em] text-primary">
            Current stable · separate concept shelf
          </p>
          <h2
            id="stable-o-commanders-heading"
            className="mt-2 text-2xl font-black tracking-tight sm:text-3xl"
          >
            {SHARED_CONCEPT_SHELF_TITLE}
          </h2>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-muted-foreground">
            {SHARED_CONCEPT_SHELF_DESCRIPTION}
          </p>
        </div>
        <Link
          href="/deck-gallery/concepts"
          className="inline-flex min-h-10 shrink-0 items-center gap-2 border-2 border-primary bg-primary px-3 text-xs font-black text-primary-foreground hover:opacity-90"
        >
          Open concept shelf{" "}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </header>
      <p className="my-3 text-xs leading-5 text-muted-foreground">
        These concepts are not part of the completed Commander archive or its
        list counts. Concept metadata only: no card lists or confirmed inventory
        matches are shown.
      </p>
      <SharedConceptCards compact />
    </section>
  );
}
