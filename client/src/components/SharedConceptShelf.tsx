import React, { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  SHARED_CONCEPT_ENTRIES,
  SHARED_CONCEPT_SHELF_DESCRIPTION,
  SHARED_CONCEPT_SHELF_TITLE,
  type SharedConceptEntry,
} from "@/data/sharedConceptShelf";
import type { DeckGalleryEntry } from "@/lib/deckGallery";
import type { DeckGalleryTunedChild } from "@/lib/deckGalleryTunedChildren";

const STATUS_STYLES = {
  ASSEMBLING: "border-amber-500/60 bg-amber-500/10 text-amber-800 dark:text-amber-200",
  CONCEPT: "border-slate-500/60 bg-slate-500/10 text-slate-800 dark:text-slate-200",
  TESTING: "border-sky-500/60 bg-sky-500/10 text-sky-800 dark:text-sky-200",
} as const;

type Match = { href: string; title: string; credit: string };
type MatchData = { archive: DeckGalleryEntry[]; children: DeckGalleryTunedChild[] };
const SHREDDER_STATUS_VERIFY_KEY = "mtgtracker:concept-status:shredders-scrap-heap";

const normalizeCommander = (name: string) =>
  name.normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g, " ");

/** Suggestions depend on commander metadata, not ownership, progress, or legality. */
export function findConceptMatches(entry: SharedConceptEntry, data: MatchData) {
  const commander = normalizeCommander(entry.commander);
  const curatedHrefs = new Set((entry.links ?? []).map(link => link.href));
  const exact: Match[] = data.archive
    .filter(deck => deck.helm?.commanders?.some(card => normalizeCommander(card.name) === commander))
    .map(deck => ({ href: `/deck-gallery/${deck.slug || deck.id}`, title: deck.title, credit: deck.creditLine }))
    .filter(match => !curatedHrefs.has(match.href));
  for (const child of data.children) {
    if (child.commanders?.some(card => normalizeCommander(card.name) === commander)) {
      exact.push({
        href: `/deck-gallery/child/${child.childSlug}`,
        title: child.title,
        credit: child.attributionNote,
      });
    }
  }
  const relatedNames = new Set((entry.relatedCommanders ?? []).map(normalizeCommander));
  const related: Match[] = data.archive
    .filter(deck =>
      /energy/i.test(deck.title) &&
      deck.helm?.commanders?.some(card => relatedNames.has(normalizeCommander(card.name)))
    )
    .map(deck => ({ href: `/deck-gallery/${deck.slug || deck.id}`, title: deck.title, credit: deck.creditLine }));
  return { exact, related };
}

