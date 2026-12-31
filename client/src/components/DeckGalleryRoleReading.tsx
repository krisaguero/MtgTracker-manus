import React, { useEffect, useState } from "react";
import { Link } from "wouter";
import { CardImageZoom } from "@/components/CardImageZoom";
import { cardIndexHref } from "@/components/CardIndexLink";
import {
  getDeckGalleryCardImageUri,
  getPublicCardImageSrcSet,
} from "@/lib/deckGalleryImageUris";
import {
  getDeckGalleryRoleReading,
  getDeckGalleryRemainderCards,
  type DeckGalleryCategory,
  type DeckGalleryCategoryCard,
  type DeckGalleryRoleReading as Reading,
} from "@/lib/deckGalleryRoles";
import type { DeckGalleryEntry } from "@/lib/deckGallery";
import { getMarketCardImageUrls } from "@/lib/marketCardArtLookup";
import { type MakeItHumPick, getMakesItHumMap, resolveMakesItHum } from "@/lib/makesItHum";

type DeckSourceView = Pick<
  DeckGalleryEntry,
  | "id"
  | "main"
  | "sideboard"
  | "mainCopies"
  | "sideboardCopies"
  | "sourceZones"
>;
type ViewMode = "categories" | "saved-order";

function CardGrid({
  cards,
  view, makesItHumMap,
}: {
  cards: DeckGalleryCategoryCard[];
  view: "category" | "remainder"; makesItHumMap: Map<string, MakeItHumPick>;
}) {
  const [liveImages, setLiveImages] = useState<Record<string, string>>({});
  useEffect(() => {
    const missing = cards.filter(card => !getDeckGalleryCardImageUri(card.name, "normal"));
    if (!missing.length) return;
    let cancelled = false;
    for (const card of missing) {
      getMarketCardImageUrls(card.name).then(urls => {
         if (cancelled || !urls) return;
        const resolved = urls.normal ?? urls.small;
       if (resolved) {
           setLiveImages(prev => (prev[card.name] === resolved ? prev : { ...prev, [card.name]: resolved }));
         }
      });
    }
    return () => { cancelled = true; };
    }, [cards]);
    if (!cards.length) return null;
  return( 
    <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {cards.map(card => { const humPick = makesItHumMap.get(card.name.trim().toLowerCase()); return (
        <li
          key={card.name}
          data-gallery-card-name={card.name}
          data-gallery-card-view={view}
          className={`min-w-0 border p-2 ${humPick ? "border-primary ring-2 ring-primary/60 bg-primary/5" : "border-border bg-background"}`}
        >
          <div className="aspect-[488/680] overflow-hidden bg-muted">
              <CardImageZoom
                src={getDeckGalleryCardImageUri(card.name, "normal") ?? liveImages[card.name]}
                srcSet={getPublicCardImageSrcSet(card.name)}
                sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                alt={`${card.name} representative card image`}
              className="h-full w-full"
            />
          </div>
          <div className="mt-2 flex items-start justify-between gap-1 text-[11px] leading-4">
            <Link href={cardIndexHref(card.name)} className="min-w-0 break-words font-semibold text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary">{card.name}</Link>
            <span className="shrink-0 font-mono tabular-nums text-muted-foreground">
              {card.quantity}×
            </span>
          </div> {humPick ? (<div className="mt-1"><span title={humPick.reason} className="inline-block bg-primary px-1.5 py-0.5 font-mono text-[9px] font-black uppercase tracking-wider text-primary-foreground">Makes it hum</span></div>) : null}
        </li>
      ); })}
    </ul>
  );
}

function CategoryGroup({ category, makesItHumMap }: { category: DeckGalleryCategory; makesItHumMap: Map<string, MakeItHumPick> }) {
  return (
    <article className="min-w-0 border-2 border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="text-lg font-black">{category.title}</h4>
        <span className="shrink-0 border border-border bg-background px-2 py-1 font-mono text-[10px] font-bold">
          {category.copies} copies · {category.rows} cards
        </span>
      </div>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        {category.description}
      </p>
      <CardGrid cards={category.cards} view="category" makesItHumMap={makesItHumMap} />
    </article>
  );
}

function CategorySection({
  title,
  categories, makesItHumMap,
}: {
  title: string;
  categories: DeckGalleryCategory[]; makesItHumMap: Map<string, MakeItHumPick>;
}) {
  if (!categories.length) return null;
  return (
    <section aria-label={title} className="mt-6">
      <h3 className="border-b-2 border-border pb-2 text-xl font-black tracking-tight">
        {title}
      </h3>
      <div className="mt-4 grid gap-4">
        {categories.map(category => (
          <CategoryGroup key={category.id} category={category} makesItHumMap={makesItHumMap} />
        ))}
      </div>
    </section>
  );
}

