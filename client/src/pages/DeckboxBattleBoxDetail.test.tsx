import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import { describe, expect, it } from "vitest";
import type { DeckGalleryPayload } from "@/lib/deckGallery";
import { DeckGalleryCardPresentation } from "@/components/DeckGalleryRoleReading";
import metadata from "@/data/deckboxBattleBoxMetadata.json";
import { getDeckboxBattleBoxEntries } from "@/lib/deckboxBattleBox";
import {
  getDeckGalleryRemainderCards,
  getDeckGalleryRoleReading,
} from "@/lib/deckGalleryRoles";
import { DeckboxBattleBoxTiles } from "@/components/DeckboxBattleBoxLibrary";
import { DeckboxBattleBoxDetailView } from "./DeckboxBattleBoxDetail";
import { getDeckGalleryCardImageUri } from "@/lib/deckGalleryImageUris";

const payload = JSON.parse(
  readFileSync(
    resolve(process.cwd(), "client/public/data/deck-gallery.json"),
    "utf8"
  )
) as DeckGalleryPayload;
const entries = getDeckboxBattleBoxEntries(payload);
const escapeHtml = (value: string) => renderToStaticMarkup(<>{value}</>);
const expectedIds = [
  "star-trek-zero-cut-starfleet-command",
  "star-trek-zero-cut-science-temporal",
  "star-trek-zero-cut-borg-section-31",
  "star-trek-zero-cut-klingon-vanguard",
  "star-trek-zero-cut-strange-new-worlds",
  "deck-black-grave-delrach-sac",
  "deck-black-aggro-sinister-zombie",
  "deck-black-shadow-rack",
  "deck-duel-decks-eldrazi",
  "deck-green-aggro-buff",
  "deck-the-slivers-modified-precon",
];
const renderDetail = (entry: (typeof entries)[number]) =>
  renderToStaticMarkup(
    <Router ssrPath={`/battle-box/deckbox/${entry.id}`}>
      <DeckboxBattleBoxDetailView entry={entry} />
    </Router>
  );

function quantityMap(rows: { name: string; quantity: number }[]) {
  const result = new Map<string, number>();
  for (const row of rows) result.set(row.name, (result.get(row.name) || 0) + row.quantity);
  return Array.from(result.entries()).sort(([left], [right]) => left.localeCompare(right));
}

