import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  getDeckGalleryDisplayMeta,
  getDeckGallerySimilarDecks,
  isDeckGalleryWip,
  loadDeckGallery,
  type DeckGalleryEntry,
  type DeckGalleryPayload,
} from "./deckGallery";
import { commanderDecklists } from "@/data/commanderDecklists";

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
    expect(payload.entries).toHaveLength(172);
    expect(
      payload.entries.filter(entry => entry.group === "robert_title_credit")
    ).toHaveLength(18);
    expect(
      payload.entries.filter(entry => entry.group !== "robert_title_credit")
    ).toHaveLength(154);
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
    expect(payload.entries.filter(isDeckGalleryWip)).toHaveLength(120);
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

describe("Deck Gallery metadata and Similar Decks logic", () => {
  it("preserves authoritative MTGJSON type_line metadata on generated precon rows", async () => {
    const sourceDeck = commanderDecklists.find(deck =>
      deck.cards.some(card => Boolean(card.type_line))
    );
    if (!sourceDeck) throw new Error("Expected MTGJSON precon rows with type_line metadata");
    const sourceCard = sourceDeck.cards.find(card => Boolean(card.type_line));
    if (!sourceCard?.type_line) throw new Error("Expected source type_line metadata");
    const gallery = await loadDeckGallery(async () => ({
      ok: true,
      json: async () => ({ schemaVersion: 1, entries: [] }),
    }) as Response);
    const generatedDeck = gallery.entries.find(
      candidate => candidate.source === "commanderDecklists" && candidate.title === sourceDeck.name
    );
    if (!generatedDeck) throw new Error(`Missing generated precon: ${sourceDeck.name}`);
    expect(generatedDeck.main.find(card => card.name === sourceCard.name)).toMatchObject({
      name: sourceCard.name,
      typeLine: sourceCard.type_line,
    });
  });

  it("ranks Similar Decks only on known color overlap or shared relevant tags", () => {
    const base = similarEntry("base", { colors: ["W", "U"], tags: ["ninja", "commander"] });
    const colorMatch = similarEntry("color-match", { colors: ["U", "B"] });
    const tagMatch = similarEntry("tag-match", { colors: [], tags: ["ninja"] });
    const formatOnly = similarEntry("format-only", { colors: [], tags: ["commander"] });
    const unknown = similarEntry("unknown", { colors: [], tags: [] });
    expect(
      getDeckGallerySimilarDecks(base, [base, colorMatch, tagMatch, formatOnly, unknown])
        .map(item => item.candidate.id)
    ).toEqual(["color-match", "tag-match"]);
  });

  it("uses same-format decks as a fallback only when there is no color/tag evidence", () => {
    const base = similarEntry("base", { tags: [] });
    const sameFormat = similarEntry("same-format", {
      colors: ["R"],
      tags: [],
      category: "precon",
      releaseYear: 2023,
    });
    const otherFormat = similarEntry("other-format", {
      colors: [],
      tags: [],
      savedFormat: "Vintage",
      category: "precon",
    });
    const archiveDeck = similarEntry("archive-deck", {
      tags: [],
      releaseYear: 2024,
    });
    expect(getDeckGallerySimilarDecks(base, [base, sameFormat, otherFormat]).map(
      item => item.candidate.id
    )).toEqual(["same-format"]);
    expect(getDeckGallerySimilarDecks(base, [base, sameFormat, archiveDeck]).map(
      item => item.candidate.id
    )).toEqual(["same-format"]);

    const baseWithColors = similarEntry("base-colors", { colors: ["W"], tags: [] });
    const evidenced = similarEntry("evidenced", { colors: ["W"], tags: [], category: "precon" });
    expect(getDeckGallerySimilarDecks(baseWithColors, [baseWithColors, evidenced]).map(
      item => item.candidate.id
    )).toEqual(["evidenced"]);
  });

  it("resolves Turtle Power by title to its Scryfall WUBRG identity", () => {
    const base = similarEntry("turtle-power", {
      title: "Turtle Power!",
      tags: [],
      category: "precon",
    });
    const colors = ["W", "U", "B", "R", "G"];
    const candidates = colors.map(color => similarEntry(`color-${color}`, {
      colors: [color],
      tags: [],
    }));
    expect(getDeckGallerySimilarDecks(base, [base, ...candidates], 5).map(
      item => item.candidate.id
    )).toEqual(["color-B", "color-G", "color-R", "color-U", "color-W"]);
  });

  it("resolves a known commander identity and does not match unrelated known colors", () => {
    const base = similarEntry("goblin-storm", {
      title: "Imported title that does not match the deck name",
      commander: "Zada, Hedron Grinder",
      tags: [],
      category: "precon",
    });
    const blueBlack = similarEntry("miracle-worker", {
      title: "Miracle Worker",
      commander: "Aminatou, Veil Piercer",
      tags: [],
      category: "precon",
    });
    expect(getDeckGallerySimilarDecks(base, [base, blueBlack])).toEqual([]);
  });

  it("returns no fallback when explicit colorless or conflicting color metadata has no match", () => {
    const colorless = similarEntry("colorless", { colors: [], tags: [] });
    const redPrecon = similarEntry("red-precon", {
      colors: ["R"],
      tags: [],
      category: "precon",
    });
    const whiteBase = similarEntry("white-base", { colors: ["W"], tags: [] });
    const blueGreenPrecon = similarEntry("blue-green-precon", {
      colors: ["U", "G"],
      tags: [],
      category: "precon",
    });
    expect(getDeckGallerySimilarDecks(colorless, [colorless, redPrecon])).toEqual([]);
    expect(getDeckGallerySimilarDecks(whiteBase, [whiteBase, blueGreenPrecon])).toEqual([]);
  });

  it("orders metadata-absent precon fallbacks by nearest release year", () => {
    const base = similarEntry("undated-base", {
      tags: [],
      releaseYear: 2024,
    });
    const olderNear = similarEntry("older-near", {
      tags: [],
      category: "precon",
      releaseYear: 2023,
    });
    const newerNear = similarEntry("newer-near", {
      tags: [],
      category: "precon",
      releaseYear: 2024,
    });
    const far = similarEntry("far", {
      tags: [],
      category: "precon",
      releaseYear: 2018,
    });
    expect(getDeckGallerySimilarDecks(base, [base, far, newerNear, olderNear]).map(
      item => item.candidate.id
    )).toEqual(["newer-near", "older-near", "far"]);
  });

  it("does not use an unspecified-format label as a fallback similarity signal", () => {
    const base = similarEntry("base", { savedFormat: null, colors: [], tags: [] });
    const candidate = similarEntry("candidate", { savedFormat: null, colors: [], tags: [] });
    expect(getDeckGallerySimilarDecks(base, [base, candidate])).toEqual([]);
  });
});

function similarEntry(
  id: string,
  overrides: Partial<DeckGalleryEntry> & { tags?: string[]; format?: string } = {}
): DeckGalleryEntry & { tags?: string[]; format?: string } {
  return {
    ...payload.entries[0],
    id,
    slug: id,
    title: id,
    savedFormat: "Commander",
    ...overrides,
  };
}
