import type { MakeItHumPick } from "@/lib/makesItHum";

type CuratedDeck = {
  slug?: string;
  why?: string;
};
type CuratedCard = {
  name?: string;
  role?: string;
  decks?: CuratedDeck[];
};
type CuratedData = { cards?: CuratedCard[] };

/** Read only authored notes for the requested public deck; never surface audit placeholders. */
export function curatedMakesItHumPicks(data: CuratedData, deckId: string): MakeItHumPick[] {
  if (!Array.isArray(data.cards) || !deckId) return [];
  const result: MakeItHumPick[] = [];
  for (const card of data.cards) {
    if (!card.name || !Array.isArray(card.decks)) continue;
    const use = card.decks.find((deck) => deck.slug === deckId);
    const reason = use?.why?.trim();
    if (!reason || /core synergy piece in the main decklist|\[placeholder|needs (?:custom|synergy)|not yet populated/i.test(reason)) continue;
    result.push({ card: card.name, role: card.role, reason });
  }
  return result;
}

let cachedData: Promise<CuratedData> | undefined;
export async function loadCuratedMakesItHumPicks(deckId: string): Promise<MakeItHumPick[]> {
  if (!cachedData) {
    cachedData = fetch("/data/makes-it-hum-curated.json")
      .then((response) => {
        if (!response.ok) throw new Error("Curated engine notes unavailable");
        return response.json() as Promise<CuratedData>;
      })
      .catch((error) => {
        cachedData = undefined;
        throw error;
      });
  }
  return curatedMakesItHumPicks(await cachedData, deckId);
}
