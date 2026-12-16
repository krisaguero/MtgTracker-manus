import { describe, expect, it } from "vitest";
import { calculateShelfDeckPlan, normalizeShelfCardName, parseShelfDecklist } from "./shelfDeckPlanner";
import type { UnifiedBattleBoxDeck } from "@/lib/unifiedBattleBox";

function deck(cards: Array<{ name: string; quantity: number }>): Pick<UnifiedBattleBoxDeck, "cards"> {
  return { cards: cards.map((card) => ({ ...card, role: "spell" as const })) };
}

describe("shelf deck planner", () => {
  it("normalizes case and repeated whitespace", () => {
    expect(normalizeShelfCardName("  Lightning   BOLT ")).toBe("lightning bolt");
  });

  it("parses saved decklists locally and strips common set/collector suffixes", () => {
    expect(parseShelfDecklist("Commander\n1x Sol Ring (CMM) 396\n2 Island\n// Sideboard\nMaybeboard\nLightning Bolt")).toEqual([
      { name: "Sol Ring", quantity: 1, role: "spell" },
      { name: "Island", quantity: 2, role: "spell" },
      { name: "Lightning Bolt", quantity: 1, role: "spell" },
    ]);
  });

  it("aggregates duplicate rows and gives overlapping inventory to deck A first", () => {
    const plan = calculateShelfDeckPlan(
      deck([{ name: " Lightning  Bolt ", quantity: 2 }, { name: "Lightning Bolt", quantity: 1 }, { name: "Island", quantity: 2 }]),
      deck([{ name: "lightning bolt", quantity: 2 }, { name: "Island", quantity: 3 }]),
      new Map([["LIGHTNING BOLT", 4], [" island ", 3]]),
    );
    expect(plan.cards).toEqual([
      expect.objectContaining({ name: "Lightning Bolt", deckANeed: 3, deckAOwned: 3, deckBNeed: 2, deckBOwned: 1, confirmedOwned: 4, remaining: 1 }),
      expect.objectContaining({ name: "Island", deckANeed: 2, deckAOwned: 2, deckBNeed: 3, deckBOwned: 1, confirmedOwned: 3, remaining: 2 }),
    ]);
    expect(plan.deckA).toMatchObject({ required: 5, owned: 5, coveragePercent: 100 });
    expect(plan.deckB).toMatchObject({ required: 5, owned: 2, coveragePercent: 40 });
  });

  it("counts a same-deck choice twice without double-counting inventory", () => {
    const selected = deck([{ name: "Mountain", quantity: 4 }, { name: "Shock", quantity: 2 }]);
    const plan = calculateShelfDeckPlan(selected, selected, new Map([["mountain", 5], ["shock", 1]]));
    const mountain = plan.cards.find((card) => card.key === "mountain")!;
    const shock = plan.cards.find((card) => card.key === "shock")!;
    expect(mountain).toMatchObject({ totalNeed: 8, confirmedOwned: 5, deckAOwned: 4, deckBOwned: 1 });
    expect(shock).toMatchObject({ totalNeed: 4, confirmedOwned: 1, deckAOwned: 1, deckBOwned: 0 });
    expect(plan.deckA.owned + plan.deckB.owned).toBe(6);
  });

  it("treats unscanned cards as unknown even when a snapshot has zero matches", () => {
    const plan = calculateShelfDeckPlan(deck([{ name: "Forest", quantity: 2 }]), deck([{ name: "Forest", quantity: 1 }]), new Map());
    expect(plan.ownershipKnown).toBe(true);
    expect(plan.cards[0]).toMatchObject({ confirmedOwned: 0, remaining: 3, remainingUnknown: 3 });
    expect(plan.deckA).toMatchObject({ owned: 0, unknown: 2, coveragePercent: 0 });
  });

  it("keeps every need unknown when no ownership snapshot exists", () => {
    const plan = calculateShelfDeckPlan(deck([{ name: "Plains", quantity: 2 }]), deck([{ name: "Plains", quantity: 1 }]), null);
    expect(plan.ownershipKnown).toBe(false);
    expect(plan.cards[0]).toMatchObject({ confirmedOwned: 0, remaining: 0, remainingUnknown: 3, deckAOwned: 0, deckBOwned: 0 });
    expect(plan.deckA).toMatchObject({ required: 2, owned: 0, unknown: 2, coveragePercent: null });
    expect(plan.deckB).toMatchObject({ required: 1, owned: 0, unknown: 1, coveragePercent: null });
  });

  it("does not allow excess or invalid owned quantities to create copies", () => {
    const plan = calculateShelfDeckPlan(deck([{ name: "Swamp", quantity: 2 }]), deck([]), new Map([["swamp", 99], ["Wastes", -3], ["Bad", Number.NaN]]));
    expect(plan.cards[0]).toMatchObject({ confirmedOwned: 2, remaining: 0 });
    expect(plan.deckA.coveragePercent).toBe(100);
  });
});
