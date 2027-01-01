import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronDown, Search, Shuffle, Columns2, X, LayoutGrid } from "lucide-react";
import { Link, useLocation } from "wouter";
import {
  buildPublicBrowseHref,
  readPublicBrowseState,
  replacePublicBrowseState,
} from "@/lib/publicBrowseState";
import {
  getDeckGalleryDisplayMeta,
  isDeckGalleryWip,
  loadDeckGallery,
  type DeckGalleryEntry,
  type DeckGalleryPayload,
} from "@/lib/deckGallery";
import { SharedConceptShelfFeature } from "@/components/SharedConceptShelf";
import { DeckGalleryStatsPanel } from "@/components/DeckGalleryStatsPanel";
import { DeckGalleryFocusCardPreview } from "@/components/DeckGalleryFocusCardPreview";
import { getDeckGalleryFocusCard } from "@/lib/deckGalleryFocusCard";

type GalleryMode = "catalog" | "wip" | "robogles"; type EraFilter = "all" | "c13-c15" | "c16-c18" | "2020-2024" | "2025-2026"; const ERA_FILTERS: { id: EraFilter; label: string }[] = [{ id: "all", label: "All Eras" }, { id: "c13-c15", label: "C13–C15" }, { id: "c16-c18", label: "C16–C18" }, { id: "2020-2024", label: "2020–2024" }, { id: "2025-2026", label: "2025–2026" }]; type RecentDeckItem = { slug: string; title: string; commander?: string }; const RECENT_DECKS_STORAGE_KEY = "mtgtracker-recent-decks";
type QuickFilter = "all" | "ready-to-play" | "precons-all" | "precon-swerve" | "featured" | "commander" | "brawlternative";
type GalleryDensity = "cozy" | "compact";
type SortOrder = "default" | "oldest" | "newest";
const SET_ERA_ORDER: Array<{ code: string; year: number; label: string }> = [
  { code: "C13", year: 2013, label: "C13 · 2013" },
  { code: "C14", year: 2014, label: "C14 · 2014" },
  { code: "C15", year: 2015, label: "C15 · 2015" },
  { code: "C16", year: 2016, label: "C16 · 2016" },
  { code: "C17", year: 2017, label: "C17 · 2017" },
  { code: "C18", year: 2018, label: "C18 · 2018" },
  { code: "OTC", year: 2024, label: "OTC · 2024" },
  { code: "TDC", year: 2025, label: "TDC · 2025" },
  { code: "FIC", year: 2025, label: "FIC · 2025" },
  { code: "ECC", year: 2026, label: "ECC · 2026" },
  { code: "MSC", year: 2026, label: "MSC · 2026" },
]
function getEntryEraMeta(entry: DeckGalleryEntry): { order: number; year: number; label: string } {
  const text = `${entry.id} ${entry.title} ${entry.creditLine ?? ""} ${entry.savedFormat ?? ""}`.toUpperCase();
  for (let i = 0; i < SET_ERA_ORDER.length; i++) {
    const item = SET_ERA_ORDER[i];
    if (new RegExp(`\\b${item.code}\\b`, "i").test(text)) {
      return { order: i, year: item.year, label: item.label };
    }
  }
  const yearMatch = text.match(/\b(201\d|202\d)\b/);
  if (yearMatch) {
    const yr = Number(yearMatch[1]);
    return { order: yr >= 2024 ? 100 + yr : yr - 2013, year: yr, label: String(yr) };
  }
  return { order: 9999, year: 9999, label: "Archive" };
}
;

const DENSITY_STORAGE_KEY = "mtgtracker-gallery-density";
const PAGE_SIZE = 24;
const QUICK_FILTERS: { id: QuickFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "ready-to-play", label: "Ready to Play" },
  { id: "precons-all", label: "Precons (All)" },
  { id: "precon-swerve", label: "Precon Swerve" },
  { id: "featured", label: "Featured" },
  { id: "commander", label: "Commander" },
  { id: "brawlternative", label: "Brawlternative" },
];
type Spotlight = {
  deckTitle: string;
  sourceFacts: string;
  editorialRead: string;
  cards: string[];
};

