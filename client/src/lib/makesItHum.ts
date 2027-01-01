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
"precon-swerve-part-1-atraxa-eclipsed-perfection": [
  { card: "Midnight Banshee", role: "Wither Sweeper", reason: "Places -1/-1 counters on all nonblack creatures each upkeep, fueling proliferate and attrition." },
{ card: "Necroskitter", role: "Counter Theft", reason: "Steals opposing creatures that die with -1/-1 counters on them, turning removal into board presence." },
{ card: "Puppeteer Clique", role: "Graveyard Recursion", reason: "Reanimates opposing threats with haste and returns via persist when paired with counter manipulation." },
{ card: "Contagion Engine", role: "Proliferate Engine", reason: "Spreads -1/-1 counters across an opponent's board and double-proliferates every turn." },
],
"precon-swerve-part-2-breya-warp-drive-superiority": [
  { card: "Parhelion II", role: "Vehicle Finisher", reason: "Crews into a massive flying threat that generates attacking Angel tokens every combat." },
{ card: "Shorikai, Genesis Engine", role: "Draw & Token Engine", reason: "Draws two cards and creates Pilot tokens every turn while dodging creature sweepers." },
{ card: "Displacer Kitten", role: "Blink Engine", reason: "Flickers artifacts and creatures whenever you cast noncreature spells for repeated ETB value." },
{ card: "Cyberdrive Awakener", role: "Artifact Overrun", reason: "Turns your entire board of noncreature artifacts into flying 4/4s for an explosive finish." },
],
"precon-swerve-part-3-osgir-scrapyard-relics-redshift": [
  { card: "Cursed Mirror", role: "Clone & Ramp", reason: "Taps for red mana and enters as a hasty copy of the best creature on the battlefield." },
{ card: "Daretti, Scrap Savant", role: "Artifact Recursion", reason: "Filters your hand into the graveyard and welds small tokens into high-impact artifacts." },
{ card: "Goblin Welder", role: "Graveyard Cheat", reason: "Swaps cheap artifact tokens for powerhouse threats in your graveyard at instant speed." },
{ card: "Alibou, Ancient Witness", role: "Combat Payoff", reason: "Turns tapped artifact creatures into direct damage and deep scry triggers every combat." },
],
"precon-swerve-part-4-marath-brawlternative-frontier": [
  { card: "Hardened Scales", role: "Counter Amplifier", reason: "Adds an extra +1/+1 counter to every counter placement, supercharging Marath's activations." },
{ card: "Basilisk Collar", role: "Deathtouch Ping", reason: "Gives Marath deathtouch and lifelink so every 1-damage ping removes any creature on sight." },
{ card: "Conclave Mentor", role: "Counter Multiplier", reason: "Boosts +1/+1 counter generation on your creatures while padding your life total." },
{ card: "Bloom Tender", role: "Mana Accelerator", reason: "Taps for three mana with Marath on board, funding huge X-spells and repeated activations." },
],
"precon-swerve-part-5-nahiri-forged-in-stone": [
  { card: "Puresteel Paladin", role: "Draw & Free Equip", reason: "Draws a card on every equipment ETB and makes all equip costs free once metalcraft is active." },
{ card: "Stoneforge Mystic", role: "Equipment Tutor", reason: "Finds the exact sword or hammer needed and cheats it onto the battlefield at instant speed." },
{ card: "Hammer of Nazahn", role: "Free Equip & Indestructible", reason: "Auto-attaches incoming equipment and protects your primary threat from destruction." },
{ card: "Sword of Feast and Famine", role: "Mana & Disruption", reason: "Protects your attacker, strips an opponent's hand, and untaps all your lands on combat damage." },
],
"precon-swerve-part-5-ob-nixilis-sworn-to-darkness": [
  { card: "K'rrik, Son of Yawgmoth", role: "Life-as-Mana", reason: "Lets you pay black mana costs with life, enabling explosive turns and rapid board development." },
{ card: "Bolas's Citadel", role: "Topdeck Engine", reason: "Casts spells directly off the top of your library using life and threatens a massive drain finish." },
{ card: "Smallpox", role: "Symmetrical Attrition", reason: "Strips resources from every player early while feeding your graveyard and sacrifice synergies." },
{ card: "Gray Merchant of Asphodel", role: "Devotion Finisher", reason: "Drains the entire table based on your black devotion to stabilize your life total and close the game." },
],
"to-build-ghalta-primal-hunger-stompy": [
{"card": "Up the Beanstalk", "role": "Cost-Reduction Draw", "reason": "Triggers off Ghalta's 12 mana value even when you cast it for GG, turning every threat into a cantrip."},
{"card": "Garruk's Uprising", "role": "Trample & Card Flow", "reason": "Grants trample to your entire stompy curve and draws a card whenever a 4+ power creature enters."},
{"card": "Unnatural Growth", "role": "Combat Doubler", "reason": "Doubles power and toughness every combat step so even mid-curve beasts threaten lethal trample."},
{"card": "Thunderous Debut", "role": "Bargain Finisher", "reason": "Digs deep for two massive threats and puts them straight onto the battlefield to close out stalled games."}
],
"to-build-eowyn-shieldmaiden-rohan": [
{"card": "Théoden, King of Rohan", "role": "Double-Strike Enabler", "reason": "Grants double strike to an attacking Human on every Human ETB, turning Éowyn's tokens into lethal bursts."},
{"card": "Shared Animosity", "role": "Tribal Overrun", "reason": "Scales every attacking Human's power by the number of other Humans swinging alongside it."},
{"card": "Monastery Mentor", "role": "Token Multiplier", "reason": "Converts every cantrip and removal spell into prowess Monk tokens that keep the pressure rolling."},
{"card": "War Room", "role": "Card Draw Land", "reason": "Provides repeatable late-game card draw from your land slot whenever your hand runs low."}
],
"to-build-sidar-jabari-esper-knights": [
{"card": "Sidar Jabari of Zhalfir", "role": "Eminence Loot & Reanimate", "reason": "Loots for free from the command zone on every Knight attack and reanimates Knights on combat damage."},
{"card": "Twilight Prophet", "role": "Ascend Drain Engine", "reason": "Turns City's Blessing into an extra card and table-wide life drain every upkeep."},
{"card": "Paladin Danse, Steel Maverick", "role": "Board Protection", "reason": "Shields your Knight board against sweepers with indestructible counters and recursion."},
{"card": "Knights of Dol Amroth", "role": "Loot Scaling", "reason": "Grows permanently every time Sidar Jabari's Eminence trigger draws a card."}
],
"precon-swerve-most-wanted-juri-treasures": [
{"card": "Juri, Master of the Revue", "role": "Sacrifice Fling Engine", "reason": "Grows whenever you crack a Treasure or sacrifice a Goblin, then deals its power to any target on death."},
{"card": "Experimental Confectioner", "role": "Food-to-Rat Loop", "reason": "Converts Food sacrifices into fresh Rat bodies to keep your aristocrat triggers chaining."},
{"card": "Rundvelt Hordemaster", "role": "Goblin Impulse Draw", "reason": "Turns every dying Goblin into an exiled top-deck cast so your sacrifice engine never stalls."},
{"card": "Mayhem Devil", "role": "Treasure Punisher", "reason": "Turns every Treasure cracked at the table—yours or opponents'—into targeted 1-damage pings."}
],
"email550-mono-green-beanstalk-cascade": [
{"card": "Ghalta, Primal Hunger", "role": "Discounted Finisher", "reason": "Your creatures' total power reduces its cost; with 10 or more power, this 12/12 trampler costs {G}{G}."},
{"card": "Up the Beanstalk", "role": "5+ MV Draw Engine", "reason": "Draws on entry and when you cast Ghalta, Annoyed Altisaur, or Maelstrom Colossus; Ghalta's mana value stays 12 even if it costs less."},
{"card": "Garruk's Uprising", "role": "Trample & ETB Draw", "reason": "Gives your creatures trample and draws when a creature with power 4 or greater enters; it can also draw on entry if you already control one."},
{"card": "Unnatural Growth", "role": "Combat Multiplier", "reason": "Doubles your creatures' power and toughness at the beginning of each combat, making your tramplers more threatening."}
],
"email550-izzet-pirate-wizard-monarch": [
{"card": "Johann, Apprentice Sorcerer", "role": "Top-Deck Spell Engine", "reason": "Lets you look at your top card and cast an instant or sorcery from there once each turn, paying its costs and following timing rules."},
{"card": "Boarding Party", "role": "Haste Cascade", "reason": "Cascade can cast a lower-mana-value spell such as Fall from Favor for free; haste lets the Party attack immediately and potentially reclaim the crown."},
{"card": "Azure Fleet Admiral", "role": "Monarch Striker", "reason": "Makes you the monarch on entry and can't be blocked by the monarch's creatures, helping reclaim the crown from an opponent."},
{"card": "Fall from Favor", "role": "Monarch Removal", "reason": "Taps a creature and makes you the monarch; the creature won't untap during its controller's untap step unless that player is the monarch."}
],
"email550-colorless-anvil-golems": [
{"card": "Syr Ginger, the Meal Ender", "role": "Artifact Growth Engine", "reason": "Grows +1/+1 counters and scries every time an artifact hits your graveyard."},
{"card": "Semblance Anvil", "role": "2-Mana Cost Reducer", "reason": "Imprints an artifact to discount every Golem and artifact spell in your deck by 2 generic mana."},
{"card": "Lodestone Golem", "role": "Taxing Threat", "reason": "Pressures life totals as a 5/3 while taxing nonartifact spells across the table."},
{"card": "Golem Artisan", "role": "Mana-Sink Finisher", "reason": "Grants flying, trample, or haste to push lethal damage in stalled board states."}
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

function descriptionKey(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[’‘]/g, "'")
    .replace(/[–—]/g, "-")
    .trim()
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Find card names explicitly named in a public deck's engine description. */
export function cardsNamedInEngineNote<T extends { name: string }>(
  description: string,
  cards: T[]
): T[] {
  const note = descriptionKey(description);
  if (!note) return [];
  return cards.filter((card) => {
    const name = descriptionKey(card.name);
    return name.length > 2 && note.includes(name);
  });
}
