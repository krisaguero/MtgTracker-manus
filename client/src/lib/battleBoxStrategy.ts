import strategyJson from "@/data/battleBoxStrategy.json";
import referenceJson from "@/data/battleBoxCardReference.json";
import { retroBattleBoxDecks, type RetroBattleBoxDeck } from "./retroBattleBox";

export type BattleBoxReference = {
  id: string;
  name: string;
  oracle_text?: string;
  type_line: string;
  scryfall_uri: string;
  set: string;
  collector_number: string;
  image_uris?: { normal?: string; small?: string };
  card_faces?: Array<{
    name: string;
    oracle_text?: string;
    image_uris?: { normal?: string };
  }>;
};
export type BattleBoxPackage = {
  id: string;
  title: string;
  intro: string;
  cards: Array<{ name: string; role: string }>;
};
export type BattleBoxStrategy = { plan: string; packages: BattleBoxPackage[] };
const strategies = strategyJson as Record<string, BattleBoxStrategy>;
export const battleBoxReferences = referenceJson as Record<
  string,
  BattleBoxReference
>;
export { battleBoxDeckPath } from "./battleBoxPaths";
export const findBattleBoxDeck = (id: string) =>
  retroBattleBoxDecks.find(deck => deck.id === id);
export const battleBoxStrategy = (deck: RetroBattleBoxDeck): BattleBoxStrategy =>
  strategies[deck.id] ?? {
    plan: deck.summary,
    packages: deck.groups.map((group, index) => ({
      id: `source-${index + 1}`,
      title: group.label,
      intro: `Source group preserved as supplied: ${group.expected} copies. This is a visual grouping, not a rules or legality claim.`,
      cards: group.cards.map(card => ({
        name: card.name,
        role: `${card.quantity} ${card.quantity === 1 ? "copy" : "copies"} in the supplied 60-card list.`,
      })),
    })),
  };
export function battleBoxPackageRows(
  deck: RetroBattleBoxDeck,
  group: BattleBoxPackage
) {
  // Public Battle Box tiles show one clean row per card name. Split source lines
  // such as a real copy plus a [PROXY] copy are merged into a single total.
  const merged = new Map<string, {
    name: string;
    quantity: number;
    proxy?: boolean;
    sourceGroup: string;
    sourceKey: string;
    role?: string;
  }>();
  deck.groups.forEach((sourceGroup, groupIndex) => {
    sourceGroup.cards.forEach((card, cardIndex) => {
      if (!group.cards.some(entry => entry.name === card.name)) return;
      const key = card.name.trim().toLowerCase();
      const existing = merged.get(key);
      if (existing) {
        existing.quantity += card.quantity;
      } else {
        merged.set(key, {
          ...card,
          proxy: false,
          sourceGroup: sourceGroup.label,
          sourceKey: `${groupIndex}-${cardIndex}`,
          role: group.cards.find(entry => entry.name === card.name)?.role,
        });
      }
    });
  });
  return Array.from(merged.values());
}
export function battleBoxOracleText(reference: BattleBoxReference | undefined) {
  return (
    reference?.oracle_text ??
    reference?.card_faces
      ?.map(face => `${face.name}\n${face.oracle_text ?? ""}`)
      .join("\n\n") ??
    ""
  );
}
