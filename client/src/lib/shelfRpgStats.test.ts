import { describe, expect, it } from "vitest";
import {
  collectionLevel,
  isRpgArchetype,
  summarizeOwnedPreconAchievements,
} from "./shelfRpgStats";

describe("shelf RPG stat helpers", () => {
  it("counts declared owned units into exact Mardu and Abzan color identity groups", () => {
    const result = summarizeOwnedPreconAchievements(
      [
        { deckSlug: "mardu-test", setName: "Mardu", setCode: "TST", addedAt: 1, quantity: 2 },
        { deckSlug: "abzan-test", setName: "Abzan", setCode: "TST", addedAt: 2 },
        { deckSlug: "unknown", setName: "Unknown", setCode: "TST", addedAt: 3 },
      ],
      {
        "mardu-test-tst": { category: "TRI-WBR" },
        "abzan-test-tst": { category: "TRI-WBG" },
      },
    );
    expect(result).toEqual({ total: 4, mardu: 2, abzan: 1 });
  });

  it("uses a deterministic player-level formula and validates archetype labels", () => {
    expect(collectionLevel(0, 0)).toBe(1);
    expect(collectionLevel(2, 1)).toBe(2);
    expect(collectionLevel(5, 1)).toBe(3);
    expect(isRpgArchetype("Mardu")).toBe(true);
    expect(isRpgArchetype("I don't know")).toBe(false);
  });
});
