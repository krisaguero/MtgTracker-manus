import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import { describe, expect, it } from "vitest";
import type { DeckGalleryEntry } from "@/lib/deckGallery";
import { PERIOD_BATTLE_BOXES } from "@/data/periodBattleBoxes";
import { MakesItHumCardSection } from "@/components/MakesItHumSection";
import { cardsNamedInEngineNote } from "@/lib/makesItHum";
import {
  buildMakesItHumRecords,
  buildCuratedMakesItHumRecords,
  DEFAULT_MAKES_IT_HUM_FILTERS,
  extractMakesItHumScryfallArt,
  filterMakesItHumRecords,
  mergeMakesItHumRecords,
  makesItHumForCard,
  parseMakesItHumFilters,
  serializeMakesItHumFilters,
  type MakesItHumFilters,
  type MakesItHumRecord,
} from "@/lib/makesItHumGallery";
import MakesItHumGallery from "@/pages/MakesItHumGallery";

const escapeHtml = (value: string) => renderToStaticMarkup(<>{value}</>);

function publicEntry(
  id: string,
  title: string,
  mainNames: string[]
): DeckGalleryEntry {
  const main = mainNames.map(name => ({ name, quantity: 1 }));
  return {
    id,
    title,
    group: "owner_archive_list",
    creditLine: "Public decklist",
    savedFormat: "60-card casual",
    displayStatus: "Target met",
    mainCopies: main.length,
    mainRows: main.length,
    sideboardCopies: 0,
    sideboardRows: 0,
    contextualTarget: 60,
    sourceSectionsOmitted: false,
    helm: {
      status: "not_a_commander_deck",
      confidence: "not_applicable",
      label: title,
      commanders: [],
      note: "Public test deck.",
      evidence: [],
    },
    main,
    sideboard: [],
  };
}

function record(overrides: Partial<MakesItHumRecord> = {}): MakesItHumRecord {
  return {
    card: "Up the Beanstalk",
    role: "5+ mana-value draw engine",
    reason: "Keeps the cascade deck drawing cards as its large spells resolve.",
    deckId: "green-beanstalk",
    deckTitle: "Green Beanstalk Cascade",
    deckFormat: "60-card casual",
    sourceLabel: "Public Deck Gallery",
    deckHref: "/deck-gallery/green-beanstalk",
    ...overrides,
  };
}