const ROBERT_SPOTLIGHTS: Spotlight[] = [
  {
    deckTitle: "Tazri's Allies @robogles",
    sourceFacts:
      "The saved main list includes General Tazri, Munda, Ambush Leader, and Ally Encampment.",
    editorialRead:
      "Those named cards point to an Allies-focused package with support across the list. This is a reading of the card choices, not a claim that the list was tested.",
    cards: ["General Tazri", "Munda, Ambush Leader", "Ally Encampment"],
  },
  {
    deckTitle: "ZadaMonored (RoboGles)",
    sourceFacts:
      "The saved main list includes Zada, Hedron Grinder, Akroan Crusader, and Akroan Line Breaker.",
    editorialRead:
      "The title and those source rows suggest a red creature-and-spell package that can reward targeting one creature. That is an editorial interpretation, not playtest evidence.",
    cards: ["Zada, Hedron Grinder", "Akroan Crusader", "Akroan Line Breaker"],
  },
  {
    deckTitle: "Brion Quarterback Club - A Robogles Deck",
    sourceFacts:
      "The main list contains Brion Stoutarm, Act of Treason, and Act of Aggression; the source row count is 100 main copies.",
    editorialRead:
      "The Brion-plus-steal effects suggest a throw-the-opponent’s-creatures-back-at-them theme. The count is compatible with a contextual 100-card assumption, but the archive did not confirm format, completion, or playtesting.",
    cards: ["Brion Stoutarm", "Act of Treason", "Act of Aggression"],
  },
  {
    deckTitle: "Kaseto Smackdown - Robogles",
    sourceFacts:
      "The saved main list includes Kaseto, Orochi Archmage, Seshiro the Anointed, and Shisato, Whispering Hunter, with 95 main copies and a separate 19-card sideboard.",
    editorialRead:
      "The title and legendary-creature choices suggest a Snake/unblockable theme. The sideboard remains separate; no cards have been moved into the main list.",
    cards: [
      "Kaseto, Orochi Archmage",
      "Seshiro the Anointed",
      "Shisato, Whispering Hunter",
    ],
  },
  {
    deckTitle: "Karlov's Lives @robogles",
    sourceFacts:
      "The saved main list includes Karlov of the Ghost Council, Ajani's Mantra, Angelic Accord, and Aetherflux Reservoir.",
    editorialRead:
      "The named cards suggest a life-gain payoff package layered over an Orzhov shell. The highlight describes card choices only; it does not rank the deck’s strength.",
    cards: [
      "Karlov of the Ghost Council",
      "Ajani's Mantra",
      "Angelic Accord",
      "Aetherflux Reservoir",
    ],
  },
  {
    deckTitle: "King's Rides @robogles",
    sourceFacts:
      "The saved main list includes King Macar, the Gold-Cursed, Aradara Express, and Ballista Charger.",
    editorialRead:
      "The title and vehicle names make this one of the more distinctive theme-led builds in the showcase. This is a theme observation, not a performance claim.",
    cards: [
      "King Macar, the Gold-Cursed",
      "Aradara Express",
      "Ballista Charger",
    ],
  },
];

const isRobertEntry = (entry: DeckGalleryEntry) =>
  entry.group === "robert_title_credit";
const isOwnerEntry = (entry: DeckGalleryEntry) => !isRobertEntry(entry);

function RouteTabs({ mode }: { mode: GalleryMode }) {
  const items = [
    { mode: "catalog" as const, href: "/deck-gallery", label: "Deck Gallery" },
    { mode: "wip" as const, href: "/deck-gallery/wip", label: "WIP & Offbeat" },
    {
      mode: "robogles" as const,
      href: "/deck-gallery/robogles",
      label: "Robert “Robogles”",
    },
  ];
  return (
    <nav aria-label="Deck Gallery pages" className="mt-7 flex flex-wrap gap-2">
      {items.map(item => (
        <Link
          key={item.mode}
          href={item.href}
          aria-current={mode === item.mode ? "page" : undefined}
          className={`inline-flex min-h-10 items-center border px-4 text-xs font-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${mode === item.mode ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-primary hover:text-primary"}`}
        >
          {item.label}
        </Link>
      ))}
      <Link
        href="/deck-gallery/children"
        className="inline-flex min-h-10 items-center border border-border bg-background px-4 text-xs font-black text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        Tuned Revisions
      </Link>
    </nav>
  );
}

function SourceBoundary({ mode }: { mode: GalleryMode }) {
  return (
    <div className="mt-6 grid gap-3 lg:grid-cols-2">
      <aside className="border-l-4 border-amber-500 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100">
        <strong>Source and credit:</strong> Deckbox did not show a separate
        owner/author field. Kris’s archive entries are grouped from the personal
        archive; Robert’s entries keep their exact Robogles title credits and
        Kris’s confirmation that he cleared them for publication. The page does
        not claim playtesting, completeness, or authorship beyond those source
        facts.
      </aside>
      <aside className="border-l-4 border-primary bg-muted/50 p-4 text-sm leading-6 text-muted-foreground">
        <strong className="text-foreground">List handling:</strong> Card names,
        quantities, row order, and main/sideboard separation are preserved.
        Hidden source sections are not reconstructed; cards are not marked as
        owned, and no collection-derived suggestions or AI-assisted morphs are
        included.
        {mode === "robogles" && (
          <span>
            {" "}
            The spotlight readings below are editorial observations, not claims
            about Robert’s own statements or deck performance.
          </span>
        )}
      </aside>
    </div>
  );
}

function PageIntro({
  mode,
  payload,
}: {
  mode: GalleryMode;
  payload: DeckGalleryPayload | null;
}) {
  const entries = payload?.entries ?? [];
  const ownerCount = entries.filter(isOwnerEntry).length;
  const robertCount = entries.filter(isRobertEntry).length;
  const oversizedCount = entries.filter(
    entry => getDeckGalleryDisplayMeta(entry).vintageOversizeOverride
  ).length;
  const wipCount = entries.filter(isDeckGalleryWip).length;

  if (mode === "robogles") {
    return (
      <header className="mx-auto max-w-5xl border-b-2 border-border pb-6">
        <p className="font-mono text-xs font-black uppercase tracking-[0.2em] text-primary">
          Public title-credit showcase · source cards kept intact
        </p>
        <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
          Robert “Robogles” · Deckcraft
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground">
          A spotlight on distinctive, theme-led source lists whose original
          Deckbox titles credit Robogles. The saved pages did not show a
          separate author field; the titles and clearance are credited as such.
          No AI-derived morphs are included.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <Stat value={robertCount} label="Robogles title-credit lists" />
          <Stat value={ownerCount} label="other archive lists in the gallery" />
          <Stat
            value={oversizedCount}
            label="Vintage-tagged lists shown as oversized Commander"
          />
        </div>
        
      </header>
    );
  }

  if (mode === "wip") {
    return (
      <header className="mx-auto max-w-5xl border-b-2 border-border pb-6">
        <p className="font-mono text-xs font-black uppercase tracking-[0.2em] text-primary">
          Work in progress · offbeat source lists
        </p>
        <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
          WIP &amp; Offbeat
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground">
          Incomplete, over-target, empty, and unusual lists stay visible here
          with honest labels. Nothing is filled in or changed. Count context is
          structural only—not a format, legality, or completion check.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <Stat value={wipCount} label="WIP/offbeat source lists" />
          <Stat
            value={oversizedCount}
            label="Vintage-tagged lists reclassified for display"
          />
          <Stat value={ownerCount} label="Kris archive entries overall" />
        </div>
        
      </header>
    );
  }

  return (
    <header className="mx-auto max-w-5xl border-b-2 border-border pb-6">
      <p className="font-mono text-xs font-black uppercase tracking-[0.2em] text-primary">
        DECK ARCHIVE
      </p>
      <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
        Deck Gallery
      </h1>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground">
        Browse Commander, Brawl, Battle Box, and archive decklists with full visual card views.
      </p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat value={entries.length} label="proposed list entries" />
        <Stat value={ownerCount} label="from Kris’s Deckbox archive" />
        <Stat value={robertCount} label="Robogles title-credit showcase" />
        <Stat
          value={oversizedCount}
          label="Vintage-tagged lists shown as oversized Commander"
        />
      </div>
      
    </header>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="border border-border bg-card p-4 shadow-sm">
      <p className="font-mono text-2xl font-black tabular-nums">{value}</p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">{label}</p>
    </div>
  );
}

