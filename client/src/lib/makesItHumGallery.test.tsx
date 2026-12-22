import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import { describe, expect, it } from "vitest";
import type { DeckGalleryEntry } from "@/lib/deckGallery";
import { PERIOD_BATTLE_BOXES } from "@/data/periodBattleBoxes";
import { MakesItHumCardSection } from "@/components/MakesItHumSection";
import { cardsNamedInEngineNote } from "@/lib/makesItHum";
import {
  buildMakesItHumRecords,
  makesItHumForCard,
  type MakesItHumRecord,
} from "@/lib/makesItHumGallery";
import MakesItHumGallery from "@/pages/MakesItHumGallery";

const escapeHtml = (value: string) => renderToStaticMarkup(<>{value}</>);

function publicEntry(
  id: string,
  title: string,
  mainNames: string[]
): DeckGalleryEntry {
  const main = mainNames.map((name) => ({ name, quantity: 1 }));
  return {
    id,
    title,
    group: "owner_archive_list",
    creditLine: "Public decklist",
    savedFormat: "60-card casual",
    displayStatus: "Target met",
    mainCopies: main.length,
    mainRows: main.length,
    sideboardCopies: 0,
    sideboardRows: 0,
    contextualTarget: 60,
    sourceSectionsOmitted: false,
    helm: {
      status: "not_a_commander_deck",
      confidence: "not_applicable",
      label: title,
      commanders: [],
      note: "Public test deck.",
      evidence: [],
    },
    main,
    sideboard: [],
  };
}

function record(overrides: Partial<MakesItHumRecord> = {}): MakesItHumRecord {
  return {
    card: "Up the Beanstalk",
    role: "5+ mana-value draw engine",
    reason: "Keeps the cascade deck drawing cards as its large spells resolve.",
    deckId: "green-beanstalk",
    deckTitle: "Green Beanstalk Cascade",
    deckFormat: "60-card casual",
    sourceLabel: "Public Deck Gallery",
    deckHref: "/deck-gallery/green-beanstalk",
    ...overrides,
  };
}