function RemainderSection({
  title,
  sourceRows,
  categories, makesItHumMap,
}: {
  title: string;
  sourceRows: DeckSourceView["main"];
  categories: DeckGalleryCategory[]; makesItHumMap: Map<string, MakeItHumPick>;
}) {
  const cards = getDeckGalleryRemainderCards(sourceRows, categories);
  if (!cards.length) return null;
  const copies = cards.reduce((total, card) => total + card.quantity, 0);
  return (
    <section aria-label={title} className="mt-7">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-border pb-2">
        <h3 className="text-xl font-black tracking-tight">{title}</h3>
        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          {copies} remaining copies · {cards.length} cards
        </p>
      </div>
      <CardGrid cards={cards} view="remainder" makesItHumMap={makesItHumMap} />
    </section>
  );
}

function SectionCountReconciliation({
  section,
  sourceRows,
  categories,
}: {
  section: "Main" | "Sideboard";
  sourceRows: DeckSourceView["main"];
  categories: DeckGalleryCategory[];
}) {
  const categoryCopies = categories.reduce(
    (total, category) =>
      total + category.cards.reduce((copies, card) => copies + card.quantity, 0),
    0
  );
  const remainderCopies = getDeckGalleryRemainderCards(sourceRows, categories)
    .reduce((total, card) => total + card.quantity, 0);
  const sourceCopies = sourceRows.reduce((total, card) => total + card.quantity, 0);
  const reconciled = categoryCopies + remainderCopies === sourceCopies;
  return (
    <p
      data-count-reconciliation={section.toLocaleLowerCase()}
      aria-label={`${section} category count reconciliation`}
      className="mt-4 border border-border bg-background px-3 py-2 text-xs leading-5"
    >
      <strong>{section}:</strong> {categoryCopies} functional category copies + {remainderCopies} {section.toLocaleLowerCase()} fallback copies = {sourceCopies} saved {section.toLocaleLowerCase()} copies
      <span className={`ml-1 font-bold ${reconciled ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}`}>
        {reconciled ? "· balances with saved list" : "· count mismatch"}
      </span>
    </p>
  );
}

function ExactSavedOrderList({ entry, makesItHumMap }: { entry: DeckSourceView ; makesItHumMap: Map<string, MakeItHumPick>}) {
  const rows = (title: string, cards: DeckSourceView["main"]) => (
    <section aria-label={title}>
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border pb-2">
        <h4 className="font-mono text-xs font-black uppercase tracking-[0.16em] text-primary">
          {title}
        </h4>
        <span className="text-xs text-muted-foreground">
          {cards.reduce((total, card) => total + card.quantity, 0)} copies · {cards.length} source rows
        </span>
      </div>
      {cards.length ? (
        <ol className="mt-2 divide-y divide-border border-2 border-border bg-background">
          {cards.map((card, index) => { const humPick = makesItHumMap.get(card.name.trim().toLowerCase()); return (
            <li
              key={`${card.name}-${index}`}
              className={`flex items-start justify-between gap-4 px-3 py-2 text-sm ${humPick ? "border-primary ring-2 ring-primary/60 bg-primary/5" : ""}`}
            >
              <span className="min-w-0 break-words"><Link href={cardIndexHref(card.name)} className="text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary">{card.name}</Link> {humPick ? (<span title={humPick.reason} className="ml-2 inline-block bg-primary px-1.5 py-0.5 font-mono text-[9px] font-black uppercase tracking-wider text-primary-foreground">Makes it hum</span>) : null}</span>
              <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                {card.quantity}×
              </span>
            </li>
          ); })}
        </ol>
      ) : (
        <p className="mt-2 border-2 border-dashed border-border p-4 text-sm text-muted-foreground">
          No exported rows in this section.
        </p>
      )}
    </section>
  );

  return (
    <div className="mt-6 grid gap-5 border-t-2 border-border pt-5 lg:grid-cols-2">
      {rows(`Main deck · ${entry.mainCopies} copies`, entry.main)}
      {rows(`Sideboard · ${entry.sideboardCopies} copies`, entry.sideboard)}
      {entry.sourceZones && (
        <>
          {rows(
            `Commander zone · ${entry.sourceZones.commander.reduce((total, card) => total + card.quantity, 0)} copies`,
            entry.sourceZones.commander
          )}
          {rows(
            `Maybeboard · ${entry.sourceZones.maybeboard.reduce((total, card) => total + card.quantity, 0)} copies`,
            entry.sourceZones.maybeboard
          )}
        </>
      )}
      <p className="text-xs leading-5 text-muted-foreground lg:col-span-2">
        This is the complete list in the saved source order, with original rows and quantities unchanged. Main deck, sideboard, commander zone, and maybeboard remain separate. Contextual counts are not legality or completion checks.
      </p>
    </div>
  );
}