function CardRows({
  heading,
  cards,
}: {
  heading: string;
  cards: DeckGalleryEntry["main"];
}) {
  return (
    <section aria-label={heading}>
      <h4 className="font-mono text-xs font-black uppercase tracking-[0.16em] text-primary">
        {heading}
      </h4>
      <ul className="mt-2 divide-y divide-border border border-border bg-background">
        {cards.map((card, index) => (
          <li
            key={`${card.name}-${index}`}
            className="flex items-start justify-between gap-4 px-3 py-2 text-sm"
          >
            <span className="min-w-0 break-words">{card.name}</span>
            <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
              {card.quantity}×
            </span>
          </li>
        ))}
        {!cards.length && (
          <li className="px-3 py-3 text-sm text-muted-foreground">
            No exported rows.
          </li>
        )}
      </ul>
    </section>
  );
}

function getDeckStatusSignal(entry: DeckGalleryEntry): "THEORYCRAFT" | "PRECON STOCK" | "READY TO PLAY" { if (isDeckGalleryWip(entry)) return "THEORYCRAFT"; const text = `${entry.id} ${entry.title} ${entry.creditLine ?? ""} ${entry.savedFormat ?? ""}`; if (/precon|\b(c1[3-8]|otc|tdc|fic|ecc|msc)\b/i.test(text)) return "PRECON STOCK"; return "READY TO PLAY"; } function DeckCard({
  entry,
  detailHref,
  open,
  onToggle,
  density,
  isCompared,
  compareDisabled,
  onToggleCompare,
}: {
  entry: DeckGalleryEntry;
  detailHref: string;
  open: boolean;
  onToggle: () => void;
  density: GalleryDensity;
  isCompared: boolean;
  compareDisabled: boolean;
  onToggleCompare: () => void;
}) {
  const meta = getDeckGalleryDisplayMeta(entry);
  const focusCard = getDeckGalleryFocusCard(entry);
  const isRobert = isRobertEntry(entry);
  const compact = density === "compact"; const statusSignal = getDeckStatusSignal(entry);
  const cardLayout = focusCard
    ? compact
      ? "grid grid-cols-[3.75rem_minmax(0,1fr)] gap-3 sm:gap-4"
      : "grid grid-cols-[5rem_minmax(0,1fr)] gap-3 sm:gap-4"
    : "";
  return (
    <article
      id={entry.id}
      className={`scroll-mt-24 border bg-card shadow-sm transition-colors ${
        isCompared ? "border-primary ring-2 ring-primary/20" : "border-border"
      } ${compact ? "p-3" : "p-4 sm:p-5"}`}
    >
      <div className={cardLayout}>
        {focusCard && (
          <DeckGalleryFocusCardPreview focus={focusCard} density={density} />
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
          <div className="flex flex-wrap gap-2 text-[11px] font-bold">
            <span
              className={`border px-2 py-1 ${isRobert ? "border-violet-400 bg-violet-50 text-violet-900 dark:bg-violet-950/40 dark:text-violet-100" : "border-emerald-400 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100"}`}
            >
              {isRobert ? "Robogles title credit" : "Kris archive"}
            </span>
            <span className="border border-border bg-background px-2 py-1">
              {meta.displayStatus}</span><span className={`border px-2 py-1 font-mono uppercase tracking-wider ${statusSignal === "THEORYCRAFT" ? "border-amber-500/60 bg-amber-500/10 text-amber-800 dark:text-amber-200" : statusSignal === "PRECON STOCK" ? "border-sky-500/60 bg-sky-500/10 text-sky-800 dark:text-sky-200" : "border-emerald-500/60 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"}`}>{statusSignal}
            </span>
            <span className="border border-border bg-background px-2 py-1">
              {meta.formatLabel}
            </span>
            <span className="border border-border bg-background px-2 py-1 font-mono text-[10px] uppercase tracking-wider">
              {getEntryEraMeta(entry).label}
            </span>
            {entry.helm?.evidence?.[0]?.url?.startsWith("/blog/") && (
              <Link
                href={entry.helm.evidence[0].url}
                className="border border-primary bg-primary/10 px-2 py-1 text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                READ ARTICLE →
              </Link>
            )}
          </div>
          <h3 className={`${compact ? "mt-2 text-base" : "mt-3 text-xl"} break-words font-bold tracking-tight`}>
            {entry.title}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleCompare}
            disabled={compareDisabled}
            aria-pressed={isCompared}
            className={`inline-flex min-h-9 items-center gap-1 border px-2.5 text-xs font-bold transition-colors disabled:opacity-40 ${
              isCompared
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:border-primary hover:text-primary"
            }`}
          >
            {isCompared ? "✓ Comparing" : "+ Compare"}
          </button>
          <Link
            href={detailHref}
            className="inline-flex min-h-10 items-center gap-2 border border-primary bg-primary px-3 text-xs font-bold text-primary-foreground hover:opacity-90"
            aria-label={`Open visual deck page for ${entry.title}`}
          >
            Visual deck page <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <a
            href={`#${entry.id}`}
            className="inline-flex min-h-9 items-center border border-border px-3 text-xs font-semibold text-muted-foreground hover:border-primary hover:text-primary"
            aria-label={`Direct link to ${entry.title}`}
          >
            Direct link
          </a>
          </div>
        </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>
          Main: {entry.mainCopies} copies · {entry.mainRows} rows
        </span>
        <span>
          Sideboard: {entry.sideboardCopies} copies · {entry.sideboardRows} rows
        </span>
        {meta.contextualTarget !== null && (
          <span>Contextual target: {meta.contextualTarget} main copies</span>
        )}
      </div>
      {!compact && meta.formatNote && (
        <p className="mt-3 border-l-4 border-amber-500 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100">
          {meta.formatNote}
        </p>
      )}
      {!compact && entry.sourceSectionsOmitted && (
        <p className="mt-3 border-l-4 border-amber-500 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100">
          One or more source sections were unavailable in the export and are
          omitted here. This is not the complete Deckbox record.
        </p>
      )}
      {!compact && (
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          {entry.creditLine}
        </p>
      )}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`list-${entry.id}`}
        className={`${compact ? "mt-3 min-h-9 px-3 text-xs" : "mt-4 min-h-10 px-4 text-sm"} inline-flex items-center gap-2 border border-primary bg-primary font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2`}
      >
        {open
          ? "Hide exact card list"
          : `Review exact card list · ${entry.mainCopies} main copies`}
        <ChevronDown
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
        </div>
      </div>
      {open && (
        <div
          id={`list-${entry.id}`}
          className="mt-5 grid gap-5 border-t-2 border-border pt-5 lg:grid-cols-2"
        >
          <CardRows
            heading={`Main · ${entry.mainCopies} copies`}
            cards={entry.main}
          />
          <CardRows
            heading={`Sideboard · ${entry.sideboardCopies} copies`}
            cards={entry.sideboard}
          />
          <p className="text-xs leading-5 text-muted-foreground lg:col-span-2">
            Card rows follow the saved source order. Printings are not pinned as
            specific physical copies. Contextual count labels are not legality
            or completion checks.
          </p>
        </div>
      )}
    </article>
  );
}

