import type { HydratedCard, ParsedDeckProfile } from './types';

export interface CustomCardMetadata {
  name: string;
  set: string;
  set_name: string;
  decklists: string[];
  source: string;
}

const KNOWN_RAMP_TERMS = [
  'sol ring',
  'arcane signet',
  'signet',
  'talisman',
  'cultivate',
  'kodama',
  'rampant growth',
  'llanowar',
  'elvish mystic',
  'birds of paradise',
  'mind stone',
  'fellwar stone',
  'commander\'s sphere',
  'darksteel ingot',
  'chromatics',
  'escapepod',
  'escape pod',
  'holocron',
  'wayfarer',
  'reactor',
  'conduit',
];

const KNOWN_REMOVAL_TERMS = [
  'swords to plowshares',
  'path to exile',
  'counterspell',
  'terminate',
  'murder',
  'doom blade',
  'beast within',
  'generous gift',
  'chaos warp',
  'force push',
  'jedi mind trick',
  'force choke',
  'photon torpedo',
  'assimilate',
  'bounty',
  'destroy',
  'exile',
  'bolt',
  'shock',
  'abrade',
];

const KNOWN_WIPE_TERMS = [
  'wrath of god',
  'damnation',
  'blasphemous act',
  'farewell',
  'cyclonic rift',
  'toxic deluge',
  'orbital bombardment',
  'order 66',
  'day of judgment',
];

const KNOWN_EQUIPMENT_TERMS = [
  'sword of',
  'swiftfoot boots',
  'lightning greaves',
  'lightsaber',
  'blaster',
  'armor',
  'helm',
  'shield',
  'plate',
  'cloak',
];

const KNOWN_ENGINE_TERMS = [
  'sol ring',
  'paradox engine',
  'rhystic study',
  'smothering tithe',
  'borg cube',
  'death star',
  'uss enterprise',
  'millennium falcon',
  'atraxa',
  'teferi',
  'arahbo',
  'sydri',
  'luke skywalker',
  'darth vader',
  'yoda',
  'emperor palpatine',
  'captain picard',
];

