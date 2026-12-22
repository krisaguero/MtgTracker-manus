import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { ScryfallCard } from "@/hooks/useSetDetail";
import { buildPreconMakesItHumProfile } from "./preconMakesItHum";

function entry(name: string, oracle_text?: string, quantity = 1) {
  const card: ScryfallCard = {
    id: name,
    name,
    oracle_text,
    type_line: "Creature",
    colors: [],
    color_identity: [],
    rarity: "common",
    set: "TST",
    collector_number: "1",
    released_at: "2024-01-01",
    layout: "normal",
  };
  return { card, quantity };
}

describe("public precon Makes It Hum highlights", () => {
  it("finds engine cards only from explicit shared or repeated Oracle-text signals", () => {
    const profile = buildPreconMakesItHumProfile(
      [entry("Commander", "Whenever you sacrifice a creature, draw a card.")],
      [
        entry("Carrion Feeder", "Sacrifice a creature: Put a +1/+1 counter on Carrion Feeder."),
        entry("Village Rites", "As an additional cost to cast this spell, sacrifice a creature. Draw two cards."),
        entry("Random Flyer", "Flying."),
      ]
    );

    expect(profile.enginePicks.map(pick => pick.card)).toEqual([
      "Carrion Feeder",
      "Village Rites",
    ]);
    expect(profile.enginePicks.every(pick => pick.reason.includes("Commander"))).toBe(true);
    expect(profile.cardHighlights.get("carrion feeder")?.engine?.kind).toBe("sacrifice");
    expect(profile.cardHighlights.has("random flyer")).toBe(false);
  });

  it("highlights mana, draw, interaction, and protection from their printed effects", () => {
    const profile = buildPreconMakesItHumProfile([], [
      entry("Sol Ring", "{T}: Add {C}{C}.", 2),
      entry("Read the Bones", "Scry 2, then draw two cards."),
      entry("Return to Nature", "Choose one — Destroy target artifact; or destroy target enchantment; or exile target card from a graveyard."),
      entry("Tamiyo's Safekeeping", "Target permanent you control gains hexproof and indestructible until end of turn."),
    ]);

    expect(profile.functionalityGroups.map(group => group.kind)).toEqual([
      "ramp",
      "card advantage",
      "removal",
      "protection",
    ]);
    expect(profile.cardHighlights.get("sol ring")?.functionality[0]?.role).toBe("Mana development");
    expect(profile.cardHighlights.get("read the bones")?.functionality[0]?.role).toBe("Card advantage");
    expect(profile.cardHighlights.get("return to nature")?.functionality[0]?.role).toBe("Interaction");
    expect(profile.cardHighlights.get("tamiyo's safekeeping")?.functionality[0]?.role).toBe("Protection");
    expect(profile.functionalityGroups[0].cards).toHaveLength(1);
  });

  it("does not infer engine or utility roles when public Oracle text is missing or unrelated", () => {
    const profile = buildPreconMakesItHumProfile(
      [entry("Commander")],
      [entry("Unclassified card"), entry("Vanilla creature", "Flying.")]
    );

    expect(profile.enginePicks).toEqual([]);
    expect(profile.functionalityGroups).toEqual([]);
    expect(profile.cardHighlights.size).toBe(0);
  });

  it("keeps the analysis isolated from private inventory and ownership sources", () => {
    const source = readFileSync(resolve(process.cwd(), "client/src/lib/preconMakesItHum.ts"), "utf8");
    expect(source).not.toMatch(/privateInventory|loadOwnedCollection|localStorage|shelfOwnedMap|ownedMap/i);
    const profile = buildPreconMakesItHumProfile([], [entry("Public card", "Draw a card.")]);
    expect(profile).not.toHaveProperty("owned");
    expect(profile).not.toHaveProperty("inventory");
  });
});