function getDeckCardNameMap(entry: DeckGalleryEntry): Map<string, string> {
  const map = new Map<string, string>();
  for (const card of [...(entry.main ?? []), ...(entry.sideboard ?? [])]) {
    const name = card.name.trim();
    const lower = name.toLowerCase();
    if (name && !map.has(lower)) map.set(lower, name);
  }
  return map;
}

function getMakesItHumCount(entry: DeckGalleryEntry): number {
  const anyEntry = entry as any;
  if (Array.isArray(anyEntry.makesItHum)) return anyEntry.makesItHum.length;
  if (Array.isArray(anyEntry.helm?.cards)) return anyEntry.helm.cards.length;
  if (Array.isArray(anyEntry.helm?.evidence)) return anyEntry.helm.evidence.length;
  return anyEntry.helm ? 1 : 0;
}

function CompareDecksModal({
  deckA,
  deckB,
  onClose,
}: {
  deckA: DeckGalleryEntry;
  deckB: DeckGalleryEntry;
  onClose: () => void;
}) {
  const mapA = getDeckCardNameMap(deckA);
  const mapB = getDeckCardNameMap(deckB);
  const sharedCards = Array.from(mapA.entries())
    .filter(([lower]) => mapB.has(lower))
    .map(([, name]) => name)
    .sort((a, b) => a.localeCompare(b));
  const uniqueACount = Array.from(mapA.keys()).filter(k => !mapB.has(k)).length;
  const uniqueBCount = Array.from(mapB.keys()).filter(k => !mapA.has(k)).length;
  const metaA = getDeckGalleryDisplayMeta(deckA);
  const metaB = getDeckGalleryDisplayMeta(deckB);
  const colorsA = Array.isArray((deckA as any).colors) && (deckA as any).colors.length ? (deckA as any).colors.join(", ") : "—";
  const colorsB = Array.isArray((deckB as any).colors) && (deckB as any).colors.length ? (deckB as any).colors.join(", ") : "—";
  const humA = getMakesItHumCount(deckA);
  const humB = getMakesItHumCount(deckB);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Compare Two Decks"
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto border border-primary bg-card p-5 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b-2 border-border pb-3">
          <h2 className="flex items-center gap-2 text-lg font-black uppercase tracking-wider">
            <Columns2 className="h-5 w-5 text-primary" aria-hidden="true" />
            Side-by-Side Deck Comparison
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison modal"
            className="inline-flex h-8 w-8 items-center justify-center border border-border bg-background hover:border-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {[
            { deck: deckA, meta: metaA, colors: colorsA, uniqueCount: uniqueACount, humCount: humA },
            { deck: deckB, meta: metaB, colors: colorsB, uniqueCount: uniqueBCount, humCount: humB },
          ].map(({ deck, meta, colors, uniqueCount, humCount }) => (
            <div key={deck.id} className="border border-border bg-background p-4 space-y-2">
              <h3 className="text-base font-bold">{deck.title}</h3>
              <dl className="grid grid-cols-2 gap-2 font-mono text-xs">
                <div>
                  <dt className="text-muted-foreground">Format</dt>
                  <dd className="font-bold">{meta.formatLabel}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Colors</dt>
                  <dd className="font-bold">{colors}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Unique cards</dt>
                  <dd className="font-bold text-primary">{uniqueCount}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Makes It Hum</dt>
                  <dd className="font-bold">{humCount}</dd>
                </div>
              </dl>
            </div>
          ))}
        </div>

        <div className="mt-5 border border-border bg-background p-4">
          <h3 className="font-mono text-xs font-black uppercase tracking-wider text-primary">
            Shared Cards ({sharedCards.length})
          </h3>
          {sharedCards.length === 0 ? (
            <p className="mt-2 text-xs text-muted-foreground">No shared cards between these two decks.</p>
          ) : (
            <ul className="mt-3 grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
              {sharedCards.map(name => (
                <li key={name} className="border border-border bg-card px-2.5 py-1 text-xs font-medium">
                  {name}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function SpotlightCards({ payload }: { payload: DeckGalleryPayload | null }) {
  const publishedTitles = new Set(
    (payload?.entries ?? []).filter(isRobertEntry).map(entry => entry.title)
  );
  const highlights = ROBERT_SPOTLIGHTS.filter(item =>
    publishedTitles.has(item.deckTitle)
  );
  if (!highlights.length) return null;
  return (
    <section
      className="mx-auto mt-8 max-w-5xl"
      aria-labelledby="craftsmanship-heading"
    >
      <div className="border-l-4 border-primary bg-muted/50 p-4 text-sm leading-6">
        <strong>Editorial note:</strong> The spotlights separate observed
        source-list facts from a curator’s interpretation. They do not claim
        Robert stated those strategies, that a list was tested, or that a card
        choice proves a power level or endorsement.
      </div>
      <h2
        id="craftsmanship-heading"
        className="mt-7 text-2xl font-black tracking-tight"
      >
        Craftsmanship spotlights
      </h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {highlights.map(item => (
          <article
            key={item.deckTitle}
            className="border border-border bg-card p-5 shadow-sm"
          >
            <h3 className="break-words text-lg font-bold">{item.deckTitle}</h3>
            <p className="mt-3 border-l-4 border-emerald-600 pl-3 text-sm leading-6">
              <strong>Source facts:</strong> {item.sourceFacts}
            </p>
            <p className="mt-3 border-l-4 border-primary pl-3 text-sm leading-6 text-muted-foreground">
              <strong className="text-foreground">Editorial read:</strong>{" "}
              {item.editorialRead}
            </p>
            <div
              className="mt-3 flex flex-wrap gap-2"
              aria-label="Cards mentioned in this spotlight"
            >
              {item.cards.map(card => (
                <span
                  key={card}
                  className="border border-border bg-background px-2 py-1 text-xs"
                >
                  {card}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function DeckGalleryPage({ mode }: { mode: GalleryMode }) {
  const [, navigate] = useLocation();
  const [payload, setPayload] = useState<DeckGalleryPayload | null>(null);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState(() =>
    readPublicBrowseState(
      typeof window === "undefined" ? "" : window.location.search,
      "status"
    ).query
  );
  const [statusFilter, setStatusFilter] = useState(() =>
    readPublicBrowseState(
      typeof window === "undefined" ? "" : window.location.search,
      "status"
    ).filter
  );
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("all"); const [includeCollectors, setIncludeCollectors] = useState(false); const [eraFilter, setEraFilter] = useState<EraFilter>("all"); const [spoilerFree, setSpoilerFree] = useState(false); const [recentDecks, setRecentDecks] = useState<RecentDeckItem[]>(() => { try { const raw = localStorage.getItem(RECENT_DECKS_STORAGE_KEY); const parsed = raw ? JSON.parse(raw) : []; return Array.isArray(parsed) ? parsed.filter((d): d is RecentDeckItem => Boolean(d && typeof d.slug === "string" && typeof d.title === "string")).slice(0, 5) : []; } catch { return []; } });
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const [sortOrder, setSortOrder] = useState<SortOrder>("default");
  const [density, setDensity] = useState<GalleryDensity>(() => {
    try {
      return localStorage.getItem(DENSITY_STORAGE_KEY) === "compact" ? "compact" : "cozy";
    } catch {
      return "cozy";
    }
  });
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(DENSITY_STORAGE_KEY, density);
    } catch {
      // ignore storage errors
    }
  }, [density]);

  useEffect(() => {
    const title =
      mode === "robogles"
        ? "Robert “Robogles” Deckcraft Showcase | MTG Tracker"
        : mode === "wip"
          ? "WIP & Offbeat Decks | MTG Tracker"
          : "Deck Gallery | MTG Tracker";
    document.title = title;
    let active = true;
    loadDeckGallery()
      .then(data => {
        if (active) setPayload(data);
      })
      .catch((reason: unknown) => {
        if (active)
          setLoadError(
            reason instanceof Error
              ? reason.message
              : "Deck Gallery is temporarily unavailable."
          );
      });
    return () => {
      active = false;
    };
  }, [mode]);

  useEffect(() => {
    replacePublicBrowseState({ query: search, filter: statusFilter }, "status");
  }, [search, statusFilter, mode]);

  const baseEntries = useMemo(() => {
    const entries = payload?.entries ?? [];
    if (mode === "robogles") return entries.filter(isRobertEntry);
    if (mode === "wip") return entries.filter(isDeckGalleryWip);
    return entries;
  }, [payload, mode]);

  const statuses = useMemo(
    () =>
      Array.from(
        new Set(
          baseEntries.map(
            entry => getDeckGalleryDisplayMeta(entry).displayStatus
          )
        )
      ).sort((a, b) => a.localeCompare(b)),
    [baseEntries]
  );

  useEffect(() => {
    if (payload && statusFilter !== "all" && !statuses.includes(statusFilter))
      setStatusFilter("all");
  }, [payload, statusFilter, statuses]);

  const visibleEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return baseEntries.filter(entry => {
      const meta = getDeckGalleryDisplayMeta(entry); if (spoilerFree) { const yr = entry.releaseYear ?? getEntryEraMeta(entry).year; const st = `${entry.setCode ?? ""} ${entry.id} ${entry.title} ${entry.setName ?? ""}`; if ((yr >= 2027 && yr < 9999) || /\b(NAU|SOS)\b/i.test(st) || /\b202[7-9]\b/.test(st)) return false; } if (eraFilter !== "all") { const yr = entry.releaseYear ?? getEntryEraMeta(entry).year; if (eraFilter === "c13-c15" && !(yr >= 2013 && yr <= 2015)) return false; if (eraFilter === "c16-c18" && !(yr >= 2016 && yr <= 2018)) return false; if (eraFilter === "2020-2024" && !(yr >= 2020 && yr <= 2024)) return false; if (eraFilter === "2025-2026" && !(yr >= 2025 && yr <= 2026)) return false; }
      if (!includeCollectors && /collector'?s\s+edition/i.test(entry.title)) return false; if (statusFilter !== "all" && meta.displayStatus !== statusFilter)
        return false;
      if (quickFilter === "ready-to-play") {
        if (isDeckGalleryWip(entry)) return false;
      } else if (quickFilter === "precons-all") {
        const anyEntry = entry as any;
        const text = `${entry.id} ${entry.title} ${entry.creditLine ?? ""} ${meta.displayStatus}`.toLowerCase();
        const isPrecon =
          anyEntry.category === "precon" ||
          anyEntry.source === "commanderDecklists" ||
          text.includes("precon");
        if (!isPrecon) return false;
      } else if (quickFilter === "precon-swerve") {
        const text = `${entry.id} ${entry.title} ${meta.displayStatus}`.toLowerCase();
        if (!text.includes("precon-swerve") && !text.includes("precon swerve")) return false;
      } else if (quickFilter === "featured") {
        const text = `${entry.id} ${entry.title} ${meta.displayStatus}`.toLowerCase();
        if (
          entry.id !== "borg-cube-zero-dollar-collective" &&
          !text.includes("star-trek") &&
          !text.includes("star trek") &&
          !text.includes("zero-cut") &&
          !text.includes("zero cut") &&
          !text.includes("precon-swerve") &&
          !text.includes("precon swerve")
        ) {
          return false;
        }
      } else if (quickFilter === "commander") {
        if (!meta.formatLabel.toLowerCase().includes("commander")) return false;
      } else if (quickFilter === "brawlternative") {
        if (!meta.formatLabel.toLowerCase().includes("brawl")) return false;
      }
      if (!query) return true;
      return [
        entry.id, entry.title,
        entry.creditLine,
        entry.savedFormat ?? "",
        meta.formatLabel,
        meta.displayStatus,
      ]
        .concat(
          entry.main.map(card => card.name),
          entry.sideboard.map(card => card.name)
        )
        .join(" ")
        .toLowerCase()
        .includes(query);
    }).sort((a, b) => {
      if (sortOrder === "oldest") {
        const ea = getEntryEraMeta(a);
        const eb = getEntryEraMeta(b);
        if (ea.order !== eb.order) return ea.order - eb.order;
        return a.title.localeCompare(b.title);
      }
      if (sortOrder === "newest") {
        const ea = getEntryEraMeta(a);
        const eb = getEntryEraMeta(b);
        const aKnown = ea.order < 9999;
        const bKnown = eb.order < 9999;
        if (aKnown !== bKnown) return aKnown ? -1 : 1;
        if (ea.order !== eb.order) return eb.order - ea.order;
        return a.title.localeCompare(b.title);
      }
      if (statusFilter !== "all") return 0;
      const rank = (e: (typeof baseEntries)[number]) => {
        if (e.id === "borg-cube-zero-dollar-collective") return 0;
        const text = `${e.id} ${e.title}`.toLowerCase();
        if (text.includes("star-trek") || text.includes("star trek") || text.includes("zero-cut") || text.includes("zero cut")) return 1;
        return 2;
      };
      return rank(a) - rank(b);
    });
  }, [baseEntries, search, statusFilter, quickFilter, sortOrder, includeCollectors, eraFilter, spoilerFree]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, quickFilter, mode]);

  const totalPages = Math.max(1, Math.ceil(visibleEntries.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedEntries = useMemo(() => {
    if (showAll) return visibleEntries;
    const start = (currentPage - 1) * PAGE_SIZE;
    return visibleEntries.slice(start, start + PAGE_SIZE);
  }, [visibleEntries, currentPage, showAll]);

  const compareDecks = useMemo(
    () =>
      compareIds
        .map(id => (payload?.entries ?? []).find(e => e.id === id))
        .filter((e): e is DeckGalleryEntry => Boolean(e)),
    [compareIds, payload]
  );

  function toggleExpanded(id: string) {
    setExpandedIds(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleCompare(id: string) {
    setCompareIds(current => {
      if (current.includes(id)) return current.filter(item => item !== id);
      if (current.length >= 2) return current;
      return [...current, id];
    });
  }

  function handleShufflePick() {
    const pool = visibleEntries.length > 0 ? visibleEntries : baseEntries;
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const slug = (pick as any).slug || pick.id;
    navigate(`/deck-gallery/${slug}`);
  }

  const listLabel =
    mode === "robogles"
      ? "Robogles title-credit source lists"
      : mode === "wip"
        ? "WIP and offbeat source lists"
        : "Deck Gallery source lists";

  return (
    <main className="container min-h-[75vh] py-8 sm:py-12">
      <PageIntro mode={mode} payload={payload} />
      <RouteTabs mode={mode} />
      {mode === "catalog" && <DeckGalleryStatsPanel />}
      {mode === "catalog" && <SharedConceptShelfFeature />}
      {mode === "robogles" && <SpotlightCards payload={payload} />}

      <section
        className="mx-auto mt-7 max-w-7xl"
        aria-label={listLabel}
        aria-live="polite"
      >{recentDecks.length > 0 && (<section aria-label="Recently Viewed Decks" className="mb-4 border border-border bg-card p-3 sm:p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-mono text-xs font-black uppercase tracking-wider text-primary">Recently Viewed (5-Deck Strip)</p><button type="button" onClick={() => { setRecentDecks([]); try { localStorage.removeItem(RECENT_DECKS_STORAGE_KEY); } catch {} }} className="text-xs font-bold text-muted-foreground hover:text-foreground">Clear</button></div><div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{recentDecks.map(item => (<Link key={item.slug} href={`/deck-gallery/${item.slug}`} className="block border border-border bg-background p-2 transition-colors hover:border-primary"><p className="truncate text-xs font-bold text-foreground">{item.title}</p>{item.commander && <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{item.commander}</p>}</Link>))}</div></section>)}<div className="mb-3 flex flex-wrap items-center justify-between gap-2 border border-border bg-muted/30 p-2.5"><div className="flex flex-wrap items-center gap-2" role="group" aria-label="Precon Release-Year Jump Bar"><span className="font-mono text-[11px] font-black uppercase tracking-wider text-muted-foreground">Precon Era:</span>{ERA_FILTERS.map(era => { const active = eraFilter === era.id; return (<button key={era.id} type="button" onClick={() => setEraFilter(era.id)} aria-pressed={active} className={`border px-3 py-1 text-xs font-bold transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-primary"}`}>{era.label}</button>); })}</div><button type="button" onClick={() => setSpoilerFree(prev => !prev)} aria-pressed={spoilerFree} className={`border px-3 py-1 text-xs font-bold transition-colors ${spoilerFree ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-primary"}`}>Spoiler-Free {spoilerFree ? "(On)" : "(Off)"}</button></div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Quick filters"><button type="button" onClick={() => setIncludeCollectors(prev => !prev)} aria-pressed={includeCollectors} className={`border px-3 py-1.5 text-xs font-bold transition-colors ${includeCollectors ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-primary"}`}>Include Collector&apos;s</button>
            {QUICK_FILTERS.map(filter => {
              const active = quickFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setQuickFilter(filter.id)}
                  aria-pressed={active}
                  className={`border px-3 py-1.5 text-xs font-bold transition-colors ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:border-primary"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleShufflePick}
              disabled={!baseEntries.length}
              className="inline-flex min-h-9 items-center gap-2 border border-primary bg-primary/10 px-3 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground disabled:opacity-40"
            >
              <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
              Shuffle &amp; Pick Random Deck
            </button>
            <div className="inline-flex border border-border bg-background" role="group" aria-label="Gallery density">
              <button
                type="button"
                onClick={() => setDensity("cozy")}
                aria-pressed={density === "cozy"}
                className={`inline-flex min-h-9 items-center gap-1.5 px-3 text-xs font-bold transition-colors ${
                  density === "cozy" ? "bg-primary text-primary-foreground" : "text-foreground hover:text-primary"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                Cozy
              </button>
              <button
                type="button"
                onClick={() => setDensity("compact")}
                aria-pressed={density === "compact"}
                className={`inline-flex min-h-9 items-center border-l-2 border-border px-3 text-xs font-bold transition-colors ${
                  density === "compact" ? "bg-primary text-primary-foreground" : "text-foreground hover:text-primary"
                }`}
              >
                Compact
              </button>
            </div>
                <select
                  aria-label="Sort decks chronologically"
                  value={sortOrder}
                  onChange={e => setSortOrder(e.target.value as SortOrder)}
                  className="min-h-9 border border-border bg-background px-3 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="default">Sort: Featured</option>
                  <option value="oldest">Sort: Oldest (C13 → 2026)</option>
                  <option value="newest">Sort: Newest (2026 → C13)</option>
                </select>
          </div>
        </div>
        <div className="mb-4 grid gap-3 border border-border bg-muted/40 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-4">
          <label className="flex min-h-11 items-center gap-2 border border-border bg-background px-3 focus-within:border-primary">
            <Search
              className="h-4 w-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <span className="sr-only">
              Search titles, cards, and saved formats
            </span>
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              placeholder="Search titles, cards, or saved format"
            />
          </label>
          <label className="flex min-h-11 items-center gap-2 border border-border bg-background px-3 text-sm">
            <span className="shrink-0 text-muted-foreground">Status</span>
            <select
              value={statusFilter}
              onChange={event => setStatusFilter(event.target.value)}
              className="min-w-32 bg-transparent py-2 outline-none"
            >
              <option value="all">All statuses</option>
              {statuses.map(status => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="mb-3 text-xs text-muted-foreground" role="status">
          Showing {pagedEntries.length} of {visibleEntries.length} matching lists ({baseEntries.length} total) · original lists are not modified.
        </p>

        {loadError && (
          <div
            className="border border-destructive/40 bg-destructive/5 p-5 text-sm leading-6"
            role="alert"
          >
            {loadError}
          </div>
        )}
        {!payload && !loadError && (
          <div
            className="border border-border bg-card p-5 text-sm text-muted-foreground"
            role="status"
          >
            Loading approved public source lists…
          </div>
        )}
        {payload && visibleEntries.length === 0 && (
          <div className="border border-dashed border-border p-7 text-sm text-muted-foreground">
            No lists match this search.
          </div>
        )}
        {payload && visibleEntries.length > 0 && (
          <>
          <div className={density === "compact" ? "grid gap-3 md:grid-cols-2 xl:grid-cols-3" : "grid gap-4 xl:grid-cols-2"}>
            {pagedEntries.map(entry => {
              const isCompared = compareIds.includes(entry.id);
              return (
                <DeckCard
                  key={entry.id}
                  entry={entry}
                  detailHref={buildPublicBrowseHref(
                    `/deck-gallery/${entry.id}`,
                    { query: search, filter: statusFilter },
                    "status"
                  )}
                  open={expandedIds.has(entry.id)}
                  onToggle={() => toggleExpanded(entry.id)}
                  density={density}
                  isCompared={isCompared}
                  compareDisabled={compareIds.length >= 2 && !isCompared}
                  onToggleCompare={() => toggleCompare(entry.id)}
                />
              );
            })}
          </div>
            {visibleEntries.length > PAGE_SIZE && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-border pt-4">
                <div className="flex flex-wrap items-center gap-3">
                  {!showAll ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={currentPage <= 1}
                        className="inline-flex min-h-10 items-center border border-border bg-background px-4 text-xs font-bold disabled:opacity-40 hover:border-primary"
                      >
                        Previous
                      </button>
                      <span className="font-mono text-xs font-bold text-muted-foreground">
                        Page {currentPage} of {totalPages}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage >= totalPages}
                        className="inline-flex min-h-10 items-center border border-border bg-background px-4 text-xs font-bold disabled:opacity-40 hover:border-primary"
                      >
                        Next
                      </button>
                    </>
                  ) : (
                    <span className="font-mono text-xs font-bold text-muted-foreground">
                      Showing all {visibleEntries.length} items
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowAll(prev => !prev)}
                  aria-pressed={showAll}
                  className={`inline-flex min-h-10 items-center border px-4 text-xs font-bold transition-colors ${
                    showAll
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:border-primary"
                  }`}
                >
                  {showAll ? "Paginate (24/page)" : "Show All"}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {compareDecks.length >= 1 && (
        <div
          className="sticky bottom-4 z-40 mx-auto mt-6 flex max-w-4xl flex-wrap items-center justify-between gap-3 border border-primary bg-card p-3 shadow-lg sm:px-5"
          role="region"
          aria-label="Deck comparison bar"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <Columns2 className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Compare ({compareDecks.length}/2):</span>
            {compareDecks.map(d => (
              <span key={d.id} className="inline-flex items-center gap-1 border border-border bg-background px-2 py-1">
                <span className="max-w-[180px] truncate">{d.title}</span>
                <button
                  type="button"
                  onClick={() => toggleCompare(d.id)}
                  aria-label={`Remove ${d.title} from compare`}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="border border-border bg-background px-3 py-1.5 text-xs font-bold text-muted-foreground hover:border-primary hover:text-foreground"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={compareDecks.length < 2}
              onClick={() => setCompareModalOpen(true)}
              className="border border-primary bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-40"
            >
              Compare Side-by-Side
            </button>
          </div>
        </div>
      )}

      {compareModalOpen && compareDecks.length === 2 && (
        <CompareDecksModal
          deckA={compareDecks[0]}
          deckB={compareDecks[1]}
          onClose={() => setCompareModalOpen(false)}
        />
      )}

      <footer className="mx-auto mt-9 max-w-7xl border-t-2 border-border pt-4 text-xs leading-5 text-muted-foreground">
        Counts and target labels are structural context only. A count-compatible
        list is not confirmed complete; over-target labels are not legal or
        format checks. Twenty Vintage-tagged lists with more than 100 main
        copies are displayed as oversized Commander brews per Kris’s
        clarification; their saved Vintage source label remains noted and no
        rows were changed. Three exports omit unavailable source sections, which
        are marked on their entries. No Deckbox record IDs, source archive,
        collection ownership matches, or collection-derived recommendations are
        included.
      </footer>
      <div className="mx-auto max-w-5xl">
        <details className="mt-8 border border-border bg-card p-4">
          <summary className="cursor-pointer font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Archive &amp; source notes
          </summary>
          <SourceBoundary mode={mode} />
        </details>
      </div>
    </main>
  );
}

export default function DeckGallery() {
  return <DeckGalleryPage mode="catalog" />;
}

export function DeckGalleryWip() {
  return <DeckGalleryPage mode="wip" />;
}

export function RoboglesDeckShowcase() {
  return <DeckGalleryPage mode="robogles" />;
}