function MatchList({ label, matches }: { label: string; matches: Match[] }) {
  if (!matches.length) return null;
  return (
    <div className="mt-3 border-t border-border pt-3">
      <p className="text-xs font-black">{label}</p>
      <ul className="mt-1 space-y-2">
        {matches.map(match => (
          <li key={match.href} className="text-xs leading-5">
            <Link href={match.href} className="font-bold text-primary underline underline-offset-2">{match.title}</Link>
            <p className="text-muted-foreground">{match.credit}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SharedConceptCards({ compact = false }: { compact?: boolean }) {
  const { user } = useAuth();
  const [data, setData] = useState<MatchData>({ archive: [], children: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [shredderVerified, setShredderVerified] = useState(false);
  const [verificationError, setVerificationError] = useState(false);
  const shredderVerificationKey = user?.id ? `${SHREDDER_STATUS_VERIFY_KEY}:${user.id}` : null;

  useEffect(() => {
    if (!shredderVerificationKey) {
      setShredderVerified(false);
      return;
    }
    try {
      setShredderVerified(localStorage.getItem(shredderVerificationKey) === "verified");
    } catch {
      setShredderVerified(false);
    }
  }, [shredderVerificationKey]);

  useEffect(() => {
    let active = true;
    const get = async (url: string) => {
      const response = await fetch(url, { cache: "no-store", headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      return response.json();
    };
    Promise.allSettled([
      get("/data/deck-gallery.json"),
      get("/data/deckbox-tuned-children.json"),
    ]).then(([archive, children]) => {
      if (!active) return;
      const archiveEntries = archive.status === "fulfilled" && Array.isArray(archive.value?.entries) ? archive.value.entries : null;
      const childEntries = children.status === "fulfilled" && Array.isArray(children.value?.children) ? children.value.children : null;
      setData({ archive: archiveEntries ?? [], children: childEntries ?? [] });
      setLoadError(!archiveEntries || !childEntries);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  return (
    <>
      {loadError && <p role="status" className="mb-3 text-xs text-muted-foreground">Some automatic archive matches could not be loaded. Refresh to try again.</p>}
      <div className={compact ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-3" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
        {SHARED_CONCEPT_ENTRIES.map(entry => {
          const { exact, related } = findConceptMatches(entry, data);
          return (
            <article key={entry.id} className={`min-w-0 border-2 border-border bg-background ${compact ? "p-3" : "p-4 sm:p-5"}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="min-w-0 break-words text-base font-black tracking-tight sm:text-lg">{entry.title}</h3>
                <span className={`shrink-0 border px-2 py-1 font-mono text-[10px] font-black tracking-wide ${STATUS_STYLES[entry.status]}`}>{entry.status}</span>
              </div>
              <p className="mt-2 break-words text-sm leading-6"><span className="font-bold">Commander:</span> {entry.commander}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold">
                {entry.theme && <span className="border border-violet-500/50 bg-violet-500/10 px-2 py-1 text-violet-800 dark:text-violet-200">{entry.theme}</span>}
                <span className="border border-border bg-card px-2 py-1">{entry.colors}</span>
              </div>
              {entry.shaped === null ? (
                <p className="mt-3 text-xs font-bold">Progress not estimated</p>
              ) : (
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-xs font-bold">{entry.shaped}% shaped</span>
                  <div className="h-2 min-w-20 flex-1 overflow-hidden border border-border bg-muted" role="progressbar" aria-label={`${entry.title} shaped`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={entry.shaped}>
                    <div className="h-full bg-primary" style={{ width: `${entry.shaped}%` }} />
                  </div>
                </div>
              )}
              {entry.statusNote && <p className="mt-3 border-l-2 border-amber-500 pl-2 text-xs leading-5 text-muted-foreground">{entry.statusNote}</p>}
              {entry.id === "shredders-scrap-heap" && user?.role === "admin" && (
                <div className="mt-3">
                  <button
                    type="button"
                    disabled={shredderVerified}
                    onClick={() => {
                      if (!shredderVerificationKey) return;
                      try {
                        localStorage.setItem(shredderVerificationKey, "verified");
                        setVerificationError(false);
                        setShredderVerified(true);
                      } catch {
                        setVerificationError(true);
                      }
                    }}
                    className="min-h-9 border border-primary px-3 text-xs font-bold text-primary hover:bg-primary/10 disabled:cursor-default disabled:opacity-70"
                  >
                    {shredderVerified ? "Status verified on this device" : "Verify status"}
                  </button>
                  {verificationError && <p role="alert" className="mt-2 text-xs text-destructive">Status could not be saved on this device.</p>}
                </div>
              )}
              {!!entry.links?.length && (
                <div className="mt-3 border-t border-border pt-3">
                  <p className="text-xs font-black">Linked builds</p>
                  <ul className="mt-1 space-y-1">{entry.links.map(link => (
                    <li key={link.href} className="text-xs leading-5">
                      {link.href.startsWith("/") ? <Link href={link.href} className="font-bold text-primary underline underline-offset-2">{link.label}</Link> : <a href={link.href} target="_blank" rel="noreferrer" className="font-bold text-primary underline underline-offset-2">{link.label}</a>}
                    </li>
                  ))}</ul>
                </div>
              )}
              <MatchList label="Possible archive matches · same commander" matches={exact} />
              <MatchList label="Related energy alternatives · different commander" matches={related} />
              {loading && <p className="mt-3 text-xs text-muted-foreground">Finding possible archive matches…</p>}
            </article>
          );
        })}
      </div>
    </>
  );
}

export function SharedConceptShelfFeature() {
  return (
    <section aria-labelledby="stable-o-commanders-heading" className="mx-auto mt-7 max-w-7xl border-2 border-primary bg-card p-4 shadow-sm sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-border pb-4">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-black uppercase tracking-[0.18em] text-primary">Current stable · separate concept shelf</p>
          <h2 id="stable-o-commanders-heading" className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">{SHARED_CONCEPT_SHELF_TITLE}</h2>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-muted-foreground">{SHARED_CONCEPT_SHELF_DESCRIPTION}</p>
        </div>
        <Link href="/deck-gallery/concepts" className="inline-flex min-h-10 shrink-0 items-center gap-2 border-2 border-primary bg-primary px-3 text-xs font-black text-primary-foreground hover:opacity-90">Open concept shelf <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </header>
      <p className="my-3 text-xs leading-5 text-muted-foreground">Concepts remain separate from archive counts. Suggested archive matches use commander names and do not confirm ownership, progress, or legality.</p>
      <SharedConceptCards compact />
    </section>
  );
}