describe("Makes It Hum public card-to-deck index", () => {
  it("uses only card names explicitly present in the engine note and decklist", () => {
    const sample = PERIOD_BATTLE_BOXES.flatMap((box) => box.decks).find(
      (deck) => deck.id === "abzan-scales-endurance"
    );
    expect(sample).toBeDefined();
    const records = buildMakesItHumRecords();
    const abzanRecords = records.filter((entry) => entry.deckId === "abzan-scales-endurance");
    const expectedNames = cardsNamedInEngineNote(
      sample!.rpgSupercharge,
      sample!.cards.filter((card) => card.role === "spell")
    ).map((card) => card.name);

    expect(abzanRecords.map((entry) => entry.card)).toEqual(
      [...expectedNames].sort((a, b) => a.localeCompare(b))
    );
    expect(abzanRecords.length).toBeGreaterThan(0);
    expect(abzanRecords.every((entry) => entry.reason === sample!.rpgSupercharge)).toBe(true);
    expect(abzanRecords.some((entry) => entry.card === "Ainok Bond-Kin")).toBe(true);
    expect(abzanRecords.some((entry) => entry.card === "Feat of Resistance")).toBe(false);
    expect(abzanRecords.every((entry) => entry.deckHref === "/battle-box/abzan-scales-endurance")).toBe(true);
  });

  it("links curated public picks only when the card is in that exact public main deck", () => {
    const entry = publicEntry("to-build-ghalta-primal-hunger-stompy", "Green Beanstalk Cascade", [
      "Up the Beanstalk",
      "Garruk's Uprising",
    ]);
    const entries = buildMakesItHumRecords([entry]);
    const picks = makesItHumForCard(entries, "UP THE BEANSTALK").filter(
      (pick) => pick.deckId === entry.id
    );

    expect(picks).toHaveLength(1);
    expect(picks[0].deckTitle).toBe("Green Beanstalk Cascade");
    expect(picks[0].deckHref).toBe("/deck-gallery/to-build-ghalta-primal-hunger-stompy");
    expect(picks[0].reason).toContain("Triggers off Ghalta's 12 mana value");
    expect(
      makesItHumForCard(entries, "Unnatural Growth").filter((pick) => pick.deckId === entry.id)
    ).toHaveLength(0);
  });

  it("does not add generic fallbacks or shelf-generated deck records to the public index", () => {
    const records = buildMakesItHumRecords();
    expect(records.length).toBeGreaterThan(0);
    expect(records.every((entry) => entry.deckFormat !== "Generated from collection" )).toBe(true);
    expect(records.every((entry) => !entry.deckId.toLowerCase().includes("generated-surplus"))).toBe(true);
    expect(records.every((entry) => !entry.reason.startsWith("Core synergy piece"))).toBe(true);
    expect(records.every((entry) => entry.deckHref.startsWith("/battle-box/"))).toBe(true);
  });

  it("normalizes punctuation and groups card pairings without exposing source ownership fields", () => {
    const grouped = makesItHumForCard(
      [record({ card: "K’rrik, Son of Yawgmoth" })],
      "K'rrik, Son of Yawgmoth"
    );
    expect(grouped).toHaveLength(1);
    expect(grouped[0].deckTitle).toBe("Green Beanstalk Cascade");
    expect(grouped[0]).not.toHaveProperty("owned");
    expect(grouped[0]).not.toHaveProperty("inventory");
  });

  it("renders the gallery with card art, a concrete explanation, and both public destinations", () => {
    const html = renderToStaticMarkup(
      <Router ssrPath="/makes-it-hum">
        <MakesItHumGallery params={{}} initialRecords={[record()]} />
      </Router>
    );
    expect(html).toContain("Makes It Hum");
    expect(html).toContain("A card can be more than a strong standalone pick");
    expect(html).toContain(escapeHtml("Up the Beanstalk"));
    expect(html).toContain(escapeHtml("Keeps the cascade deck drawing cards as its large spells resolve."));
    expect(html).toContain('href="/card/Up%20the%20Beanstalk"');
    expect(html).toContain('href="/deck-gallery/green-beanstalk"');
    expect(html).toContain('aria-label="Makes It Hum engine-card gallery"');
  });

  it("shows the same card-to-deck explanation on card profiles", () => {
    const html = renderToStaticMarkup(
      <Router ssrPath="/card/Up%20the%20Beanstalk">
        <MakesItHumCardSection cardName="Up the Beanstalk" records={[record()]} />
      </Router>
    );
    expect(html).toContain("Decks powered by Up the Beanstalk");
    expect(html).toContain(escapeHtml("Green Beanstalk Cascade"));
    expect(html).toContain(escapeHtml("Keeps the cascade deck drawing cards as its large spells resolve."));
    expect(html).toContain('href="/deck-gallery/green-beanstalk"');
    expect(html).toContain('href="/makes-it-hum"');
  });

  it("registers the gallery route and global navigation link", () => {
    const app = readFileSync(resolve(process.cwd(), "client/src/App.tsx"), "utf8");
    const nav = readFileSync(resolve(process.cwd(), "client/src/components/InternalPageNav.tsx"), "utf8");
    const sitemap = readFileSync(resolve(process.cwd(), "client/src/pages/SiteMap.tsx"), "utf8");
    const cardPage = readFileSync(resolve(process.cwd(), "client/src/pages/CardDetail.tsx"), "utf8");
    expect(app).toContain('<Route path="/makes-it-hum" component={MakesItHumGallery} />');
    expect(nav).toContain("href: '/makes-it-hum', label: 'Makes It Hum'");
    expect(sitemap).toContain("href: '/makes-it-hum'");
    expect(cardPage).toContain("<MakesItHumCardSection cardName={decodedCardName} records={makesItHumAppearances} />");
  });
});
