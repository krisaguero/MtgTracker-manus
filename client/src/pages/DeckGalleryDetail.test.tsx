import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import { describe, expect, it } from "vitest";
import type { DeckGalleryPayload } from "@/lib/deckGallery";
import type { DeckGalleryTunedChildrenPayload } from "@/lib/deckGalleryTunedChildren";
import { DeckGalleryCardPresentation } from "@/components/DeckGalleryRoleReading";
import { cardIndexHref } from "@/components/CardIndexLink";
import { getDeckGalleryCardImageUri } from "@/lib/deckGalleryImageUris";
import { DeckGalleryDetailView } from "./DeckGalleryDetail";
import {
  getDeckGalleryRemainderCards,
  getDeckGalleryRoleReading,
} from "@/lib/deckGalleryRoles";

const payload = JSON.parse(
  readFileSync(
    resolve(process.cwd(), "client/public/data/deck-gallery.json"),
    "utf8"
  )
) as DeckGalleryPayload;
const tunedChildPayload = JSON.parse(
  readFileSync(
    resolve(process.cwd(), "client/public/data/deckbox-tuned-children.json"),
    "utf8"
  )
) as DeckGalleryTunedChildrenPayload;
const entry = (title: string) => {
  const match = payload.entries.find(candidate => candidate.title === title);
  if (!match) throw new Error(`Missing public deck entry: ${title}`);
  return match;
};
const escapeHtml = (value: string) => renderToStaticMarkup(<>{value}</>);
function quantityMap(rows: { name: string; quantity: number }[]) {
  const result = new Map<string, number>();
  for (const row of rows) result.set(row.name, (result.get(row.name) || 0) + row.quantity);
  return Array.from(result.entries()).sort(([left], [right]) => left.localeCompare(right));
}
const page = (
  deck: DeckGalleryPayload["entries"][number],
  tunedChildren: DeckGalleryTunedChildrenPayload["children"] = []
) =>
  renderToStaticMarkup(
    <Router ssrPath={`/deck-gallery/${deck.id}`}>
      <DeckGalleryDetailView entry={deck} tunedChildren={tunedChildren} />
    </Router>
  );

const samples = [
  entry("Black - Sworn To Darkness"),
  entry("Akiri-Silas Tokens"),
  entry("Goreclaw Arena hist brawl."),
  entry("120 card winchester draft bones"),
  entry("Breya Facts - Robogles Build"),
  entry("DRAGONS MF"),
];