const LAND_NAMES = new Set([
  'plains',
  'island',
  'swamp',
  'mountain',
  'forest',
  'wastes',
  'command tower',
  'evolving wilds',
  'terramorphic expanse',
  'exotic orchard',
  'path of ancestry',
]);

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function sanitizeCardName(rawLine: string): {
  quantity: number;
  name: string;
  isCommanderTag: boolean;
} | null {
  const trimmed = rawLine.trim();
  if (
    !trimmed ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('#') ||
    /^(deck|sideboard|maybeboard|companion|about)$/i.test(trimmed)
  ) {
    return null;
  }

  let isCommanderTag = false;
  let working = trimmed;
  if (/^(commander:|sb:|\[commander\])/i.test(working)) {
    isCommanderTag = /^commander:|\[commander\]/i.test(working);
    working = working.replace(/^(commander:|sb:|\[commander\])\s*/i, '').trim();
  }

  const match = working.match(/^(\d+)\s*[xX]?\s+(.+)$/);
  let quantity = 1;
  let name = working;
  if (match) {
    quantity = Math.max(1, Math.min(99, parseInt(match[1], 10)));
    name = match[2].trim();
  }

  // Strip Arena/Moxfield/MTGO set codes & foil tags: "(BRO) 124", "[DMU:312]", "*Foil*", "#120"
  name = name
    .replace(/\s*\*[^*]+\*\s*/g, ' ')
    .replace(/\s*\([A-Za-z0-9]{2,6}\)\s*\d*[A-Za-z]?\s*$/g, '')
    .replace(/\s*\[[A-Za-z0-9:_-]+\]\s*/g, ' ')
    .replace(/\s*#\d+\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!name) return null;
  return { quantity, name, isCommanderTag };
}

export function hydrateCardHeuristically(
  name: string,
  opts: { isCommander?: boolean; customSet?: CustomCardMetadata } = {}
): HydratedCard {
  const lower = name.toLowerCase();
  const h = hashString(lower);
  const isLand =
    LAND_NAMES.has(lower) ||
    /\b(enclave|temple|citadel|sanctuary|outpost|starbase|cantina|spaceport|bridge|gate|shrine|foundry|tomb|archive|station|base|spire|moor|marsh|grove|hollow)\b/.test(
      lower
    );
  const isRamp = !isLand && KNOWN_RAMP_TERMS.some((t) => lower.includes(t));
  const isBoardWipe = !isLand && KNOWN_WIPE_TERMS.some((t) => lower.includes(t));
  const isRemoval = !isLand && !isBoardWipe && KNOWN_REMOVAL_TERMS.some((t) => lower.includes(t));
  const isEquipment = !isLand && KNOWN_EQUIPMENT_TERMS.some((t) => lower.includes(t));
  const isCommander = Boolean(opts.isCommander);

  const isCreature =
    isCommander ||
    (!isLand &&
      !isRamp &&
      !isRemoval &&
      !isBoardWipe &&
      !isEquipment &&
      (h % 10 < 6 ||
        /\b(knight|trooper|jedi|sith|droid|captain|admiral|walker|borg|drone|fleet|cruiser|hunter|assassin|master|padawan|rebel|clone|dragon|angel|beast|leonin)\b/.test(
          lower
        )));

  const mv = isLand
    ? 0
    : isCommander
      ? 3 + (h % 3)
      : isRamp
        ? 1 + (h % 2)
        : isBoardWipe
          ? 4 + (h % 2)
          : isRemoval
            ? 1 + (h % 3)
            : 2 + (h % 4);

  const power = isCreature ? Math.max(1, mv + (isCommander ? 1 : h % 2)) : 0;
  const toughness = isCreature ? Math.max(1, mv + ((h >> 3) % 2)) : 0;
  const makesItHum =
    isCommander || KNOWN_ENGINE_TERMS.some((t) => lower.includes(t));

  const threatWeight = isCommander
    ? 9
    : makesItHum
      ? 8
      : isBoardWipe
        ? 8
        : isCreature
          ? Math.min(9, 3 + Math.floor(power / 2) + (mv >= 5 ? 2 : 0))
          : isEquipment
            ? 6
            : isRamp
              ? 5
              : 4;

  const keywords: string[] = [];
  if (isCreature && (h % 5 === 0 || /falcon|starfighter|wing|shuttle|drone|angel|dragon/.test(lower))) {
    keywords.push('Flying');
  }
  if (isCreature && (h % 7 === 0 || /walker|behemoth|herd|rampage/.test(lower))) {
    keywords.push('Trample');
  }

  return {
    name,
    mana_value: mv,
    cmc: mv,
    colors: [],
    type_line: isLand
      ? 'Land'
      : isCommander
        ? 'Legendary Creature — Commander'
        : isCreature
          ? 'Creature'
          : isEquipment
            ? 'Artifact — Equipment'
            : isRamp
              ? 'Artifact'
              : 'Instant / Sorcery',
    is_land: isLand,
    is_creature: isCreature,
    is_removal: isRemoval,
    is_board_wipe: isBoardWipe,
    is_ramp: isRamp,
    is_equipment: isEquipment,
    is_commander: isCommander,
    power,
    toughness,
    keywords,
    oracle_text: opts.customSet
      ? `Custom set card (${opts.customSet.set_name}).`
      : '',
    makes_it_hum: makesItHum,
    threat_weight: threatWeight,
    set_code: opts.customSet?.set,
  };
}

export function parseClientDecklist(
  deckName: string,
  rawText: string,
  customCardsByLowerName: Map<string, CustomCardMetadata> = new Map()
): ParsedDeckProfile {
  const lines = rawText.split(/\r?\n/);
  const cards: HydratedCard[] = [];
  let commanderName = '';
  let customSetCount = 0;
  let inCommanderSection = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^\/\/\s*COMMANDER/i.test(trimmed) || /^Commander:?$/i.test(trimmed)) {
      inCommanderSection = true;
      continue;
    }
    if (/^\/\/\s*/.test(trimmed)) {
      inCommanderSection = false;
      continue;
    }

    const parsed = sanitizeCardName(line);
    if (!parsed) continue;

    const customMeta = customCardsByLowerName.get(parsed.name.toLowerCase());
    if (customMeta) {
      customSetCount += parsed.quantity;
    }

    const isCommander = (inCommanderSection || parsed.isCommanderTag) && !commanderName;
    if (isCommander) {
      commanderName = parsed.name;
    }

    for (let i = 0; i < parsed.quantity; i++) {
      cards.push(
        hydrateCardHeuristically(parsed.name, {
          isCommander: isCommander && i === 0,
          customSet: customMeta,
        })
      );
    }
  }

  if (!commanderName) {
    const firstNonLand = cards.find((c) => !c.is_land);
    if (firstNonLand) {
      firstNonLand.is_commander = true;
      firstNonLand.makes_it_hum = true;
      firstNonLand.threat_weight = 9;
      commanderName = firstNonLand.name;
    } else {
      commanderName = deckName;
    }
  }

  return {
    name: deckName,
    commanderName,
    totalCount: cards.length,
    cards,
    customSetCount,
  };
}
