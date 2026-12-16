import { describe, expect, it } from "vitest";
import type { RawCommanderDeck } from "@/data/commanderDecklistsData";
import type { OwnedPreconEntry } from "@/lib/preconInventory";
import { projectShelfOwnedPrecons } from "./shelfOwnedPrecons";

const owned = (
  overrides: Partial<OwnedPreconEntry> = {}
): OwnedPreconEntry => ({
  deckSlug: "alpha-arsenal",
  setName: "Alpha Arsenal",
  setCode: "abc",
  addedAt: 1,
  quantity: 2,
  ...overrides,
});

const deck = (overrides: Partial<RawCommanderDeck> = {}): RawCommanderDeck => ({
  name: "Alpha Arsenal",
  set_code: "abc",
  set_name: "ABC Commander",
  cards: [{ name: "Example Card", set_code: "abc", number: "1", count: 1 }],
  commander: [],
  synopsis: "Public list",
  approxValue: 0,
  source_url: "https://example.test/alpha-arsenal",
  ...overrides,
});

describe("projectShelfOwnedPrecons", () => {
  it("exposes contents only for one exact slug and set match", () => {
    const result = projectShelfOwnedPrecons([owned()], [deck()]);
    expect(result.ownedMarkerCount).toBe(1);
    expect(result.matchedContentsCount).toBe(1);
    expect(result.entries[0]).toMatchObject({
      matchStatus: "matched",
      declaredUnits: 2,
    });
    expect(result.entries[0]?.cards).toHaveLength(1);
    expect(result.entries[0]?.publicDecklistHref).toBe(
      "https://example.test/alpha-arsenal"
    );
  });

  it("keeps missing public data visible as a marker without contents", () => {
    const result = projectShelfOwnedPrecons([owned()], []);
    expect(result.entries[0]?.matchStatus).toBe("missing");
    expect(result.entries[0]?.cards).toEqual([]);
    expect(result.missingOrAmbiguousCount).toBe(1);
  });

  it("withholds contents when the public identity is ambiguous", () => {
    const result = projectShelfOwnedPrecons(
      [owned()],
      [deck(), deck({ source_url: "https://example.test/duplicate" })]
    );
    expect(result.entries[0]?.matchStatus).toBe("ambiguous");
    expect(result.entries[0]?.cards).toEqual([]);
    expect(result.matchedContentsCount).toBe(0);
  });

  it("does not double count multiple declared units or aggregate into a card total", () => {
    const result = projectShelfOwnedPrecons(
      [owned({ quantity: 3 })],
      [
        deck({
          cards: [
            { name: "One", set_code: "abc", number: "1", count: 2 },
            { name: "Two", set_code: "abc", number: "2", count: 1 },
          ],
        }),
      ]
    );
    const projection = result.entries[0]!;
    expect(projection.declaredUnits).toBe(3);
    expect(projection.cards.map(card => card.count)).toEqual([2, 1]);
    expect(projection).not.toHaveProperty("totalCards");
    expect(result.ownedMarkerCount).toBe(1);
  });

  it("requires the set code as well as the slug", () => {
    const result = projectShelfOwnedPrecons(
      [owned()],
      [deck({ set_code: "xyz" })]
    );
    expect(result.entries[0]?.matchStatus).toBe("missing");
  });
});