describe("Makes It Hum public card-to-deck index", () => {
  it("uses only card names explicitly present in the engine note and decklist", () => {
    const sample = PERIOD_BATTLE_BOXES.flatMap(box => box.decks).find(
      deck => deck.id === "abzan-scales-endurance"
    );
    expect(sample).toBeDefined();
    const records = buildMakesItHumRecords();
    const abzanRecords = records.filter(
      entry => entry.deckId === "abzan-scales-endurance"
    );
    const expectedNames = cardsNamedInEngineNote(
      sample!.rpgSupercharge,
      sample!.cards.filter(card => card.role === "spell")
    ).map(card => card.name);

    expect(abzanRecords.map(entry => entry.card)).toEqual(
      [...expectedNames].sort((a, b) => a.localeCompare(b))
    );
    expect(abzanRecords.length).toBeGreaterThan(0);
    expect(
      abzanRecords.every(entry => entry.reason === sample!.rpgSupercharge)
    ).toBe(true);
    expect(abzanRecords.some(entry => entry.card === "Ainok Bond-Kin")).toBe(
      true
    );
    expect(
      abzanRecords.some(entry => entry.card === "Feat of Resistance")
    ).toBe(false);
    expect(
      abzanRecords.every(
        entry => entry.deckHref === "/battle-box/abzan-scales-endurance"
      )
    ).toBe(true);
  });

  it("links curated public picks only when the card is in that exact public main deck", () => {
    const entry = publicEntry(
      "to-build-ghalta-primal-hunger-stompy",
      "Green Beanstalk Cascade",
      ["Up the Beanstalk", "Garruk's Uprising"]
    );
    const entries = buildMakesItHumRecords([entry]);
    const picks = makesItHumForCard(entries, "UP THE BEANSTALK").filter(
      pick => pick.deckId === entry.id
    );

    expect(picks).toHaveLength(1);
    expect(picks[0].deckTitle).toBe("Green Beanstalk Cascade");
    expect(picks[0].deckHref).toBe(
      "/deck-gallery/to-build-ghalta-primal-hunger-stompy"
    );
    expect(picks[0].reason).toContain("Triggers off Ghalta's 12 mana value");
    expect(
      makesItHumForCard(entries, "Unnatural Growth").filter(
        pick => pick.deckId === entry.id
      )
    ).toHaveLength(0);
  });

  it("does not add generic fallbacks or shelf-generated deck records to the public index", () => {
    const records = buildMakesItHumRecords();
    expect(records.length).toBeGreaterThan(0);
    expect(
      records.every(entry => entry.deckFormat !== "Generated from collection")
    ).toBe(true);
    expect(
      records.every(
        entry => !entry.deckId.toLowerCase().includes("generated-surplus")
      )
    ).toBe(true);
    expect(
      records.every(entry => !entry.reason.startsWith("Core synergy piece"))
    ).toBe(true);
    expect(
      records.every(entry => entry.deckHref.startsWith("/battle-box/"))
    ).toBe(true);
  });

  it("normalizes punctuation and groups card pairings without exposing source ownership fields", () => {
    const grouped = makesItHumForCard(
      [record({ card: "K’rrik, Son of Yawgmoth" })],
      "K'rrik, Son of Yawgmoth"
    );
    expect(grouped).toHaveLength(1);
    expect(grouped[0].deckTitle).toBe("Green Beanstalk Cascade");
    expect(grouped[0]).not.toHaveProperty("owned");
    expect(grouped[0]).not.toHaveProperty("inventory");
  });

  it("renders the gallery with card art, a concrete explanation, and both public destinations", () => {
    const html = renderToStaticMarkup(
      <Router ssrPath="/makes-it-hum">
        <MakesItHumGallery params={{}} initialRecords={[record()]} />
      </Router>
    );
    expect(html).toContain("Makes It Hum");
    expect(html).toContain("A card can be more than a strong standalone pick");
    expect(html).toContain(escapeHtml("Up the Beanstalk"));
    expect(html).toContain(
      escapeHtml(
        "Keeps the cascade deck drawing cards as its large spells resolve."
      )
    );
    expect(html).toContain('href="/card/Up%20the%20Beanstalk"');
    expect(html).toContain('href="/deck-gallery/green-beanstalk"');
    expect(html).toContain('aria-label="Makes It Hum engine-card gallery"');
    expect(html).toContain('for="makes-it-hum-sort"');
    expect(html).toContain("Sort cards by");
    expect(html).toContain("Effect / role (A–Z)");
    expect(html).not.toContain("<img");
    expect(html).toContain("Artwork hidden until artist credit is available");
    expect(html).toContain("Artist credit via");
    expect(html).toContain("Fan Content Policy");
    expect(html).toContain("Methodology &amp; source notes");
  });

  it("builds authored deck explanations from the curated rollup contract", () => {
    const records = buildCuratedMakesItHumRecords({
      cards: [
        {
          name: "Mirkwood Bats",
          role: "Payoff Engine",
          isGenericStaple: false,
          decks: [
            {
              name: "Token Workshop",
              slug: "token-workshop",
              commander: "Borg Cube",
              format: "Commander",
              href: "/battle-box/token-workshop",
              why: "Turns token creation and sacrifice into repeatable life-loss triggers.",
            },
          ],
        },
      ],
    });
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      card: "Mirkwood Bats",
      role: "Payoff Engine",
      deckTitle: "Token Workshop",
      deckId: "token-workshop",
      commander: "Borg Cube",
      deckFormat: "Commander",
      deckHref: "/battle-box/token-workshop",
      isGenericStaple: false,
    });
    expect(records[0].deckHref).toBe("/battle-box/token-workshop");
    const unsafe = buildCuratedMakesItHumRecords({
      cards: [
        {
          name: "Test Engine",
          decks: [
            {
              name: "Unsafe",
              slug: "safe-fallback",
              href: "https://evil.example/",
              format: "Archive",
              why: "A concrete explanation for this card.",
            },
          ],
        },
      ],
    });
    expect(unsafe[0].deckHref).toBe("/deck-gallery/safe-fallback");
  });

  it("accepts bare-array exports and drops placeholder explanations", () => {
    const records = buildCuratedMakesItHumRecords([
      {
        name: "Sol Ring",
        role: "Utility Staple",
        isGenericStaple: true,
        decks: [
          {
            name: "Example",
            slug: "example",
            format: "Commander",
            why: "Core synergy piece in the main decklist.",
          },
        ],
      },
    ]);
    expect(records).toEqual([]);
  });

  it("adds new curated pairings without dropping existing pairings and enriches a duplicate", () => {
    const existing = record({
      reason: "Existing authored explanation.",
      deckHref: "/battle-box/pizza-powered-dinosaurs",
    });
    const curated = buildCuratedMakesItHumRecords({
      cards: [
        {
          name: "Up the Beanstalk",
          role: "Payoff Engine",
          decks: [
            {
              name: "Green Beanstalk Cascade",
              slug: "green-beanstalk",
              format: "Commander",
              why: "The curated card-specific explanation replaces the older copy.",
            },
            {
              name: "Second Deck",
              slug: "second-deck",
              format: "Archive",
              why: "A second public list uses the same draw payoff.",
            },
          ],
        },
      ],
    });
    const merged = mergeMakesItHumRecords([existing], curated);
    expect(merged).toHaveLength(2);
    expect(merged.find(item => item.deckId === existing.deckId)?.reason).toBe(
      "The curated card-specific explanation replaces the older copy."
    );
    expect(merged.find(item => item.deckId === existing.deckId)?.deckHref).toBe(
      "/battle-box/pizza-powered-dinosaurs"
    );
    expect(merged.some(item => item.deckId === "second-deck")).toBe(true);
  });

  it("filters by functional role, collection, commander and mechanic with staples excluded by default", () => {
    const records = [
      record({
        card: "Sol Ring",
        role: "Utility Staple",
        isGenericStaple: true,
      }),
      record({
        card: "Armillary Sphere",
        role: "Utility Staple",
        isGenericStaple: false,
      }),
      record({
        card: "Mirkwood Bats",
        role: "Payoff Engine",
        deckFormat: "Commander",
        commander: "Borg Cube",
        mechanics: ["tokens", "sacrifice"],
      }),
      record({
        card: "Goblin Welder",
        role: "Artifact Recursion",
        deckFormat: "60-card Battle Box",
      }),
    ];
    const normal = filterMakesItHumRecords(
      records,
      DEFAULT_MAKES_IT_HUM_FILTERS
    );
    expect(normal.map(group => group.card)).not.toContain("Sol Ring");
    expect(normal.map(group => group.card)).not.toContain("Armillary Sphere");
    expect(normal.map(group => group.card)).toContain("Mirkwood Bats");
    expect(
      filterMakesItHumRecords(records, {
        ...DEFAULT_MAKES_IT_HUM_FILTERS,
        excludeGenericStaples: false,
      }).map(group => group.card)
    ).toContain("Armillary Sphere");
    expect(
      filterMakesItHumRecords(records, {
        ...DEFAULT_MAKES_IT_HUM_FILTERS,
        role: "Payoff Engine",
      }).map(group => group.card)
    ).toEqual(["Mirkwood Bats"]);
    expect(
      filterMakesItHumRecords(records, {
        ...DEFAULT_MAKES_IT_HUM_FILTERS,
        format: "Battle Box 60-Card",
      }).map(group => group.card)
    ).toEqual(["Goblin Welder"]);
    expect(
      filterMakesItHumRecords(records, {
        ...DEFAULT_MAKES_IT_HUM_FILTERS,
        query: "Borg Cube",
      }).map(group => group.card)
    ).toEqual(["Mirkwood Bats"]);
    expect(
      filterMakesItHumRecords(records, {
        ...DEFAULT_MAKES_IT_HUM_FILTERS,
        query: "sacrifice",
      }).map(group => group.card)
    ).toEqual(["Mirkwood Bats"]);
  });

  it("sorts cards by usage, card name, and functional effect with stable tie-breaks", () => {
    const records = [
      record({ card: "Bolas's Citadel", role: "Payoff Engine" }),
      record({
        card: "Bolas's Citadel",
        deckId: "citadel-two",
        deckTitle: "Second Citadel Deck",
        role: "Payoff Engine",
      }),
      record({ card: "Arcane Signet", role: "Utility Staple" }),
      record({ card: "Aether Vial", role: "Tribal/Type Lord" }),
      record({
        card: "Aether Vial",
        deckId: "vial-two",
        deckTitle: "Second Vial Deck",
        role: "Tribal/Type Lord",
      }),
      record({
        card: "Aether Vial",
        deckId: "vial-three",
        deckTitle: "Third Vial Deck",
        role: "Tribal/Type Lord",
      }),
    ];
    const sorted = (sort: MakesItHumFilters["sort"]) =>
      filterMakesItHumRecords(records, {
        ...DEFAULT_MAKES_IT_HUM_FILTERS,
        excludeGenericStaples: false,
        sort,
      }).map(group => group.card);

    expect(sorted("most-used")).toEqual([
      "Aether Vial",
      "Bolas's Citadel",
      "Arcane Signet",
    ]);
    expect(sorted("least-used")).toEqual([
      "Arcane Signet",
      "Bolas's Citadel",
      "Aether Vial",
    ]);
    expect(sorted("card-name")).toEqual([
      "Aether Vial",
      "Arcane Signet",
      "Bolas's Citadel",
    ]);
    expect(sorted("effect")).toEqual([
      "Bolas's Citadel",
      "Aether Vial",
      "Arcane Signet",
    ]);
  });

  it("parses and serializes filters in the URL, retaining unrelated query state", () => {
    expect(
      parseMakesItHumFilters(
        "?role=Payoff%20Engine&format=Commander&staples=0&q=treasure&sort=effect"
      )
    ).toEqual({
      role: "Payoff Engine",
      format: "Commander",
      sort: "effect",
      excludeGenericStaples: true,
      query: "treasure",
    });
    expect(parseMakesItHumFilters("?staples=1").excludeGenericStaples).toBe(
      false
    );
    const query = serializeMakesItHumFilters("?campaign=summer&card=old", {
      role: "Recursion Loop",
      format: "Archive",
      sort: "effect",
      excludeGenericStaples: false,
      query: "graveyard",
    });
    const params = new URLSearchParams(query);
    expect(params.get("campaign")).toBe("summer");
    expect(params.get("card")).toBeNull();
    expect(params.get("role")).toBe("Recursion Loop");
    expect(params.get("format")).toBe("Archive");
    expect(params.get("sort")).toBe("effect");
    expect(params.get("staples")).toBe("1");
    expect(params.get("q")).toBe("graveyard");
  });

  it("extracts an artist and thumbnail URL together from the same Scryfall printing response", () => {
    expect(
      extractMakesItHumScryfallArt({
        artist: "Artist Name",
        image_uris: { normal: "https://cards.scryfall.io/normal/example.jpg" },
      })
    ).toEqual({
      artist: "Artist Name",
      imageUri: "https://cards.scryfall.io/normal/example.jpg",
    });
    expect(
      extractMakesItHumScryfallArt({ artist: "Artist Name" })
    ).toBeUndefined();
    expect(
      extractMakesItHumScryfallArt({
        image_uris: { normal: "https://cards.scryfall.io/example.jpg" },
      })
    ).toBeUndefined();
  });

  it("withholds card artwork when an actual artist credit is unavailable", () => {
    const html = renderToStaticMarkup(
      <Router ssrPath="/makes-it-hum">
        <MakesItHumGallery
          params={{}}
          initialRecords={[record({ artist: undefined })]}
        />
      </Router>
    );
    expect(html).not.toContain("<img");
    expect(html).toContain("Artwork hidden until artist credit is available");
    expect(html).toContain("Artist credit via");
  });

  it("shows the same card-to-deck explanation on card profiles", () => {
    const html = renderToStaticMarkup(
      <Router ssrPath="/card/Up%20the%20Beanstalk">
        <MakesItHumCardSection
          cardName="Up the Beanstalk"
          records={[record()]}
        />
      </Router>
    );
    expect(html).toContain("Decks powered by Up the Beanstalk");
    expect(html).toContain(escapeHtml("Green Beanstalk Cascade"));
    expect(html).toContain(
      escapeHtml(
        "Keeps the cascade deck drawing cards as its large spells resolve."
      )
    );
    expect(html).toContain('href="/deck-gallery/green-beanstalk"');
    expect(html).toContain('href="/makes-it-hum"');
  });

  it("registers the gallery route and global navigation link", () => {
    const app = readFileSync(
      resolve(process.cwd(), "client/src/App.tsx"),
      "utf8"
    );
    const nav = readFileSync(
      resolve(process.cwd(), "client/src/components/InternalPageNav.tsx"),
      "utf8"
    );
    const sitemap = readFileSync(
      resolve(process.cwd(), "client/src/pages/SiteMap.tsx"),
      "utf8"
    );
    const cardPage = readFileSync(
      resolve(process.cwd(), "client/src/pages/CardDetail.tsx"),
      "utf8"
    );
    expect(app).toContain(
      '<Route path="/makes-it-hum" component={MakesItHumGallery} />'
    );
    expect(nav).toContain("href: '/makes-it-hum', label: 'Makes It Hum'");
    expect(sitemap).toContain("href: '/makes-it-hum'");
    expect(cardPage).toContain(
      "<MakesItHumCardSection cardName={decodedCardName} records={makesItHumAppearances} />"
    );
  });
});
