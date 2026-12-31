import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { loadDeckGallery } from "@/lib/deckGallery";
import {
  calculateManaSpeedometer,
  DeckPlaytestWidgets,
  isLandCard,
  resolveDeckColorDisplay,
  type PlaytestCardInput,
} from "./DeckPlaytestWidgets";

type OracleSnapshot = {
  source: string;
  cards: Record<string, {
    name: string;
    type_line: string;
    source_uri: string;
    card_faces?: Array<{ name: string; type_line: string }>;
  }>;
};
const turtleOracle = JSON.parse(
  readFileSync(resolve(process.cwd(), "client/public/data/precon-oracle/tmc.json"), "utf8")
) as OracleSnapshot;

async function generatedTurtlePowerEntry() {
  const gallery = await loadDeckGallery(async () =>
    new Response(JSON.stringify({ schemaVersion: 1, entries: [] }), {
      headers: { "Content-Type": "application/json" },
    })
  );
  const entry = gallery.entries.find(
    (candidate) => candidate.slug === "precon-tmc-turtle-power"
  );
  if (!entry) throw new Error("Generated Turtle Power gallery entry is missing");
  return entry;
}

describe("DeckPlaytestWidgets data logic", () => {
  it("counts the generated Turtle Power entry as 39 lands and 61 spells", async () => {
    expect(turtleOracle.source).toBe("Scryfall Oracle card text");
    const entry = await generatedTurtlePowerEntry();
    const rows: PlaytestCardInput[] = entry.main;
    expect(rows.reduce((sum, card) => sum + card.quantity, 0)).toBe(100);

    const result = calculateManaSpeedometer(rows);
    expect(result).toMatchObject({
      lands: 39,
      spells: 61,
      landPct: 39,
      cmcPending: true,
      lowCmcPct: null,
      lowCmcSpells: null,
    });

    for (const name of ["Big Apple, 3 a.m.", "Hidden Hideout"]) {
      expect(turtleOracle.cards[name].source_uri, name).toMatch(/^https:\/\/scryfall\.com\/card\//);
      expect(turtleOracle.cards[name].type_line, name).toMatch(/\bLand\b/);
      expect(rows.find((card) => card.name === name)).toMatchObject({ quantity: 1, typeLine: "Land" });
    }

    const splitSpell = rows.find((card) => card.name === "Double Jump // Flying Kick");
    expect(splitSpell).toMatchObject({ quantity: 1, typeLine: "Instant" });
    expect(turtleOracle.cards["Double Jump // Flying Kick"].card_faces).toEqual([
      expect.objectContaining({ name: "Double Jump", type_line: "Instant" }),
      expect.objectContaining({ name: "Flying Kick", type_line: "Instant" }),
    ]);
    expect(isLandCard(splitSpell!.name, splitSpell)).toBe(false);

    const html = renderToStaticMarkup(
      <DeckPlaytestWidgets
        deckTitle={entry.title}
        commander={entry.commander}
        colors={entry.colors}
        cards={rows}
      />
    );
    expect(html).toContain("39% lands");
    expect(html).toContain("61S");
    expect(html).toContain("100/100 Legal");
    expect(html).toContain("CMC data pending");
    expect(html).toContain("Colors: WUBRG");
  });

  it("classifies an uncached card as a land from its authoritative type line", () => {
    expect(
      isLandCard("Uncached New Card", {
        name: "Uncached New Card",
        quantity: 1,
        typeLine: "Land — Desert",
      })
    ).toBe(true);
  });

  it("keeps low-CMC density pending instead of treating missing mana values as cheap", () => {
    const result = calculateManaSpeedometer([
      { name: "Island", quantity: 1, typeLine: "Basic Land — Island" },
      { name: "Known cheap spell", quantity: 1, typeLine: "Instant", cmc: 1 },
      { name: "Missing CMC spell", quantity: 1, typeLine: "Creature" },
    ]);
    expect(result.cmcPending).toBe(true);
    expect(result.lowCmcPct).toBeNull();
    expect(result.lowCmcSpells).toBeNull();
    expect(result.tempoLabel).toBeNull();
  });

  it("computes low-CMC density only when every spell has a finite CMC", () => {
    const result = calculateManaSpeedometer([
      { name: "Island", quantity: 1, typeLine: "Basic Land — Island" },
      { name: "Cheap spell", quantity: 1, typeLine: "Instant", cmc: 1 },
      { name: "Another cheap spell", quantity: 1, typeLine: "Sorcery", cmc: 2 },
      { name: "Expensive spell", quantity: 1, typeLine: "Creature", cmc: 5 },
      { name: "Other expensive spell", quantity: 1, typeLine: "Creature", cmc: 3 },
    ]);
    expect(result).toMatchObject({
      spells: 4,
      lowCmcSpells: 2,
      lowCmcPct: 50,
      tempoLabel: "Turbo",
      cmcPending: false,
    });
  });

  it("resolves the commander color identity and never renders a blank color field", () => {
    expect(resolveDeckColorDisplay([], "Heroes in a Half Shell", "Turtle Power!")).toBe("WUBRG");
    expect(resolveDeckColorDisplay(["R", "W"])).toBe("WR");
    expect(resolveDeckColorDisplay([], "Unknown Commander", "Unknown Deck")).toBe(
      "Color identity pending"
    );
  });
});