/** Exported for focused tests of the two mutually exclusive presentation modes. */
export function DeckGalleryCardPresentation({
  entry,
  reading,
  view,
  makesItHumMap = new Map(),
}: {
  entry: DeckSourceView;
  reading?: Reading;
  view: ViewMode;
  makesItHumMap?: Map<string, MakeItHumPick>;
}) {
  if (view === "saved-order") return <ExactSavedOrderList entry={entry} makesItHumMap={makesItHumMap} />;

  const mainCategories = reading?.main ?? [];
  const sideboardCategories = reading?.sideboard ?? [];
  return (
    <>
      {!mainCategories.length && !sideboardCategories.length && (
        <p className="mt-5 border border-dashed border-border p-4 text-sm leading-6 text-muted-foreground">
          No clear theme or named package was identified for categories. The saved cards remain in the main-deck and sideboard sections below.
        </p>
      )}
      <SectionCountReconciliation
        section="Main"
        sourceRows={entry.main}
        categories={mainCategories}
      />
      <CategorySection title="Main deck categories" categories={mainCategories}  makesItHumMap={makesItHumMap}/>
      <RemainderSection
        title="Main (functional fallback)"
        sourceRows={entry.main}
        categories={mainCategories}
          makesItHumMap={makesItHumMap}
      />
      <SectionCountReconciliation
        section="Sideboard"
        sourceRows={entry.sideboard}
        categories={sideboardCategories}
      />
      <CategorySection title="Sideboard categories" categories={sideboardCategories} makesItHumMap={makesItHumMap} />
      <RemainderSection
        title="Sideboard (functional fallback)"
        sourceRows={entry.sideboard}
        categories={sideboardCategories}
makesItHumMap={makesItHumMap}
      />
    </>
  );
}

export function DeckGalleryRoleReading({ entry, makesItHumPicks }: { entry: DeckGalleryEntry; makesItHumPicks?: MakeItHumPick[] }) {
  const [view, setView] = useState<ViewMode>("categories");
  const reading = getDeckGalleryRoleReading(entry.id);
const effectivePicks = makesItHumPicks ?? resolveMakesItHum({ roleReading: reading });
const makesItHumMap = getMakesItHumMap(effectivePicks);
  const commanderNames = entry.helm.commanders.map(card => card.name);

  return (
    <section
      className="mt-8 border-2 border-primary/35 bg-primary/5 p-4 sm:p-6"
      aria-labelledby={`role-reading-${entry.id}`}
    >
      <header className="border-b border-border pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">
              Editorial theme and package view
            </p>
            <h2
              id={`role-reading-${entry.id}`}
              className="mt-2 text-2xl font-black tracking-tight sm:text-3xl"
            >
              Categories
            </h2>
          </div>
          <button
            type="button"
            aria-pressed={view === "saved-order"}
            onClick={() => setView(current => current === "categories" ? "saved-order" : "categories")}
            className="inline-flex min-h-11 items-center justify-center border-2 border-border bg-background px-3 py-2 text-xs font-bold hover:border-primary"
          >
            {view === "saved-order" ? "Show categories" : "Show exact saved-order list"}
          </button>
        </div>
        <p className="mt-2 max-w-4xl text-sm leading-6 text-muted-foreground">
          Categories combine clear deck themes with EDHREC-style functional roles such as lands, ramp, draw, removal, protection, recursion, and tokens. Each card name appears in at most one category within its zone. These are editorial groupings, not categories supplied by the source list’s author. Switch views to see the complete source list in its exact saved order.
        </p>
      </header>
      {commanderNames.length > 0 && (
        <div
          className="mt-4 border-l-4 border-primary bg-primary/10 px-4 py-3 sm:px-5"
          aria-label="Commander focus"
        >
          <p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">
            Commander focus
          </p>
          <p className="mt-1 text-base font-black">
            {commanderNames.join(" · ")}
          </p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Named mechanic and commander packages stay primary. Functional roles below explain the supporting shell around this helm rather than replacing the deck’s identity.
          </p>
        </div>
      )}
      {entry.sourceZones && (
        <section className="mt-4 border border-amber-500/60 bg-amber-500/5 p-4" aria-label="Preserved source zones">
          <h3 className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">
            Preserved source zones
          </h3>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-black uppercase tracking-wider">Commander zone</p>
              <p className="mt-1 text-sm leading-5">
                {entry.sourceZones.commander.map(card => `${card.quantity}× ${card.name}`).join(", ") || "No exported rows."}
              </p>
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider">Maybeboard</p>
              <p className="mt-1 text-sm leading-5">
                {entry.sourceZones.maybeboard.length
                  ? `${entry.sourceZones.maybeboard.reduce((total, card) => total + card.quantity, 0)} copies · ${entry.sourceZones.maybeboard.length} rows (available in exact saved-order view)`
                  : "No exported rows."}
              </p>
            </div>
          </div>
        </section>
      )}
      <DeckGalleryCardPresentation entry={entry} reading={reading} view={view} makesItHumMap={makesItHumMap} />
    </section>
  );
}
