import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import { describe, expect, it } from "vitest";
import DeckGalleryConcepts from "@/pages/DeckGalleryConcepts";
import { SHARED_CONCEPT_ENTRIES, SHARED_CONCEPT_SHELF_DESCRIPTION } from "@/data/sharedConceptShelf";
import type { DeckGalleryPayload } from "@/lib/deckGallery";
import type { DeckGalleryTunedChildrenPayload } from "@/lib/deckGalleryTunedChildren";
import { findConceptMatches, SharedConceptShelfFeature } from "./SharedConceptShelf";

const expectedTitles = [
  "The Queen's Heavy Hitters", "Alesha Recursion Workshop", "Mirri's Controlled Combat",
  "Krang in the Machine", "Energy Blink Lab", "Mothman Proliferation Lab",
  "Shredder's Scrap Heap", "Kess · Spells and Locusts",
];
const escapeHtml = (value: string) => renderToStaticMarkup(<>{value}</>);
const pageMarkup = renderToStaticMarkup(<Router ssrPath="/deck-gallery/concepts"><DeckGalleryConcepts /></Router>);
const featureMarkup = renderToStaticMarkup(<Router ssrPath="/deck-gallery"><SharedConceptShelfFeature /></Router>);
const archive = JSON.parse(readFileSync(resolve(process.cwd(), "client/public/data/deck-gallery.json"), "utf8")) as DeckGalleryPayload;
const children = JSON.parse(readFileSync(resolve(process.cwd(), "client/public/data/deckbox-tuned-children.json"), "utf8")) as DeckGalleryTunedChildrenPayload;
const data = { archive: archive.entries, children: children.children };
const concept = (id: string) => {
  const entry = SHARED_CONCEPT_ENTRIES.find(item => item.id === id);
  if (!entry) throw new Error(`Missing concept ${id}`);
  return entry;
};

describe("shared Commander concept shelf", () => {
  it("keeps the seven original stages and adds Kess without an invented percentage", () => {
    expect(SHARED_CONCEPT_ENTRIES.map(entry => entry.title)).toEqual(expectedTitles);
    expect(SHARED_CONCEPT_ENTRIES.map(entry => [entry.shaped, entry.status])).toEqual([
      [45, "ASSEMBLING"], [50, "ASSEMBLING"], [30, "CONCEPT"], [25, "CONCEPT"],
      [60, "TESTING"], [55, "ASSEMBLING"], [20, "CONCEPT"], [null, "CONCEPT"],
    ]);
    expect(SHARED_CONCEPT_SHELF_DESCRIPTION).toContain("Half-built concepts");
    expect(pageMarkup).toContain("Progress not estimated");
    expect(pageMarkup).not.toContain('aria-label="Kess · Spells and Locusts shaped"');
  });

  it("shows both views, curated imports and the public Kess source", () => {
    for (const title of expectedTitles) {
      expect(pageMarkup).toContain(escapeHtml(title));
      expect(featureMarkup).toContain(escapeHtml(title));
    }
    expect(pageMarkup).toContain('href="/deck-gallery/deck-moxfield-krang-secret-izzet"');
    expect(pageMarkup).toContain('href="/deck-gallery/deck-moxfield-saheeli-krang-optimized"');
    expect(pageMarkup).toContain('href="https://moxfield.com/decks/yPnmyZm__UukRY9F2gGhLw"');
    expect(featureMarkup).toContain('href="/deck-gallery/concepts"');
    const source = readFileSync(resolve(process.cwd(), "client/src/pages/DeckGallery.tsx"), "utf8");
    expect(source.indexOf('{mode === "catalog" && <SharedConceptShelfFeature />}')).toBeLessThan(source.indexOf('<section\n        className="mx-auto mt-7 max-w-7xl"'));
  });

  it("finds exact commander archive entries and tuned children with visible credit", () => {
    const alesha = findConceptMatches(concept("alesha-recursion-workshop"), data).exact;
    expect(alesha.map(x => x.href)).toContain("/deck-gallery/deck-alesha-modular-v1-0-build");
    expect(alesha.map(x => x.href)).toContain("/deck-gallery/child/deck-alesha-modular-v1-0-build-tuned-child");
    expect(alesha.find(x => x.href.includes("robogles"))?.credit).toContain("Robogles");
    const queen = findConceptMatches(concept("the-queens-heavy-hitters"), data).exact;
    expect(queen.map(x => x.href)).toContain("/deck-gallery/deck-queen-marchesa");
    expect(queen.map(x => x.href)).toContain("/deck-gallery/child/deck-queen-marchesa-tuned-child");
    expect(findConceptMatches(concept("kess-spells-and-locusts"), data).exact.map(x => x.href)).toContain("/deck-gallery/deck-kess-them-zombies");
  });

  it("discovers new exact matches automatically without matching partial names", () => {
    const base = archive.entries.find(x => x.id === "deck-queen-marchesa")!;
    const hypothetical = { ...base, id: "test-new-archive", title: "New Queen List", helm: { ...base.helm, commanders: [{ ...base.helm.commanders[0], name: "  QUEEN   MARCHESA  " }] } };
    const partial = { ...hypothetical, id: "test-partial", helm: { ...hypothetical.helm, commanders: [{ ...base.helm.commanders[0], name: "Marchesa, the Black Rose" }] } };
    const matches = findConceptMatches(concept("the-queens-heavy-hitters"), { archive: [hypothetical, partial], children: [] }).exact;
    expect(matches.map(x => x.href)).toEqual(["/deck-gallery/test-new-archive"]);
  });

  it("keeps Brago energy versions separate from exact Satya matches and avoids duplicate curated Krang links", () => {
    const result = findConceptMatches(concept("energy-blink-lab"), data);
    expect(result.related.map(x => x.href)).toEqual(expect.arrayContaining(["/deck-gallery/deck-brago-energy-v2", "/deck-gallery/deck-brago-energy-v3"]));
    expect(result.exact.map(x => x.href)).not.toContain("/deck-gallery/deck-brago-energy-v3");
    const krang = findConceptMatches(concept("krang-in-the-machine"), data).exact;
    expect(krang.map(x => x.href)).not.toContain("/deck-gallery/deck-moxfield-krang-secret-izzet");
    expect(krang.map(x => x.href)).not.toContain("/deck-gallery/deck-moxfield-saheeli-krang-optimized");
  });

  it("preserves the Shredder caveat and keeps concepts distinct from the archive", () => {
    expect(concept("shredders-scrap-heap").statusNote).toContain("not been user-verified");
    expect(pageMarkup).toContain("not a user-verified status");
    expect(archive.entries.some(entry => expectedTitles.includes(entry.title))).toBe(false);
    expect(SHARED_CONCEPT_ENTRIES.every(entry => !("main" in entry) && !("cards" in entry))).toBe(true);
    expect(pageMarkup).toContain("not confirmed ownership");
  });
});
