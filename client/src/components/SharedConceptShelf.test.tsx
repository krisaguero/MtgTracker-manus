import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import { describe, expect, it } from "vitest";
import DeckGalleryConcepts from "@/pages/DeckGalleryConcepts";
import {
  SHARED_CONCEPT_ENTRIES,
  SHARED_CONCEPT_SHELF_DESCRIPTION,
} from "@/data/sharedConceptShelf";
import { SharedConceptShelfFeature } from "./SharedConceptShelf";

const expectedTitles = [
  "The Queen's Heavy Hitters",
  "Alesha Recursion Workshop",
  "Mirri's Controlled Combat",
  "Krang in the Machine",
  "Energy Blink Lab",
  "Mothman Proliferation Lab",
  "Shredder's Scrap Heap",
];

const escapeHtml = (value: string) => renderToStaticMarkup(<>{value}</>);
const pageMarkup = renderToStaticMarkup(
  <Router ssrPath="/deck-gallery/concepts">
    <DeckGalleryConcepts />
  </Router>
);
const featureMarkup = renderToStaticMarkup(
  <Router ssrPath="/deck-gallery">
    <SharedConceptShelfFeature />
  </Router>
);

describe("shared Commander concept shelf", () => {
  it("keeps the seven supplied concepts in the requested stable order", () => {
    expect(SHARED_CONCEPT_ENTRIES.map(entry => entry.title)).toEqual(
      expectedTitles
    );
    expect(
      SHARED_CONCEPT_ENTRIES.map(entry => [entry.shaped, entry.status])
    ).toEqual([
      [45, "ASSEMBLING"],
      [50, "ASSEMBLING"],
      [30, "CONCEPT"],
      [25, "CONCEPT"],
      [60, "TESTING"],
      [55, "ASSEMBLING"],
      [20, "CONCEPT"],
    ]);
    expect(SHARED_CONCEPT_SHELF_DESCRIPTION).toBe(
      "Half-built concepts stay here until they are promoted to the completed Commander roster. Add card ideas, mark needs, or propose a trade from confirmed household inventory."
    );
  });

  it("shows all concepts in both the dedicated page and near the main archive list", () => {
    for (const title of expectedTitles) {
      expect(pageMarkup).toContain(escapeHtml(title));
      expect(featureMarkup).toContain(escapeHtml(title));
    }
    expect(pageMarkup).toContain('href="/deck-gallery"');
    expect(featureMarkup).toContain('href="/deck-gallery/concepts"');
    const gallerySource = readFileSync(
      resolve(process.cwd(), "client/src/pages/DeckGallery.tsx"),
      "utf8"
    );
    const featureIndex = gallerySource.indexOf(
      '{mode === "catalog" && <SharedConceptShelfFeature />}'
    );
    const archiveListIndex = gallerySource.indexOf(
      '<section\n        className="mx-auto mt-7 max-w-7xl"'
    );
    expect(featureIndex).toBeGreaterThan(-1);
    expect(featureIndex).toBeLessThan(archiveListIndex);
  });

  it("labels Shredder's status as an inferred, unverified concept default", () => {
    const shredder = SHARED_CONCEPT_ENTRIES.find(
      entry => entry.id === "shredders-scrap-heap"
    );
    expect(shredder?.status).toBe("CONCEPT");
    expect(shredder?.statusNote).toContain("inferred safe default");
    expect(shredder?.statusNote).toContain("not been user-verified");
    expect(pageMarkup).toContain("not a user-verified status");
  });

  it("keeps concepts outside the completed archive data and adds no card or inventory claims", () => {
    const archive = JSON.parse(
      readFileSync(
        resolve(process.cwd(), "client/public/data/deck-gallery.json"),
        "utf8"
      )
    ) as { entries: Array<{ title: string }> };
    expect(
      archive.entries.some(entry => expectedTitles.includes(entry.title))
    ).toBe(false);
    expect(
      SHARED_CONCEPT_ENTRIES.every(
        entry => !("main" in entry) && !("cards" in entry)
      )
    ).toBe(true);
    expect(pageMarkup).toContain(
      "No card lists or confirmed household-inventory matches were supplied or added."
    );
  });
});
