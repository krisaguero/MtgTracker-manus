import type { ScryfallCard } from "@/hooks/useSetDetail";
import {
  evidenceForCard,
  type DeckEntryLike,
  type EvidenceKind,
} from "@/lib/preconStrategyEvidence";

export type PublicDeckEntry = DeckEntryLike;
export type PublicPreconEntry = PublicDeckEntry;

export interface PreconEnginePick {
  card: string;
  role: string;
  reason: string;
  kind: EvidenceKind;
}

export interface PreconFunctionalityPick {
  card: string;
  role: string;
  reason: string;
  kind: EvidenceKind;
}

export interface PreconFunctionalityGroup {
  kind: EvidenceKind;
  label: string;
  cards: PreconFunctionalityPick[];
}

export interface PreconCardHighlight {
  engine?: PreconEnginePick;
  functionality: PreconFunctionalityPick[];
}

export interface PreconMakesItHumProfile {
  enginePicks: PreconEnginePick[];
  functionalityGroups: PreconFunctionalityGroup[];
  cardHighlights: Map<string, PreconCardHighlight>;
  engineBasis: string;
}

const ENGINE_KINDS = new Set<EvidenceKind>([
  "energy",
  "radiation",
  "counters",
  "artifacts",
  "tokens",
  "sacrifice",
  "graveyard",
  "life",
  "attachments",
  "kindred",
  "spells",
  "lands",
]);

const FUNCTIONALITY_KINDS: EvidenceKind[] = [
  "ramp",
  "card advantage",
  "removal",
  "protection",
];

const cardKey = (value: string) =>
  value
    .normalize("NFKC")
    .replace(/[’‘]/g, "'")
    .replace(/[–—]/g, "-")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase();

const uniqueByName = <T extends { card: ScryfallCard }>(entries: T[]) => {
  const seen = new Set<string>();
  return entries.filter(entry => {
    const key = cardKey(entry.card.name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

/**
 * Finds only links supported by public decklists and Oracle text. Engine picks
 * share a non-generic mechanic with a commander, or appear in a repeated
 * main-deck mechanic package. Utility roles are surfaced separately and are not
 * treated as evidence of a combo or power ranking.
 */
export function buildPublicDeckMakesItHumProfile(
  commanderEntries: PublicDeckEntry[],
  deckEntries: PublicDeckEntry[]
): PreconMakesItHumProfile {
  const commanders = uniqueByName(commanderEntries);
  const mainCards = uniqueByName(deckEntries);
  const commanderNames = commanders.map(entry => entry.card.name);
  const commanderKinds = new Set(
    commanders.flatMap(entry =>
      evidenceForCard(entry.card)
        .filter(evidence => ENGINE_KINDS.has(evidence.kind))
        .map(evidence => evidence.kind)
    )
  );

  const evidenceByCard = mainCards.map(entry => ({
    entry,
    evidence: evidenceForCard(entry.card),
  }));
  const themeCounts = new Map<EvidenceKind, number>();
  for (const { evidence } of evidenceByCard) {
    for (const kind of Array.from(new Set(
      evidence.map(signal => signal.kind).filter(kind => ENGINE_KINDS.has(kind))
    ))) {
      themeCounts.set(kind, (themeCounts.get(kind) ?? 0) + 1);
    }
  }

  const candidateKinds = Array.from(themeCounts.keys())
    .filter(kind => commanderKinds.has(kind) || (themeCounts.get(kind) ?? 0) >= 2)
    .sort((left, right) => {
      const commanderSignal = Number(commanderKinds.has(right)) - Number(commanderKinds.has(left));
      return commanderSignal || (themeCounts.get(right) ?? 0) - (themeCounts.get(left) ?? 0) || left.localeCompare(right);
    });

  const enginePicks: PreconEnginePick[] = [];
  const engineNames = new Set<string>();
  for (const kind of candidateKinds) {
    for (const { entry, evidence } of evidenceByCard) {
      const signal = evidence.find(item => item.kind === kind);
      const nameKey = cardKey(entry.card.name);
      if (!signal || engineNames.has(nameKey)) continue;
      const sharedWithCommander = commanderKinds.has(kind) && commanderNames.length > 0;
      const reason = sharedWithCommander
        ? `Shares explicit ${signal.label.toLowerCase()} Oracle-text evidence with ${commanderNames.join(" and ")}. ${signal.role}`
        : `Part of a repeated ${signal.label.toLowerCase()} signal in the public main-deck list. ${signal.role}`;
      enginePicks.push({
        card: entry.card.name,
        role: signal.label,
        reason,
        kind,
      });
      engineNames.add(nameKey);
      if (enginePicks.length >= 6) break;
    }
    if (enginePicks.length >= 6) break;
  }

  const functionalityGroups = FUNCTIONALITY_KINDS.flatMap(kind => {
    const cards = evidenceByCard.flatMap(({ entry, evidence }) => {
      const signal = evidence.find(item => item.kind === kind);
      return signal
        ? [{
            card: entry.card.name,
            role: signal.label,
            reason: signal.role,
            kind,
          }]
        : [];
    });
    return cards.length ? [{ kind, label: cards[0].role, cards }] : [];
  });

  const cardHighlights = new Map<string, PreconCardHighlight>();
  for (const pick of enginePicks) {
    const key = cardKey(pick.card);
    const current = cardHighlights.get(key) ?? { functionality: [] };
    current.engine = pick;
    cardHighlights.set(key, current);
  }
  for (const group of functionalityGroups) {
    for (const pick of group.cards) {
      const key = cardKey(pick.card);
      const current = cardHighlights.get(key) ?? { functionality: [] };
      current.functionality.push(pick);
      cardHighlights.set(key, current);
    }
  }

  return {
    enginePicks,
    functionalityGroups,
    cardHighlights,
    engineBasis: commanderKinds.size
      ? "Engine picks share a supported Oracle-text mechanic with a commander; where the commander has no matching signal, repeated main-deck text signals are used. Shared text is not a combo claim."
      : "No matching supported commander signal was found. Engine picks require the same explicit mechanic on at least two distinct main-deck cards; shared text is not a combo claim.",
  };
}

export const buildPreconMakesItHumProfile = buildPublicDeckMakesItHumProfile;

export function publicPreconCardEntry(
  card: Pick<ScryfallCard, "name" | "type_line" | "oracle_text" | "card_faces" | "id" | "set" | "collector_number" | "colors" | "color_identity" | "rarity" | "released_at" | "layout" | "prices">,
  quantity = 1
): PublicPreconEntry {
  return { card: card as ScryfallCard, quantity };
}

export function normalizePreconCardName(value: string): string {
  return cardKey(value);
}
