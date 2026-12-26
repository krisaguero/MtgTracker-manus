import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { DeckGalleryPayload } from "@/lib/deckGallery";
import { getDeckGalleryFocusCard } from "@/lib/deckGalleryFocusCard";
import { getDeckGalleryRoleReading } from "@/lib/deckGalleryRoles";
import { resolveMakesItHum } from "@/lib/makesItHum";

const payload = JSON.parse(
  readFileSync(resolve(process.cwd(), "client/public/data/deck-gallery.json"), "utf8")
) as DeckGalleryPayload;

function deck(id: string) {
  const match = payload.entries.find(entry => entry.id === id);
  if (!match) throw new Error(`Missing public Gallery entry: ${id}`);
  return match;
}

describe("Deck Gallery focus-card selection", () => {
  it("uses an assigned helm card as the main visual focus", () => {
    const entry = deck("star-trek-zero-cut-picard-commander");

    expect(getDeckGalleryFocusCard(entry)).toEqual({
      name: "Captain Jean-Luc Picard",
      label: "Commander focus",
    });
  });

  it("uses the same Make It Hum pick shown on a non-commander deck page", () => {
    const entry = deck("star-trek-zero-cut-starfleet-command");
    const expectedPick = resolveMakesItHum({
      deckId: entry.id,
      roleReading: getDeckGalleryRoleReading(entry.id),
      cards: entry.main,
    })[0];

    expect(expectedPick).toBeDefined();
    expect(getDeckGalleryFocusCard(entry)).toEqual({
      name: expectedPick.card,
      label: "Makes it hum",
    });
  });

  it("leaves the two source-unresolved decks unassigned", () => {
    expect(getDeckGalleryFocusCard(deck("deck-kavu-ipa"))).toBeNull();
    expect(getDeckGalleryFocusCard(deck("deck-marisi-breaker-of-the-coil-edh"))).toBeNull();
  });

  it("leaves an empty source list without invented focus metadata", () => {
    const entry = deck("star-trek-zero-cut-starfleet-command");
    const emptyEntry = {
      ...entry,
      id: "focus-card-empty-source-test",
      main: [],
      helm: {
        ...entry.helm,
        status: "not_a_commander_deck" as const,
        commanders: [],
      },
    };

    expect(getDeckGalleryFocusCard(emptyEntry)).toBeNull();
  });
});
