export type MakeItHumPick = {
  card: string;
  reason: string;
  role?: string;
};

export const CURATED_MAKES_IT_HUM: Record<string, MakeItHumPick[]> = {
  "borg-cube-zero-dollar-collective": [
    {
      card: "Kambal, Profiteering Mayor",
      role: "Token Payoff",
      reason:
        "Mirrors opponents' token creation and drains the table whenever tokens enter under your control.",
    },
    {
      card: "Marionette Apprentice",
      role: "Drain Engine",
      reason:
        "Punishes every artifact or creature leaving your board with reliable life drain while bringing a Servo body.",
    },
    {
      card: "Mirkwood Bats",
      role: "Token Drain",
      reason:
        "Triggers life loss on both creating and sacrificing tokens, doubling the damage output of every treasure or creature loop.",
    },
    {
      card: "Nadier's Nightblade",
      role: "Aristocrats Payoff",
      reason:
        "Turns every sacrificed or dying token into a table-wide drain to close out stalled boards.",
    },
  ],
};

const BASIC_LANDS = new Set([
  "plains",
  "island",
  "swamp",
  "mountain",
  "forest",
  "wastes",
  "snow-covered plains",
  "snow-covered island",
  "snow-covered swamp",
  "snow-covered mountain",
  "snow-covered forest",
]);

function isBasicLand(name: string): boolean {
  return BASIC_LANDS.has(name.trim().toLowerCase());
}

const SYNERGY_CATEGORY_RE =
  /engines?|payoffs?|wincons?|synergy|sacrifice|tokens?|artifacts?|enchantments?|spells?|graveyard/i;
const GENERIC_MANA_LAND_RE = /\b(lands?|mana|ramp|fixing)\b/i;

export function resolveMakesItHum(input: {
  deckId?: string;
  engines?: MakeItHumPick[];
  roleReading?: {
    main?: Array<{
      id: string;
      title: string;
      description?: string;
      cards: Array<{ name: string; quantity?: number }>;
    }>;
  } | null;
  cards?: Array<{ name: string; quantity?: number }>;
}): MakeItHumPick[] {
  if (input.engines && input.engines.length > 0) {
    return input.engines;
  }

  if (input.deckId && CURATED_MAKES_IT_HUM[input.deckId]) {
    return CURATED_MAKES_IT_HUM[input.deckId];
  }

  const mainCategories = input.roleReading?.main;
  if (mainCategories && mainCategories.length > 0) {
    const synergyCats = mainCategories.filter(
      (cat) =>
        (SYNERGY_CATEGORY_RE.test(cat.id) ||
          SYNERGY_CATEGORY_RE.test(cat.title)) &&
        !GENERIC_MANA_LAND_RE.test(cat.id) &&
        !GENERIC_MANA_LAND_RE.test(cat.title)
    );
    const otherNonManaCats = mainCategories.filter(
      (cat) =>
        !synergyCats.includes(cat) &&
        !GENERIC_MANA_LAND_RE.test(cat.id) &&
        !GENERIC_MANA_LAND_RE.test(cat.title)
    );
    const orderedNonMana = [...synergyCats, ...otherNonManaCats];
    const categoriesToScan =
      orderedNonMana.length > 0 ? orderedNonMana : mainCategories;

    const picks: MakeItHumPick[] = [];
    const seen = new Set<string>();

    for (const cat of categoriesToScan) {
      for (const c of cat.cards ?? []) {
        if (!c.name || isBasicLand(c.name)) continue;
        const key = c.name.trim().toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        picks.push({
          card: c.name,
          role: cat.title,
          reason: cat.description
            ? `${cat.title}: ${cat.description}`
            : `Core ${cat.title.toLowerCase()} piece that drives the deck's main plan.`,
        });
        if (picks.length >= 4) {
          return picks;
        }
      }
    }

    if (picks.length > 0) {
      return picks;
    }
  }

  if (input.cards && input.cards.length > 0) {
    const picks: MakeItHumPick[] = [];
    const seen = new Set<string>();
    for (const c of input.cards) {
      if (!c.name || isBasicLand(c.name)) continue;
      const key = c.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      picks.push({
        card: c.name,
        reason: "Core synergy piece in the main decklist.",
      });
      if (picks.length >= 3) {
        return picks;
      }
    }
    return picks;
  }

  return [];
}

export function getMakesItHumMap(
  picks: MakeItHumPick[]
): Map<string, MakeItHumPick> {
  const map = new Map<string, MakeItHumPick>();
  for (const pick of picks) {
    map.set(pick.card.trim().toLowerCase(), pick);
  }
  return map;
}
