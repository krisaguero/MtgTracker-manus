import { PERIOD_BATTLE_BOXES } from "@/data/periodBattleBoxes";
import type { DeckGalleryEntry } from "@/lib/deckGallery";
import { getDeckGalleryRoleReading } from "@/lib/deckGalleryRoles";
import { cardsNamedInEngineNote, CURATED_MAKES_IT_HUM, resolveMakesItHum, type MakeItHumPick } from "@/lib/makesItHum";
import { retroBattleBoxDecks } from "@/lib/retroBattleBox";

export type MakesItHumRecord = MakeItHumPick & {
  deckId: string;
  deckTitle: string;
  deckFormat: string;
  sourceLabel: string;
  deckHref: string;
  deckStatus?: string;
  colors?: string[];
};

export type MakesItHumCardGroup = {
  card: string;
  records: MakesItHumRecord[];
};

function cardKey(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[’‘]/g, "'")
    .replace(/[–—]/g, "-")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase();
}

function hasSpecificReason(reason: string): boolean {
  return Boolean(reason.trim()) &&
    reason !== "Core synergy piece in the main decklist." &&
    !/^Core .* drives the deck's main plan\.$/i.test(reason.trim());
}

function addRecord(
  records: MakesItHumRecord[],
  seen: Set<string>,
  record: MakesItHumRecord,
  sourceCardNames: Set<string>
): void {
  const key = cardKey(record.card);
  if (!key || !sourceCardNames.has(key) || !hasSpecificReason(record.reason)) return;
  // Some public deck IDs appear in both static Battle Box and archive data; keep one pairing.
  const uniqueKey = `${record.deckId}|${key}`;
  if (seen.has(uniqueKey)) return;
  seen.add(uniqueKey);
  records.push(record);
}

/**
 * Builds the shared engine-card index from public decklists and editorial engine notes.
 * It intentionally never reads localStorage, inventory providers, scans, or shelf-derived decks.
 */
export function buildMakesItHumRecords(
  publicDeckEntries: DeckGalleryEntry[] = []
): MakesItHumRecord[] {
  const records: MakesItHumRecord[] = [];
  const seen = new Set<string>();

  for (const deck of retroBattleBoxDecks) {
    const mainCards = deck.groups.flatMap((group) => group.cards);
    const sourceCardNames = new Set(mainCards.map((card) => cardKey(card.name)));
    for (const pick of deck.engines ?? []) {
      addRecord(records, seen, {
        ...pick,
        deckId: deck.id,
        deckTitle: deck.name,
        deckFormat: "60-card Battle Box",
        sourceLabel: "Retro Core Battle Box",
        deckHref: `/battle-box/${encodeURIComponent(deck.id)}`,
        colors: deck.colors,
      }, sourceCardNames);
    }
  }

  for (const box of PERIOD_BATTLE_BOXES) {
    for (const deck of box.decks) {
      const spells = deck.cards.filter((card) => card.role === "spell");
      const sourceCardNames = new Set(deck.cards.map((card) => cardKey(card.name)));
      for (const card of cardsNamedInEngineNote(deck.rpgSupercharge, spells)) {
        addRecord(records, seen, {
          card: card.name,
          role: "RPG engine card",
          reason: deck.rpgSupercharge,
          deckId: deck.id,
          deckTitle: deck.name,
          deckFormat: "60-card Period Battle Box",
          sourceLabel: box.title,
          deckHref: `/battle-box/${encodeURIComponent(deck.id)}`,
          colors: deck.colors,
        }, sourceCardNames);
      }
    }
  }

  for (const entry of publicDeckEntries) {
    if (!Array.isArray(entry.main) || entry.main.length === 0) continue;
    const roleReading = getDeckGalleryRoleReading(entry.id);
    const curated = CURATED_MAKES_IT_HUM[entry.id];
    // Only publish explained picks: a curated engine note or a public role/category reading.
    if (!curated?.length && !roleReading?.main?.length) continue;
    const sourceCardNames = new Set(entry.main.map((card) => cardKey(card.name)));
    const picks = resolveMakesItHum({
      deckId: entry.id,
      roleReading,
      cards: entry.main,
    });
    for (const pick of picks) {
      addRecord(records, seen, {
        ...pick,
        deckId: entry.id,
        deckTitle: entry.title,
        deckFormat: entry.savedFormat || entry.format || "Deck Gallery",
        sourceLabel: "Public Deck Gallery",
        deckHref: `/deck-gallery/${encodeURIComponent(entry.id)}`,
        deckStatus: entry.displayStatus || undefined,
        colors: entry.colors,
      }, sourceCardNames);
    }
  }

  return records.sort((a, b) =>
    a.card.localeCompare(b.card) || a.deckTitle.localeCompare(b.deckTitle)
  );
}

export function groupMakesItHumByCard(
  records: MakesItHumRecord[]
): MakesItHumCardGroup[] {
  const groups = new Map<string, MakesItHumCardGroup>();
  for (const record of records) {
    const key = cardKey(record.card);
    const group = groups.get(key);
    if (group) group.records.push(record);
    else groups.set(key, { card: record.card, records: [record] });
  }
  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      records: [...group.records].sort((a, b) => a.deckTitle.localeCompare(b.deckTitle)),
    }))
    .sort((a, b) => b.records.length - a.records.length || a.card.localeCompare(b.card));
}

export function makesItHumForCard(
  records: MakesItHumRecord[],
  cardName: string
): MakesItHumRecord[] {
  const key = cardKey(cardName);
  if (!key) return [];
  return records
    .filter((record) => cardKey(record.card) === key)
    .sort((a, b) => a.deckTitle.localeCompare(b.deckTitle));
}
