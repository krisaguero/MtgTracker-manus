import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import { describe, expect, it } from "vitest";
import { PreconVisualSpoiler } from "./PreconVisualSpoiler";
import type { ScryfallCard } from "@/hooks/useSetDetail";
import type { DecklistEntry } from "@/hooks/useCommanderDeck";

function entry(name: string, oracle_text?: string, quantity = 1): DecklistEntry {
  const card: ScryfallCard = {
    id: name, name, oracle_text, type_line: "Artifact", colors: [], color_identity: [], rarity: "common", set: "TST", collector_number: "7", released_at: "2024-01-01", layout: "normal", scryfall_uri: `https://scryfall.com/card/tst/7/${name.toLowerCase().replace(/ /g, "-")}`, image_uris: { normal: `https://cards.scryfall.io/${name}.jpg`, small: "", png: "", art_crop: "", border_crop: "" },
  };
  return { card, quantity, zone: "deck" };
}

describe("PreconVisualSpoiler SSR", () => {
  it("defaults to visual bundles while preserving exact rows, roles, zoom, and printing links", () => {
    const commander = [entry("Energy Commander", "Whenever you get one or more energy counters, draw a card.")];
    const rows = [entry("Energy Engine", "{T}: Add {E}{E}.", 2), entry("Energy Engine", "{T}: Add {E}{E}.", 1), entry("Rad Counter", "Whenever this attacks, proliferate."), entry("Sol Ring", "{T}: Add {C}{C}."), entry("Draw Spell", "Draw two cards.")];
    const html = renderToStaticMarkup(<Router ssrPath="/deck/commander/energy-precon"><PreconVisualSpoiler commander={commander} deck={rows} /></Router>);
    expect(html).toContain("Visual spoiler");
    expect(html).toContain("Readable source order");
    expect(html).toContain("Uses energy counters");
    expect(html).toContain("Makes It Hum · public precon card signals");
    expect(html).toContain("Shares explicit energy Oracle-text evidence");
    expect(html).toContain("Mana development · 1 card");
    expect(html).toContain("Card advantage · 1 card");
    expect(html).toContain("Makes It Hum</span>");
    expect(html).toContain("Mana development</span>");
    expect(html).toContain("https://scryfall.com/card/tst/7/energy-engine");
    expect(html).toContain("TST #7 · Scryfall");
    expect(html.match(/Energy Engine/g)?.length).toBeGreaterThanOrEqual(2);
    expect(html).toContain("Zoom image of Energy Engine");
    expect(html).not.toContain("pattern");
    expect(html).not.toContain("regex");
  });
});