describe("individual public Deck Gallery pages", () => {
  it.each(samples)(
    "renders the helm status and exclusive category/remainder view for $id",
    deck => {
      const html = page(deck);
      expect(html.match(/<h1\b/g)).toHaveLength(1);
      expect(html).toContain(escapeHtml(deck.title));
      expect(html).toContain(escapeHtml(deck.helm.label));
      expect(html).toContain(escapeHtml(deck.creditLine));
      expect(html).toContain("Show exact saved-order list");
      expect(html).toContain("Categories");
      for (const card of [...deck.main, ...deck.sideboard]) {
        expect(html, `${deck.title}: internal card link for ${card.name}`).toContain(
          `href="${escapeHtml(cardIndexHref(card.name))}"`
        );
      }
      for (const commander of deck.helm.commanders) {
        expect(html, `${deck.title}: internal commander link for ${commander.name}`).toContain(
          `href="${escapeHtml(cardIndexHref(commander.name))}"`
        );
      }
      if (deck.helm.commanders.length > 0) {
        expect(html).toContain('aria-label="Commander focus"');
        expect(html).toContain("Commander focus");
      }
      expect(html).toContain(`Main deck · ${deck.mainCopies} copies`);
      if (deck.sideboardCopies > 0) expect(html).toContain(`Sideboard · ${deck.sideboardCopies} copies`);
      expect(html).not.toContain('data-count-reconciliation=');
      expect(html).not.toContain("functional fallback");
      expect(html).not.toContain("balances with saved list");
      if (deck.group === "robert_title_credit")
        expect(html).toContain(">Title credit</span>");
      expect(html).not.toContain("Exact saved-order list · Main deck");
      expect(html.match(/<img\b/g) ?? []).toHaveLength(0);
      expect(html).not.toContain("api.scryfall.com/cards/named");
      expect(html).toContain("Card art is shown only when Scryfall provides a verified artist byline");
      expect(html).toContain("not categories supplied by the source list’s author");
      expect(html).toContain('aria-label="Share this page on Facebook"');
      expect(html).toContain('aria-label="Share this page on X"');
      expect(html).toContain('aria-label="Share this page on WhatsApp"');
      expect(html).toContain("Copy link");

      for (const card of [...deck.main, ...deck.sideboard]) {
        expect(html).toContain(escapeHtml(card.name));
      }
      if (deck.main.length) {
        expect(getDeckGalleryCardImageUri(deck.main[0].name, "normal")).toBeDefined();
      }
      expect(html).toContain(
        `href="${deck.group === "robert_title_credit" ? "/deck-gallery/robogles" : deck.group.startsWith("owner_wip") ? "/deck-gallery/wip" : "/deck-gallery"}"`
      );
    }
  );

  it("places the saved-list disclaimer after page navigation and not in the header", () => {
    const html = page(samples[0]);
    const disclaimer =
      "A precon-inspired visual layout for this saved list—not an official preconstructed deck, format certification, or claim that the source is complete. Card names, quantities, order, and main/sideboard separation stay as saved.";
    const navIndex = html.indexOf('aria-label="More Deck Gallery pages"');
    const disclaimerIndex = html.indexOf(disclaimer);
    expect(disclaimerIndex).toBeGreaterThan(navIndex);
    expect(html.indexOf(disclaimer, disclaimerIndex + 1)).toBe(-1);
  });

  it("reconciles every approved source count without duplicate category names or category/remainder overlap", () => {
    expect(payload.entries).toHaveLength(172);
    const entriesWithoutRoleReadings = new Set([
      "star-trek-zero-cut-starfleet-command",
      "star-trek-zero-cut-science-temporal",
      "star-trek-zero-cut-borg-section-31",
      "star-trek-zero-cut-klingon-vanguard",
      "star-trek-zero-cut-strange-new-worlds",
      "star-trek-zero-cut-picard-commander",
      "deck-moxfield-krang-secret-izzet",
      "deck-moxfield-saheeli-krang-optimized",
    ]);
    const genericRoleIds = new Set([
      "lands",
      "ramp",
      "draw",
      "interaction",
      "engines",
      "combat",
      "threats",
      "support",
    ]);
    entriesWithoutRoleReadings.forEach(id => {
      expect(payload.entries.some(deck => deck.id === id), id).toBe(true);
      expect(getDeckGalleryRoleReading(id), id).toBeUndefined();
    });
    for (const deck of payload.entries) {
      const reading = getDeckGalleryRoleReading(deck.id);
      if (!reading) {
        expect(entriesWithoutRoleReadings.has(deck.id), deck.id).toBe(true);
        expect(
          quantityMap(getDeckGalleryRemainderCards(deck.main, [])),
          `${deck.id} main remainder`
        ).toEqual(quantityMap(deck.main));
        expect(
          quantityMap(getDeckGalleryRemainderCards(deck.sideboard, [])),
          `${deck.id} sideboard remainder`
        ).toEqual(quantityMap(deck.sideboard));
        continue;
      }
      for (const [section, categories] of [["main", reading.main], ["sideboard", reading.sideboard]] as const) {
        const categoryCards = categories.flatMap(group => group.cards);
        expect(new Set(categoryCards.map(card => card.name)).size, `${deck.id} ${section} category names`).toBe(categoryCards.length);
      }
      const genericIds = [...reading.main, ...reading.sideboard]
        .filter(group => genericRoleIds.has(group.id))
        .map(group => group.id)
        .sort();
      expect(genericIds, deck.id).toEqual(
        deck.id === "borg-cube-zero-dollar-collective"
          ? ["draw", "engines", "lands", "ramp"]
          : []
      );

      for (const [section, sourceRows, categories, expectedCopies] of [
        ["main", deck.main, reading.main, deck.mainCopies],
        ["sideboard", deck.sideboard, reading.sideboard, deck.sideboardCopies],
      ] as const) {
        const categoryCards = categories.flatMap(group => group.cards);
        const remainder = getDeckGalleryRemainderCards(sourceRows, categories);
        const visibleCards = [...categoryCards, ...remainder];
        expect(new Set(categoryCards.map(card => card.name)).size, `${deck.id} ${section} categories`).toBe(categoryCards.length);
        expect(new Set(visibleCards.map(card => card.name)).size, `${deck.id} ${section} view`).toBe(visibleCards.length);
        expect(quantityMap(visibleCards), `${deck.id} ${section} quantity map`).toEqual(quantityMap(sourceRows));
        expect(visibleCards.reduce((total, card) => total + card.quantity, 0), `${deck.id} ${section} copies`).toBe(expectedCopies);
      }
    }
  });

  it("shows the exact source order only in the alternate view", () => {
    const deck = entry("Akiri-Silas Tokens");
    const savedOrderHtml = renderToStaticMarkup(
      <Router ssrPath={`/deck-gallery/${deck.id}`}>
        <DeckGalleryCardPresentation
          entry={deck}
          reading={getDeckGalleryRoleReading(deck.id)}
          view="saved-order"
        />
      </Router>
    );
      expect(savedOrderHtml).toContain(`Main deck · ${deck.mainCopies} copies`);
      expect(savedOrderHtml).toContain(`Sideboard · ${deck.sideboardCopies} copies`);
    expect(savedOrderHtml).not.toContain("data-gallery-card-view=");
    for (const card of [
      ...deck.main,
      ...deck.sideboard,
      ...(deck.sourceZones?.commander ?? []),
      ...(deck.sourceZones?.maybeboard ?? []),
    ]) {
      expect(savedOrderHtml, `saved-order card link for ${card.name}`).toContain(
        `href="${escapeHtml(cardIndexHref(card.name))}"`
      );
    }
    if (deck.main.length > 1) {
      expect(savedOrderHtml.indexOf(escapeHtml(deck.main[0].name))).toBeLessThan(
        savedOrderHtml.indexOf(escapeHtml(deck.main[deck.main.length - 1].name))
      );
    }
  });

  it("uses only explicit card types for fallback grouping and keeps unknown types honest", () => {
    const typedDeck = {
      ...samples[0],
      id: "type-fallback-test",
      main: [
        { name: "Known Creature", quantity: 1, type_line: "Creature — Human" },
        { name: "Known Land", quantity: 1, type_line: "Basic Land — Island" },
      ],
      mainCopies: 2,
      sideboard: [],
      sideboardCopies: 0,
    } as unknown as DeckGalleryPayload["entries"][number];
    const typedHtml = renderToStaticMarkup(
      <DeckGalleryCardPresentation entry={typedDeck} view="categories" />
    );
    expect(typedHtml).toContain("Creatures");
    expect(typedHtml).toContain("Lands");

    const unknownDeck = {
      ...typedDeck,
      id: "unknown-type-fallback-test",
      main: [{ name: "Unknown Type", quantity: 1 }],
      mainCopies: 1,
    } as unknown as DeckGalleryPayload["entries"][number];
    const unknownHtml = renderToStaticMarkup(
      <DeckGalleryCardPresentation entry={unknownDeck} view="categories" />
    );
    expect(unknownHtml).toContain("Additional cards");
    expect(unknownHtml).not.toContain("Creatures");
    expect(unknownHtml).toContain("Card type is not available for these source rows");
  });

  it("links a separate tuned child from its read-only parent source page", () => {
    const child = tunedChildPayload.children[0];
    const deck = payload.entries.find(
      candidate => candidate.id === child.parentHref.split("/").pop()
    );
    if (!deck) throw new Error(`Missing public parent for ${child.childSlug}`);
    const originalRows = JSON.stringify({ main: deck.main, sideboard: deck.sideboard });
    const html = page(deck, [child]);
    expect(html).toContain("Separate tuned child revision");
    expect(html).toContain(`href="/deck-gallery/child/${child.childSlug}"`);
    expect(html).toContain("Proposed · unplayed");
    expect(JSON.stringify({ main: deck.main, sideboard: deck.sideboard })).toBe(originalRows);
    expect(deck.main.reduce((sum, card) => sum + card.quantity, 0)).toBe(deck.mainCopies);
    expect(deck.sideboard.reduce((sum, card) => sum + card.quantity, 0)).toBe(deck.sideboardCopies);
  });

  it("shows official precon support and flags a commander absent from the export", () => {
    const sworn = entry("Black - Sworn To Darkness");
    const html = page(sworn);
    expect(sworn.helm.status).toBe("assigned");
    expect(sworn.helm.label).toBe("Assigned · official precon");
    expect(sworn.helm.commanders).toEqual([
      expect.objectContaining({
        name: "Ob Nixilis of the Black Oath",
        sourceLocation: "not_in_source",
        proposedZoneMove: false,
      }),
    ]);
    expect(html).toContain("Not present in source list");
    expect(html).toContain("Precon decklist reference");
  });

  it("shows both partner commanders and flags their proposed moves without changing their rows", () => {
    const partner = entry("Akiri-Silas Tokens");
    const html = page(partner);
    expect(partner.helm.commanders.map(card => card.name)).toEqual([
      "Akiri, Line-Slinger",
      "Silas Renn, Seeker Adept",
    ]);
    expect(
      partner.helm.commanders.every(card => card.sourceLocation === "main")
    ).toBe(true);
    expect(partner.helm.commanders.every(card => card.proposedZoneMove)).toBe(
      true
    );
    expect(html).toContain("Assigned · partner pair");
    expect(html).toContain("Proposed zone move: Main → command zone");
    const unchangedPartner = {
      ...partner,
      helm: {
        ...partner.helm,
        commanders: partner.helm.commanders.map(card => ({
          ...card,
          proposedZoneMove: false,
        })),
      },
    };
    const unchangedHtml = page(unchangedPartner);
    expect(unchangedHtml).toContain("Present in Main");
    expect(unchangedHtml).not.toContain("no source row changed");
    expect(unchangedHtml).not.toContain("This helm panel is separate from the saved list");
    expect(unchangedHtml).not.toContain("source row retained");
    const helmImage = getDeckGalleryCardImageUri("Akiri, Line-Slinger", "art_crop");
    expect(helmImage).toBeDefined();
    if (helmImage) expect(html).not.toContain(escapeHtml(helmImage));
    expect(html).not.toContain("api.scryfall.com/cards/named");
  });

  it("does not turn Historic Brawl or draft lists into Commander decks", () => {
    const historicBrawl = entry("Goreclaw Arena hist brawl.");
    const draft = entry("120 card winchester draft bones");
    expect(historicBrawl.helm.label).toBe("Not a Commander deck");
    expect(historicBrawl.helm.commanders).toEqual([]);
    expect(historicBrawl.helm.note).toContain(
      "Historic Brawl is not Commander"
    );
    expect(draft.helm.label).toBe("Not a Commander deck");
    expect(draft.helm.commanders).toEqual([]);
  });

  it("keeps a Robogles constructed-list guess distinct as a hypothetical child helm", () => {
    const breya = entry("Breya Facts - Robogles Build");
    const html = page(breya);
    expect(breya.helm.status).toBe("not_a_commander_deck");
    expect(breya.helm.commanders).toEqual([]);
    expect(breya.helm.separateChildGuess?.name).toBe("Breya, Etherium Shaper");
    expect(html).toContain("Not a Commander deck");
    expect(html).toContain(
      "Separate hypothetical child guess · not assigned to this source"
    );
    expect(html).toContain(
      "Hypothetical child only: proposed move from Main to command zone"
    );
  });

  it("keeps ambiguous Vintage and empty WIP choices as separate child guesses", () => {
    const candidates = [
      { title: "DRAGONS MF", name: "Atarka, World Render", location: "main" },
      {
        title: "Grenzo / Krekno Goblin MTGO",
        name: "Krenko, Mob Boss",
        location: "main",
      },
      {
        title: "Jeleva's Exile",
        name: "Jeleva, Nephalia's Scourge",
        location: "main",
      },
      {
        title: "Marath Juiced (PRECON)",
        name: "Marath, Will of the Wild",
        location: "not_in_source",
      },
      {
        title: "Marisi, Breaker of the Coil EDH",
        name: "Marisi, Breaker of the Coil",
        location: "not_in_source",
      },
    ] as const;

    for (const candidate of candidates) {
      const deck = entry(candidate.title);
      const html = page(deck);
      expect(deck.helm.status, candidate.title).toBe("unconfirmed");
      expect(deck.helm.commanders, candidate.title).toEqual([]);
      expect(deck.helm.separateChildGuess).toEqual(
        expect.objectContaining({
          name: candidate.name,
          sourceLocation: candidate.location,
          proposedZoneMove: candidate.location !== "not_in_source",
        })
      );
      expect(html).toContain("Commander not confirmed");
      expect(html).toContain(
        "Separate hypothetical child guess · not assigned to this source"
      );
      expect(html).toContain(escapeHtml(candidate.name));
      if (candidate.location === "not_in_source")
        expect(html).toContain("Not present in source list");
      else
        expect(html).toContain(
          "Hypothetical child only: proposed move from Main to command zone"
        );
    }
  });

  it("provides a guess or a separate child guess for all 18 Robogles-titled entries", () => {
    const robogles = payload.entries.filter(
      deck => deck.group === "robert_title_credit"
    );
    expect(robogles).toHaveLength(18);
    expect(
      robogles.every(
        deck =>
          deck.helm.commanders.length > 0 ||
          Boolean(deck.helm.separateChildGuess)
      )
    ).toBe(true);
  });

  it("keeps the individual-page link and source card rows separate from helm metadata", () => {
    const catalog = readFileSync(
      resolve(process.cwd(), "client/src/pages/DeckGallery.tsx"),
      "utf8"
    );
    expect(catalog).toContain("detailHref={buildPublicBrowseHref(");
    expect(catalog).toContain("`/deck-gallery/${entry.id}`");
    expect(catalog).toContain("Visual deck page");
    expect(payload.entries).toHaveLength(172);
    expect(payload.entries.every(deck => deck.helm)).toBe(true);
    expect(
      payload.entries.every(deck =>
        [...deck.main, ...deck.sideboard].every(
          card => !("helm" in card) && !("commander" in card)
        )
      )
    ).toBe(true);
  });

  it("renders both Moxfield source links and every preserved source zone in the detail view", () => {
    const source = payload.entries.find(candidate => candidate.id === "deck-moxfield-krang-secret-izzet");
    const optimized = payload.entries.find(candidate => candidate.id === "deck-moxfield-saheeli-krang-optimized");
    if (!source || !optimized) throw new Error("Missing imported Moxfield entries");
    const sourceHtml = page(source);
    const optimizedHtml = page(optimized);
    expect(sourceHtml).toContain("https://moxfield.com/decks/c5TDM1EW8UO4Kwp-X1ee3A");
    expect(sourceHtml).toContain("Preserved source zones");
    expect(sourceHtml).toContain("Commander zone");
    expect(sourceHtml).toContain("Maybeboard");
    expect(sourceHtml).toContain("149 copies");
    expect(sourceHtml).toContain("Saheeli, the Gifted");
    expect(optimizedHtml).toContain("https://moxfield.com/decks/6wzj6_DNt02Ib20__duHxQ");
    expect(optimizedHtml).toContain("duplicated commander risk");
    expect(optimizedHtml).toContain("both commander zone and mainboard");
    expect(optimizedHtml).toContain("Krang, Utrom Warlord");
    expect(optimizedHtml).toContain("Main deck · 99 copies");
    expect(optimizedHtml).toContain("Sideboard · 1 copies");
  });

  it("uses a lower-density desktop card grid while retaining two columns on mobile", () => {
    const source = payload.entries.find(candidate => candidate.id === "deck-moxfield-krang-secret-izzet");
    if (!source) throw new Error("Missing imported Moxfield entry");
    const roleReading = readFileSync(
      resolve(process.cwd(), "client/src/components/DeckGalleryRoleReading.tsx"),
      "utf8"
    );
    const html = page(source);
    expect(roleReading).toContain("grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4");
    expect(roleReading).not.toContain("lg:grid-cols-4 xl:grid-cols-5");
    expect(roleReading).toContain('<div className="mt-4 grid gap-4">');
    expect(html).toContain("grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4");
  });
});