describe("Deckbox 60-card Battle Box references", () => {
  it("includes only the eleven explicitly reviewed non-Commander source rows and fails closed on incomplete changes", () => {
    expect(metadata.map(item => item.deckId)).toEqual(expectedIds);
    expect(entries.map(entry => entry.id)).toEqual(expectedIds);
    for (const entry of entries) {
      const source = payload.entries.find(candidate => candidate.id === entry.id);
      expect(source).toBeDefined();
      expect(entry.mainCopies).toBe(60);
      expect(entry.main.reduce((sum, card) => sum + card.quantity, 0)).toBe(60);
      expect(entry.helm.status).toBe("not_a_commander_deck");
      expect(entry.sourceSectionsOmitted).toBe(false);
      expect(entry.sideboardCopies).toBe(
        entry.sideboard.reduce((sum, card) => sum + card.quantity, 0)
      );
      expect(entry.sourceTitle).toBe(source?.title);
      expect(entry.sourceCredit).toBe(source?.creditLine);
      expect(entry.main).toEqual(source?.main);
      expect(entry.sideboard).toEqual(source?.sideboard);
      expect(entry.formatStatus).toBeTruthy();
      expect(entry.strategySummary).toBeTruthy();
    }

    const altered: DeckGalleryPayload = {
      ...payload,
      entries: payload.entries.map(entry =>
        entry.id === expectedIds[0]
          ? { ...entry, mainCopies: 59 }
          : entry
      ),
    };
    expect(getDeckboxBattleBoxEntries(altered).map(entry => entry.id)).toEqual(
      expectedIds.slice(1)
    );
  });

  it("maps the supplied Khan spelling to the verified Scryfall TRK #154 image", () => {
    const source = payload.entries.find(entry => entry.id === "star-trek-zero-cut-klingon-vanguard");
    const card = source?.main.find(item => item.name === "Khaaaaaaaaaaannn!");
    expect(card?.printing).toBe("TRK");
    expect(getDeckGalleryCardImageUri(card?.name ?? "")).toBe(
      "https://cards.scryfall.io/normal/front/2/2/22c60c17-74ec-460b-bf7a-e56e42239826.jpg?1785981536"
    );
  });

  it("keeps categories exclusive and reconciles every public source section with its remainder", () => {
    const genericRoleIds = new Set(["lands", "ramp", "draw", "interaction", "engines", "combat", "threats", "support"]);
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
    entriesWithoutRoleReadings.forEach(id =>
      expect(getDeckGalleryRoleReading(id), id).toBeUndefined()
    );
    for (const source of payload.entries) {
      const reading = getDeckGalleryRoleReading(source.id);
      if (!reading) {
        expect(entriesWithoutRoleReadings.has(source.id), source.id).toBe(true);
        expect(quantityMap(getDeckGalleryRemainderCards(source.main, []))).toEqual(quantityMap(source.main));
        expect(quantityMap(getDeckGalleryRemainderCards(source.sideboard, []))).toEqual(quantityMap(source.sideboard));
        continue;
      }
      for (const [section, groups] of [["main", reading.main], ["sideboard", reading.sideboard]] as const) {
        const categoryCards = groups.flatMap(group => group.cards);
        expect(new Set(categoryCards.map(card => card.name)).size, `${source.id} ${section} categories`).toBe(categoryCards.length);
      }
      const genericIds = [...reading.main, ...reading.sideboard]
        .filter(group => genericRoleIds.has(group.id))
        .map(group => group.id)
        .sort();
      expect(genericIds, source.id).toEqual(
        source.id === "borg-cube-zero-dollar-collective"
          ? ["draw", "engines", "lands", "ramp"]
          : []
      );
      for (const [section, rows, copies, groups] of [
        ["main", source.main, source.mainCopies, reading.main],
        ["sideboard", source.sideboard, source.sideboardCopies, reading.sideboard],
      ] as const) {
        const categoryRows = groups.flatMap(group => group.cards);
        const remainder = getDeckGalleryRemainderCards(rows, groups);
        const visibleRows = [...categoryRows, ...remainder];
        expect(groups.every(group => group.title && group.description)).toBe(true);
        expect(new Set(categoryRows.map(card => card.name)).size).toBe(categoryRows.length);
        expect(quantityMap(visibleRows), `${source.id} ${section}`).toEqual(quantityMap(rows));
        expect(visibleRows.reduce((sum, card) => sum + card.quantity, 0), `${source.id} ${section}`).toBe(copies);
      }
    }
  });

  it.each(entries)("renders a source-credited detail page and withholds unverified SSR art for $sourceTitle", entry => {
    const html = renderDetail(entry);
    const distinctSourceCards =
      new Set(entry.main.map(card => card.name)).size +
      new Set(entry.sideboard.map(card => card.name)).size;
    expect(html).toContain(escapeHtml(entry.sourceTitle));
    expect(html).toContain(escapeHtml(entry.sourceCredit));
    expect(html).toContain(escapeHtml(entry.formatStatus));
    expect(html).toContain(escapeHtml(entry.strategySummary));
    expect(html).toContain("60-card constructed list");
    expect(html).toContain("Non-Commander");
    expect(html).toContain("Categories");
    expect(html).toContain("Show exact saved-order list");
    expect(html).not.toContain("Exact saved-order list · Main deck");
    expect(html).toContain("Card art is shown only when Scryfall provides a verified artist byline; the artist appears beside each image.");
    expect(html).toContain("Wizards of the Coast Fan Content Policy");
    expect(html.match(/<img\\b/g) ?? []).toHaveLength(0);
    expect(distinctSourceCards).toBeGreaterThan(0);
    expect(html).not.toContain("api.scryfall.com/cards/named");
    expect(html).not.toContain("https://cards.scryfall.io/normal/");

    for (const card of [...entry.main, ...entry.sideboard]) {
      expect(html).toContain(escapeHtml(card.name));
    }
  });

  it("renders the complete source order only when the alternate view is selected", () => {
    const entry = entries[0];
    const html = renderToStaticMarkup(
      <Router ssrPath={`/battle-box/deckbox/${entry.id}`}>
        <DeckGalleryCardPresentation
          entry={entry}
          reading={getDeckGalleryRoleReading(entry.id)}
          view="saved-order"
        />
      </Router>
    );
    expect(html).toContain(`Main deck · ${entry.mainCopies} copies`);
    expect(html).toContain(`Sideboard · ${entry.sideboardCopies} copies`);
    expect(html).not.toContain("data-gallery-card-view=");
    if (entry.main.length > 1) {
      expect(html.indexOf(escapeHtml(entry.main[0].name))).toBeLessThan(
        html.indexOf(escapeHtml(entry.main[entry.main.length - 1].name))
      );
    }
  });

  it("shows each source title as a distinct Battle Box tile and uses the nested anonymous route", () => {
    const html = renderToStaticMarkup(
      <Router ssrPath="/battle-box">
        <DeckboxBattleBoxTiles entries={entries} />
      </Router>
    );
    expect(html).not.toContain("api.scryfall.com/cards/named");
    expect(html).toContain("https://cards.scryfall.io/normal/");
    expect(html).toContain("Deckbox 60-card Battle Box references");
    expect(html).toContain(`${entries.length} saved lists`);
    for (const entry of entries) {
      expect(html).toContain(escapeHtml(entry.sourceTitle));
      expect(html).toContain(`/battle-box/deckbox/${entry.id}`);
    }
    const appSource = readFileSync(resolve(process.cwd(), "client/src/App.tsx"), "utf8");
    expect(appSource).toContain('path="/battle-box/deckbox/:deckId"');
  });
});
