import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  getDeckGalleryDisplayMeta,
  isDeckGalleryWip,
  type DeckGalleryEntry,
  type DeckGalleryPayload,
} from "./deckGallery";

const payload = JSON.parse(
  readFileSync(
    resolve(process.cwd(), "client/public/data/deck-gallery.json"),
    "utf8"
  )
) as DeckGalleryPayload;

function allKeys(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(allKeys);
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, child]) => [
    key.toLowerCase(),
    ...allKeys(child),
  ]);
}

describe("approved public Deck Gallery payload", () => {
  it("contains the approved archive entries and 18 Robogles title-credit entries", () => {
    expect(payload.schemaVersion).toBe(1);
    expect(payload.entries).toHaveLength(174);
    expect(
      payload.entries.filter(entry => entry.group === "robert_title_credit")
    ).toHaveLength(18);
    expect(
      payload.entries.filter(entry => entry.group !== "robert_title_credit")
    ).toHaveLength(156);
  });

  it("preserves both public Moxfield Krang builds, all zones, and source evidence", () => {
    const source = payload.entries.find(entry => entry.id === "deck-moxfield-krang-secret-izzet");
    const optimized = payload.entries.find(entry => entry.id === "deck-moxfield-saheeli-krang-optimized");
    expect(source).toBeDefined();
    expect(optimized).toBeDefined();
    expect(source).toMatchObject({
      title: "krang secret izzet ",
      mainCopies: 182,
      mainRows: 135,
      sideboardCopies: 16,
      sideboardRows: 16,
      commander: "Saheeli, the Gifted",
    });
    expect(optimized).toMatchObject({
      title: "Saheeli+Krang (Optimized)",
      mainCopies: 99,
      mainRows: 87,
      sideboardCopies: 1,
      sideboardRows: 1,
      commander: "Saheeli, the Gifted",
    });
    expect(source?.sourceZones).toEqual(expect.objectContaining({
      commander: [{ name: "Saheeli, the Gifted", quantity: 1 }],
    }));
    expect(source?.sourceZones?.maybeboard.reduce((sum, card) => sum + card.quantity, 0)).toBe(149);
    expect(optimized?.sourceZones).toEqual(expect.objectContaining({
      commander: [{ name: "Saheeli, the Gifted", quantity: 1 }],
      maybeboard: [],
    }));
    expect(optimized?.main.filter(card => card.name === "Saheeli, the Gifted")).toEqual([
      { name: "Saheeli, the Gifted", quantity: 1 },
    ]);
    expect(source?.main.some(card => card.name === "Krang, Utrom Warlord")).toBe(true);
    expect(optimized?.main.some(card => card.name === "Krang, Utrom Warlord")).toBe(true);
    expect(source?.helm.commanders.map(card => card.name)).toEqual(["Saheeli, the Gifted"]);
    expect(optimized?.helm.commanders.map(card => card.name)).toEqual(["Saheeli, the Gifted"]);
    expect(optimized?.helm.note).toContain("not a partner pair");
    expect(optimized?.helm.note).toContain("both commander zone and mainboard");
    expect(source?.creditLine).toContain("Magic handle krisaguero");
    expect(optimized?.creditLine).toContain("Magic handle krisaguero");
    expect(source?.helm.evidence[0]).toEqual({
      label: "Public Moxfield source",
      url: "https://moxfield.com/decks/c5TDM1EW8UO4Kwp-X1ee3A",
    });
    expect(optimized?.helm.evidence[0]).toEqual({
      label: "Public Moxfield source",
      url: "https://moxfield.com/decks/6wzj6_DNt02Ib20__duHxQ",
    });
  });

  it("contains no Deckbox record IDs, permission queue, source archive metadata, or collection matches", () => {
    const keys = allKeys(payload);
    for (const forbidden of [
      "deckboxid",
      "sourceid",
      "permissionqueue",
      "withheld",
      "sourcefolder",
      "collectionmatches",
      "ownedcards",
    ]) {
      expect(keys).not.toContain(forbidden);
    }
    const serialized = JSON.stringify(payload).toLowerCase();
    expect(serialized).not.toContain("deckbox.com");
    expect(serialized).not.toContain("private-review-manifest");
    expect(serialized).not.toContain("permission-review.csv");
  });

  it("preserves the exported row quantities and separate main/sideboard totals", () => {
    for (const entry of payload.entries) {
      const mainCopies = entry.main.reduce(
        (sum, card) => sum + card.quantity,
        0
      );
      const sideboardCopies = entry.sideboard.reduce(
        (sum, card) => sum + card.quantity,
        0
      );
      expect(mainCopies, entry.title).toBe(entry.mainCopies);
      expect(sideboardCopies, entry.title).toBe(entry.sideboardCopies);
      expect(entry.main, entry.title).toHaveLength(entry.mainRows);
      expect(entry.sideboard, entry.title).toHaveLength(entry.sideboardRows);
      for (const card of [...entry.main, ...entry.sideboard]) {
        expect(card.name.length).toBeGreaterThan(0);
        expect(Number.isInteger(card.quantity)).toBe(true);
        expect(card.quantity).toBeGreaterThan(0);
      }
    }
  });

  it("displays Vintage-tagged lists over 100 main copies as oversized Commander without changing rows", () => {
    const affected = payload.entries.filter(
      entry =>
        entry.savedFormat?.toLowerCase() === "vintage" && entry.mainCopies > 100
    );
    expect(affected).toHaveLength(20);
    for (const entry of affected) {
      const meta = getDeckGalleryDisplayMeta(entry);
      expect(meta.vintageOversizeOverride, entry.title).toBe(true);
      expect(meta.formatLabel, entry.title).toBe("Commander · oversized");
      expect(meta.contextualTarget, entry.title).toBe(100);
      expect(meta.displayStatus, entry.title).toBe(
        "Over target · candidate pool"
      );
      expect(meta.formatNote, entry.title).toContain(
        "Deckbox saved this as Vintage"
      );
      expect(entry.savedFormat, entry.title).toBe("Vintage");
    }

    const notOversized = payload.entries.find(
      entry => entry.title === "*** “V” The Dire Ramps"
    );
    if (notOversized)
      expect(
        getDeckGalleryDisplayMeta(notOversized).vintageOversizeOverride
      ).toBe(false);
  });

  it("puts over-target and incomplete source lists on the WIP page after the correction", () => {
    expect(payload.entries.filter(isDeckGalleryWip)).toHaveLength(122);
  });

  it("uses the safe public group vocabulary for every source list", () => {
    const allowed = new Set<DeckGalleryEntry["group"]>([
      "owner_archive_list",
      "robert_title_credit",
      "owner_wip_offbeat",
      "owner_wip_empty",
    ]);
    expect(payload.entries.every(entry => allowed.has(entry.group))).toBe(true);
  });

  it("keeps helm metadata separate and accurately flags every source or child-only zone move", () => {
    const statuses = new Set([
      "assigned",
      "not_a_commander_deck",
      "unconfirmed",
    ]);
    for (const entry of payload.entries) {
      expect(statuses.has(entry.helm.status), entry.title).toBe(true);
      if (entry.helm.status === "not_a_commander_deck") {
        expect(entry.helm.label, entry.title).toBe("Not a Commander deck");
        expect(entry.helm.commanders, entry.title).toEqual([]);
      }
      if (entry.helm.status === "unconfirmed") {
        expect(entry.helm.label, entry.title).toBe("Commander not confirmed");
        expect(entry.helm.commanders, entry.title).toEqual([]);
      }
      if (entry.helm.status === "assigned")
        expect(entry.helm.commanders.length, entry.title).toBeGreaterThan(0);

      const checkLocation = (card: {
        name: string;
        sourceLocation: "main" | "sideboard" | "commander" | "not_in_source";
        proposedZoneMove: boolean;
      }) => {
        const inMain = entry.main.some(source => source.name === card.name);
        const inSideboard = entry.sideboard.some(
          source => source.name === card.name
        );
        const inCommander = entry.sourceZones?.commander.some(source => source.name === card.name) ?? false;
        const expectedLocation = inCommander
          ? "commander"
          : inMain
          ? "main"
          : inSideboard
            ? "sideboard"
            : "not_in_source";
        expect(card.sourceLocation, `${entry.title}: ${card.name}`).toBe(
          expectedLocation
        );
        expect(card.proposedZoneMove, `${entry.title}: ${card.name}`).toBe(
          !inCommander && (inMain || inSideboard)
        );
      };
      entry.helm.commanders.forEach(checkLocation);
      if (entry.helm.separateChildGuess)
        checkLocation(entry.helm.separateChildGuess);

      for (const sourceCard of [...entry.main, ...entry.sideboard]) {
        expect(
          Object.keys(sourceCard).every(key =>
            ["name", "quantity", "printing"].includes(key)
          )
        ).toBe(true);
      }
    }
  });
});
