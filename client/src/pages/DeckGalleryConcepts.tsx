import React, { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { SharedConceptCards } from "@/components/SharedConceptShelf";
import { DeckGalleryAttribution } from "@/components/DeckGalleryAttribution";
import { SHARED_CONCEPT_SHELF_TITLE } from "@/data/sharedConceptShelf";

export default function DeckGalleryConcepts() {
  useEffect(() => {
    document.title = `${SHARED_CONCEPT_SHELF_TITLE} · Concept Shelf | MTG Tracker`;
  }, []);

  return (
    <main className="container min-h-[75vh] py-8 sm:py-12">
      <header className="mx-auto max-w-5xl border-b-2 border-border pb-6">
        <p className="font-mono text-xs font-black uppercase tracking-[0.2em] text-primary">
          Commander concepts · not the completed archive
        </p>
        <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
          {SHARED_CONCEPT_SHELF_TITLE}
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground">
          Works in progress — kept separate from your main roster.
        </p>
        <nav
          aria-label="Deck Gallery sections"
          className="mt-6 flex flex-wrap gap-2"
        >
          <Link
            href="/deck-gallery"
            className="inline-flex min-h-10 items-center gap-2 border-2 border-border bg-background px-4 text-xs font-black text-foreground hover:border-primary hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Deck Gallery
            archive
          </Link>
          <Link
            href="/deck-gallery/concepts"
            aria-current="page"
            className="inline-flex min-h-10 items-center border-2 border-primary bg-primary px-4 text-xs font-black text-primary-foreground"
          >
            Concept Shelf
          </Link>
        </nav>
      </header>

      <section
        className="mx-auto mt-7 max-w-7xl"
        aria-labelledby="concept-lineup-heading"
      >
        <div className="mb-4 border-l-4 border-primary bg-muted/50 p-4 text-sm leading-6">
          Eight concepts, separate from the archive. Linked builds and possible matches are for browsing only.
        </div>
        <h2
          id="concept-lineup-heading"
          className="mb-4 text-2xl font-black tracking-tight"
        >
          Current lineup
        </h2>
        <div className="[&>div>article>p.border-l-2]:hidden">
          <SharedConceptCards />
        </div>
        <p className="mt-5 border-t-2 border-border pt-4 text-xs leading-5 text-muted-foreground">
          Matches are suggestions based on commander names; they do not confirm ownership or legality. Some linked builds use a different commander.
        </p>
      </section>
      <DeckGalleryAttribution />
    </main>
  );
}
