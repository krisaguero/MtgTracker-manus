import { describe, expect, it } from "vitest";
import { CLASSIC_DUEL_DECKS } from "@/data/classicDuelDecks";

const BASIC_LANDS = new Set([
  "Plains",
  "Island",
  "Swamp",
  "Mountain",
  "Forest",
  "Wastes",
  "Snow-Covered Plains",
  "Snow-Covered Island",
  "Snow-Covered Swamp",
  "Snow-Covered Mountain",
  "Snow-Covered Forest",
]);

describe("classic duel decks", () => {
  it("has exact formatSize totals for all 18 40- and 60-card lists", () => {
    expect(CLASSIC_DUEL_DECKS).toHaveLength(18);

    for (const deck of CLASSIC_DUEL_DECKS) {
      expect([40, 60]).toContain(deck.formatSize);
      expect(deck.cards.reduce((total, card) => total + card.count, 0)).toBe(
        deck.formatSize,
      );
    }
  });

  it("provides a unique shareable route id for every deck", () => {
    const ids = CLASSIC_DUEL_DECKS.map((deck) => deck.id);
    expect(new Set(ids).size).toBe(CLASSIC_DUEL_DECKS.length);
  });

  it("keeps non-basic card copies at four or fewer in every deck", () => {
    for (const deck of CLASSIC_DUEL_DECKS) {
      const nonBasicCards = deck.cards.filter(
        (card) => !BASIC_LANDS.has(card.name),
      );
      for (const card of nonBasicCards) {
        expect(card.count, `${deck.name}: ${card.name}`).toBeLessThanOrEqual(4);
      }
    }
  });
});
