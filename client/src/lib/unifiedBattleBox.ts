import {
  retroBattleBoxDecks,
  type CommanderBridge,
  type RetroBattleBoxDeck,
  type RetroBattleBoxDeckWithBridge,
} from "@/lib/retroBattleBox";
import { battleBoxReferences } from "@/lib/battleBoxStrategy";
import { battleBoxDeckPath } from "@/lib/battleBoxPaths";
import {
  PERIOD_BATTLE_BOXES,
  type MtgColor,
  type RivalDeckLink,
} from "@/data/periodBattleBoxes";
import { cardsNamedInEngineNote } from "@/lib/makesItHum";
import { getDeckboxBattleBoxEntries } from "@/lib/deckboxBattleBox";
import deckboxMetadata from "@/data/deckboxBattleBoxMetadata.json";
import { type DeckGalleryEntry, type DeckGalleryPayload } from "@/lib/deckGallery";
import { loadGeneratedBattleBoxDecks } from "@/lib/battleBoxGenerator";
import { getDeckGalleryRoleReading } from "@/lib/deckGalleryRoles";import { getDeckGalleryCardImageUri } from "@/lib/deckGalleryImageUris";

export type BattleBoxSourceGroup =
  | "retro-core"
  | "period-box"
  | "deckbox-archive"
  | "generated-surplus"
  | "other-60";

export type PlaystyleFilter =
  | "Aggro"
  | "Control"
  | "Midrange/Ramp"
  | "Tribal"
  | "Jank/Type 4";

export const PLAYSTYLE_FILTERS: PlaystyleFilter[] = [
  "Aggro",
  "Control",
  "Midrange/Ramp",
  "Tribal",
  "Jank/Type 4",
];

export const COLOR_FILTERS: MtgColor[] = ["W", "U", "B", "R", "G"];

const RARE_SEASONING_OVERRIDES: Record<string, string> = {
  "email550-izzet-pirate-wizard-monarch":
    "Optional one-for-one swap: try 1 Ral, Storm Conduit in place of 1 Temporal Eddy. Ral pings an opponent or planeswalker whenever you cast or copy an instant or sorcery, and its -2 can copy a key spell. The supplied 60-card list stays unchanged unless you choose to make the swap.",
};

export interface UnifiedDeckCard {
  name: string;
  quantity: number;
  role: "spell" | "land";
  proxy?: boolean;
}

export interface UnifiedEngineCard {
  card: string;
  reason: string;
}

export interface UnifiedBattleBoxDeck {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  sourceGroup: BattleBoxSourceGroup;
  sourceLabel: string;
  boxId?: string;
  boxTitle?: string;
  boxDrawerId?: string;
  boxSets?: string[];
  boosterMemory?: string;
  eraLabel: string;
  archetype: string;
  rpgClass?: string;
  playstyles: PlaystyleFilter[];
  colors: MtgColor[];
  colorIdentity: string;
  nonlandCount: number;
  landCount: number;
  totalCards: number;
  leadCardName: string;
  artCropUrl: string;
  engines: UnifiedEngineCard[];
  cards: UnifiedDeckCard[];
  cardLinesCount: number;
  proxyCopies: number;
  commanderBridge?: CommanderBridge;
  sourceUrl?: string;
  houseRule?: RetroBattleBoxDeck["houseRule"];
  warnings?: string[];
  rareSeasoning?: string;
  boxRareSeasoning?: string;
  rivalDecks?: RivalDeckLink[];
}

const VALID_COLORS = new Set<MtgColor>(["W", "U", "B", "R", "G"]);

const BASIC_LAND_COLOR: Record<string, MtgColor> = {
  plains: "W",
  "snow-covered plains": "W",
  island: "U",
  "snow-covered island": "U",
  swamp: "B",
  "snow-covered swamp": "B",
  mountain: "R",
  "snow-covered mountain": "R",
  forest: "G",
  "snow-covered forest": "G",
};

const EXACT_NONBASIC_LANDS = new Set([
  "wastes",
  "command tower",
  "evolving wilds",
  "terramorphic expanse",
  "fabled passage",
  "myriad landscape",
  "path of ancestry",
  "exotic orchard",
  "opal palace",
  "reliquary tower",
  "rogue's passage",
  "temple of the false god",
  "warped landscape",
  "blighted woodland",
  "ash barrens",
  "city of brass",
  "mana confluence",
  "cavern of souls",
  "ancient tomb",
  "urza's tower",
  "urza's mine",
  "urza's power plant",
  "strip mine",
  "wasteland",
  "ghost quarter",
  "field of ruin",
  "tectonic edge",
  "karakas",
  "maze of ith",
  "mutavault",
  "mishra's factory",
  "blinkmoth nexus",
  "inkmoth nexus",
  "pendelhaven",
  "tree of tales",
  "seat of the synod",
  "vault of whispers",
  "great furnace",
  "ancient den",
  "darksteel citadel",
  "bojukabog",
  "bojuka bog",
  "halimar depths",
  "teetering peaks",
  "smoldering spires",
  "soaring seacliff",
  "sejiri steppe",
  "khalni garden",
  "lonely sandbar",
  "tranquil thicket",
  "forgotten cave",
  "barren moor",
  "secluded steppe",
  "blasted landscape",
  "drifting meadow",
  "polluted mire",
  "remote isle",
  "slippery karst",
  "smoldering crater",
]);

const LAND_SUFFIX_RE =
  /(guildgate|gateway|pathway|triome|refuge|tapland|bounceland|karoo|temple of |vivid |panorama|sanctuary|citadel|fountain|tomb|garden|foundry|vents|pool|crypt|graves|marsh|mesa|tarn|catacombs|flats|foothills|heath|mire|delta|strand|canyon|meadow|prairie|lagoon|woods|crag|thicket|falls|cliffs|harbor|cove|estuary|glade|summit|highlands|bluffs|dunes|barrens|oasis|ruins|stronghold|lair|steppe|tundra|volcanic island|underground sea|tropical island|savannah|scrubland|badlands|bayou|plateau|taiga)$/i;

export function isLikelyLandCard(name: string, roleHint?: string): boolean {
  if (roleHint === "lands" || roleHint === "land") return true;
  const lower = name.trim().toLowerCase();
  if (lower in BASIC_LAND_COLOR || EXACT_NONBASIC_LANDS.has(lower)) return true;
  return LAND_SUFFIX_RE.test(lower);
}

const STAR_TREK_LEAD_CARD_OVERRIDES: Record<string, string> = { "star-trek-zero-cut-starfleet-command": "Azorius Chancery", "star-trek-zero-cut-science-temporal": "Simic Growth Chamber", "star-trek-zero-cut-borg-section-31": "Golgari Rot Farm", "star-trek-zero-cut-klingon-vanguard": "Blood Crypt", "star-trek-zero-cut-strange-new-worlds": "Sacred Foundry", "star-trek-zero-cut-picard-commander": "Command Tower", "borg-cube-zero-dollar-collective": "Orzhov Basilica" }; function resolveDeckArtCropUrl(cardName: string, fallbackCards?: UnifiedDeckCard[]): string { const cached = getDeckGalleryCardImageUri(cardName, "art_crop"); if (cached) return cached; if (fallbackCards) { const fb = fallbackCards.find((c) => c.role === "spell" && getDeckGalleryCardImageUri(c.name, "art_crop")) ?? fallbackCards.find((c) => getDeckGalleryCardImageUri(c.name, "art_crop")); if (fb) return getDeckGalleryCardImageUri(fb.name, "art_crop")!; } return scryfallArtCropUrl(cardName); } export function scryfallArtCropUrl(cardName: string): string {
  return `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(
    cardName
  )}&format=image&version=art_crop`;
}

function inferColors(
  rawColors: string[] | undefined,
  cards: Array<{ name: string; quantity: number }>,
  textHint: string
): MtgColor[] {
  const explicit = (rawColors ?? []).filter((c): c is MtgColor =>
    VALID_COLORS.has(c as MtgColor)
  );
  if (explicit.length > 0) return Array.from(new Set(explicit));

  const found = new Set<MtgColor>();
  for (const card of cards) {
    const basic = BASIC_LAND_COLOR[card.name.trim().toLowerCase()];
    if (basic) found.add(basic);
  }
  if (found.size > 0) {
    return COLOR_FILTERS.filter((c) => found.has(c));
  }

  const lower = textHint.toLowerCase();
  if (/\bwhite\b|\bplains\b|\bmono-w\b/.test(lower)) found.add("W");
  if (/\bblue\b|\bisland\b|\bmono-u\b/.test(lower)) found.add("U");
  if (/\bblack\b|\bswamp\b|\bmono-b\b/.test(lower)) found.add("B");
  if (/\bred\b|\bmountain\b|\bmono-r\b|\bburn\b|\bsligh\b/.test(lower)) found.add("R");
  if (/\bgreen\b|\bforest\b|\bmono-g\b|\belf\b|\belves\b/.test(lower)) found.add("G");
  return COLOR_FILTERS.filter((c) => found.has(c));
}

function inferPlaystyles(
  archetype: string,
  title: string,
  summary: string,
  boxId?: string
): PlaystyleFilter[] {
  const text = `${archetype} ${title} ${summary}`.toLowerCase();
  const styles = new Set<PlaystyleFilter>();

  if (
    /aggro|burn|sligh|blitz|tempo|red deck|prowess|weenie|ferocious|raid|dash|cavalcade|affinity|infect|bogles|heroic/.test(
      text
    )
  ) {
    styles.add("Aggro");
  }
  if (
    /control|attrition|prison|counter|mill|stax|removal|discard|sweep|psychatog|delver|flicker|esper|azorius|dimir/.test(
      text
    )
  ) {
    styles.add("Control");
  }
  if (
    /midrange|ramp|tron|big mana|value|graveyard|reanimator|delve|abzan|sultai|temur|gruul|golgari|landfall|domain|kicker|outlast/.test(
      text
    )
  ) {
    styles.add("Midrange/Ramp");
  }
  if (
    /tribal|goblin|elf|elves|merfolk|sliver|zombie|vampire|dragon|wizard|soldier|knight|faerie|kithkin|warrior|ally|allies|human|angel|demon|treefolk|elemental|bird|spirit|cat|saproling|fungus|rebels/.test(
      text
    )
  ) {
    styles.add("Tribal");
  }
  if (
    /jank|type 4|pai gow|combo|chaos|weird|off-kilter|time warp|clancey|star trek|zero-cut|budget|alternate|puzzle/.test(
      text
    ) ||
    boxId === "jank-tank-time-warp"
  ) {
    styles.add("Jank/Type 4");
  }

  if (styles.size === 0) {
    styles.add("Midrange/Ramp");
  }
  return Array.from(styles);
}

function buildAutoEngines(cards: UnifiedDeckCard[]): UnifiedEngineCard[] {
  return cards
    .filter((c) => c.role === "spell")
    .slice()
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 3)
    .map((c) => ({
      card: c.name,
      reason: `${c.quantity}x core spell`,
    }));
}

export function normalizeRetroCoreDecks(): UnifiedBattleBoxDeck[] {
  return (retroBattleBoxDecks as RetroBattleBoxDeckWithBridge[]).map((deck) => {
    const cards: UnifiedDeckCard[] = deck.groups.flatMap((group) =>
      group.cards.map((c) => ({
        name: c.name,
        quantity: c.quantity,
        role: group.label === "Lands" ? ("land" as const) : ("spell" as const),
        proxy: c.proxy,
      }))
    );
    const nonlandCount = cards
      .filter((c) => c.role === "spell")
      .reduce((sum, c) => sum + c.quantity, 0);
    const landCount = cards
      .filter((c) => c.role === "land")
      .reduce((sum, c) => sum + c.quantity, 0);
    const totalCards = nonlandCount + landCount;
    const proxyCopies = cards
      .filter((c) => c.proxy)
      .reduce((sum, c) => sum + c.quantity, 0);

    const suppliedArtwork =
      "featuredArtwork" in deck ? (deck.featuredArtwork ?? []) : [];
    const representative = deck.groups
      .flatMap((g) => g.cards)
      .find((c) => battleBoxReferences[c.name]);
    const representativeRef =
      (representative ? battleBoxReferences[representative.name] : undefined) ??
      Object.values(battleBoxReferences).find((r) => r.image_uris?.normal);

    const leadCardName =
      suppliedArtwork[0]?.name ??
      representativeRef?.name ??
      cards.find((c) => c.role === "spell")?.name ??
      deck.name;

    const artCropUrl = suppliedArtwork[0]?.imageUrl
      ? suppliedArtwork[0].imageUrl.replace("/normal/", "/art_crop/")
      : representativeRef?.image_uris?.normal
        ? representativeRef.image_uris.normal.replace("/normal/", "/art_crop/")
        : scryfallArtCropUrl(leadCardName);

    const engines =
      deck.engines && deck.engines.length > 0
        ? deck.engines
        : buildAutoEngines(cards);

    const colors = inferColors(deck.colors, cards, `${deck.name} ${deck.colorLabel}`);

    return {
      id: deck.id,
      title: deck.name,
      subtitle: deck.subtitle,
      summary: deck.summary,
      sourceGroup: "retro-core",
      sourceLabel: "Retro Core",
      eraLabel: deck.era,
      archetype: deck.archetype,
      playstyles: inferPlaystyles(deck.archetype, deck.name, deck.summary),
      colors,
      colorIdentity: deck.colorLabel || colors.join("/"),
      nonlandCount,
      landCount,
      totalCards,
      leadCardName,
      artCropUrl,
      engines,
      cards,
      cardLinesCount: cards.length,
      proxyCopies,
      commanderBridge: deck.commanderBridge,
      sourceUrl: battleBoxDeckPath(deck.id),
      houseRule: deck.houseRule,
      warnings: deck.warnings,
    };
  });
}

export function normalizePeriodBoxDecks(): UnifiedBattleBoxDeck[] {
  return [...PERIOD_BATTLE_BOXES].reverse().flatMap((box) =>
    box.decks.map((deck) => {
      const cards: UnifiedDeckCard[] = deck.cards.map((c) => ({
        name: c.name,
        quantity: c.count,
        role: c.role,
      }));
      const spells = cards.filter((c) => c.role === "spell");
      const nonlandCount = spells.reduce((sum, c) => sum + c.quantity, 0);
      const landCount = cards
        .filter((c) => c.role === "land")
        .reduce((sum, c) => sum + c.quantity, 0);
      const totalCards = nonlandCount + landCount;
      const leadCardName = spells[0]?.name ?? cards[0]?.name ?? deck.name;
      const namedEngineCards = cardsNamedInEngineNote(deck.rpgSupercharge, spells);
      const engines = namedEngineCards.map((c) => ({
        card: c.name,
        reason: deck.rpgSupercharge,
      }));

      return {
        id: deck.id,
        title: deck.name,
        subtitle: `${deck.colorIdentity} · ${totalCards}-Card Period Box`,
        summary: deck.rpgSupercharge,
        sourceGroup: "period-box" as const,
        sourceLabel: box.drawerId,
        boxId: box.id,
        boxTitle: box.title,
        boxDrawerId: box.drawerId,
        boxSets: box.sets,
        boosterMemory: box.boosterMemory,
        eraLabel: `${box.drawerId} · ${box.sets.join(" / ")}`,
        archetype: deck.rpgClass,
        rpgClass: deck.rpgClass,
        playstyles: inferPlaystyles(
          deck.rpgClass,
          deck.name,
          deck.rpgSupercharge,
          box.id
        ),
        colors: deck.colors,
        colorIdentity: deck.colorIdentity,
        nonlandCount,
        landCount,
        totalCards,
        leadCardName,
        artCropUrl: resolveDeckArtCropUrl(leadCardName, cards),
        engines,
        cards,
        cardLinesCount: cards.length,
        proxyCopies: 0,
        sourceUrl: battleBoxDeckPath(deck.id),
        rareSeasoning: deck.rareSeasoning,
        boxRareSeasoning: box.rareSeasoning,
        rivalDecks: deck.rivalDecks,
      };
    })
  );
}

function normalizeGalleryEntry(
  entry: DeckGalleryEntry,
  sourceGroup: "deckbox-archive" | "other-60",
  meta?: {
    sourceUrl?: string;
    eraLabel?: string;
    archetype?: string;
    subtitle?: string;
    summary?: string;
  }
): UnifiedBattleBoxDeck {
  const reading = getDeckGalleryRoleReading(entry.id);
  const roleByName = new Map<string, string>();
  if (reading) {
    for (const group of reading.main) {
      for (const c of group.cards) {
        roleByName.set(c.name.toLowerCase(), group.id);
      }
    }
  }

  const cards: UnifiedDeckCard[] = entry.main.map((c) => {
    const roleHint = roleByName.get(c.name.toLowerCase());
    const isLand = isLikelyLandCard(c.name, roleHint);
    return {
      name: c.name,
      quantity: c.quantity,
      role: isLand ? ("land" as const) : ("spell" as const),
    };
  });

  const spells = cards.filter((c) => c.role === "spell");
  const nonlandCount = spells.reduce((sum, c) => sum + c.quantity, 0);
  const landCount = cards
    .filter((c) => c.role === "land")
    .reduce((sum, c) => sum + c.quantity, 0);
  const totalCards = nonlandCount + landCount;

  const featureFromReading =
    reading?.main.find((g) => g.id === "threats")?.cards[0]?.name ??
    reading?.main.find((g) => g.id !== "lands")?.cards[0]?.name;
  const leadCardName =
    STAR_TREK_LEAD_CARD_OVERRIDES[entry.id] ?? featureFromReading ?? spells[0]?.name ?? cards[0]?.name ?? entry.title;

  const title =
    ("sourceTitle" in entry && typeof entry.sourceTitle === "string"
      ? entry.sourceTitle
      : entry.title) || entry.title;

  const isStarTrek = /star trek/i.test(title) || /star trek/i.test(entry.id);
  const eraLabel =
    meta?.eraLabel ||
    (isStarTrek
      ? "Star Trek Zero-Cut · 60-Card"
      : entry.savedFormat || "Deckbox 60-Card Archive");

  const archetype =
    meta?.archetype ||
    entry.category ||
    (isStarTrek ? "Zero-Cut 60" : entry.savedFormat || "60-Card Casual");

  const subtitle =
    meta?.subtitle ||
    `${entry.creditLine || "Reviewed 60-card list"} · ${totalCards} cards`;

  const summary =
    meta?.summary ||
    entry.creditLine ||
    "60-card non-Commander list from the public deck gallery.";

  const colors = inferColors(entry.colors, cards, `${title} ${summary}`);

  return {
    id: entry.id,
    title,
    subtitle,
    summary,
    sourceGroup,
    sourceLabel:
      sourceGroup === "deckbox-archive"
        ? isStarTrek
          ? "Star Trek Zero-Cut"
          : "Deckbox Archive"
        : "Other 60-Card",
    eraLabel,
    archetype,
    playstyles: inferPlaystyles(archetype, title, summary),
    colors,
    colorIdentity: colors.length ? colors.join("/") : "Colorless",
    nonlandCount,
    landCount,
    totalCards,
    leadCardName,
    artCropUrl: resolveDeckArtCropUrl(leadCardName, cards),
    engines: buildAutoEngines(cards),
    cards,
    cardLinesCount: cards.length,
    proxyCopies: 0,
    sourceUrl:
      meta?.sourceUrl ??
      (sourceGroup === "deckbox-archive"
        ? `/battle-box/deckbox/${encodeURIComponent(entry.id)}`
        : `/deck/${encodeURIComponent(entry.slug || entry.id)}`),
  };
}

export function normalizeDeckboxAndOther60(
  payload: DeckGalleryPayload | null
): {
  deckboxArchive: UnifiedBattleBoxDeck[];
  other60: UnifiedBattleBoxDeck[];
} {
  if (!payload) {
    return { deckboxArchive: [], other60: [] };
  }

  const deckboxEntries = getDeckboxBattleBoxEntries(payload);
  const deckboxIds = new Set(deckboxEntries.map((e) => e.id));
  const metadataIds = new Set(
    (deckboxMetadata as Array<{ deckId: string }>).map((m) => m.deckId)
  );

  const deckboxArchive = deckboxEntries.map((entry) =>
    normalizeGalleryEntry(entry, "deckbox-archive")
  );

  const other60 = payload.entries
    .filter((entry) => {
      if (deckboxIds.has(entry.id) || metadataIds.has(entry.id)) return false;
      if (entry.helm?.status !== "not_a_commander_deck") return false;
      const copies =
        entry.mainCopies ||
        entry.main.reduce((sum, c) => sum + c.quantity, 0);
      return copies === 60;
    })
    .map((entry) => normalizeGalleryEntry(entry, "other-60"));

  return { deckboxArchive, other60 };
}

export function buildUnifiedBattleBox(
  galleryPayload: DeckGalleryPayload | null
): {
  retroCore: UnifiedBattleBoxDeck[];
  periodBoxes: UnifiedBattleBoxDeck[];
  deckboxArchive: UnifiedBattleBoxDeck[];
  other60: UnifiedBattleBoxDeck[];
  generatedSurplus: UnifiedBattleBoxDeck[];
  defaultAll: UnifiedBattleBoxDeck[];
  withOtherAll: UnifiedBattleBoxDeck[];
} {
  const retroCore = normalizeRetroCoreDecks();
  const periodBoxes = normalizePeriodBoxDecks();
  const { deckboxArchive, other60 } =
    normalizeDeckboxAndOther60(galleryPayload);
  const generatedSurplus = loadGeneratedBattleBoxDecks();

  const defaultAll = [...generatedSurplus, ...periodBoxes, ...deckboxArchive, ...retroCore];
  const withOtherAll = [...defaultAll, ...other60];

  return {
    retroCore,
    periodBoxes,
    deckboxArchive,
    other60,
    generatedSurplus,
    defaultAll,
    withOtherAll,
  };
}

export function toRetroBattleBoxDeck(
  deck: UnifiedBattleBoxDeck
): RetroBattleBoxDeck {
  const spells = deck.cards.filter((c) => c.role === "spell");
  const lands = deck.cards.filter((c) => c.role === "land");
  return {
    id: deck.id,
    name: deck.title,
    subtitle: deck.subtitle,
    colorLabel: deck.colorIdentity,
    colors: deck.colors,
    archetype: deck.archetype,
    era: deck.eraLabel,
    summary: deck.summary,
    engines: deck.engines,
    warnings: deck.warnings ?? [],
    rareSeasoning:
      RARE_SEASONING_OVERRIDES[deck.id] ?? deck.rareSeasoning,
    sourceTitle: deck.title,
    groups: [
      {
        label: "Spells",
        expected: deck.nonlandCount,
        cards: spells.map((c) => ({
          name: c.name,
          quantity: c.quantity,
          proxy: c.proxy,
        })),
      },
      {
        label: "Lands",
        expected: deck.landCount,
        cards: lands.map((c) => ({
          name: c.name,
          quantity: c.quantity,
          proxy: c.proxy,
        })),
      },
    ],
    houseRule: deck.houseRule,
  };
}

export function unifiedDeckListText(deck: UnifiedBattleBoxDeck): string {
  const spells = deck.cards.filter((c) => c.role === "spell");
  const lands = deck.cards.filter((c) => c.role === "land");
  return [
    `// ${deck.title} — ${deck.subtitle} — ${deck.totalCards} cards`,
    `\n// Spells (${deck.nonlandCount})`,
    ...spells.map(
      (c) => `${c.quantity} ${c.name}${c.proxy ? " [PROXY]" : ""}`
    ),
    `\n// Lands (${deck.landCount})`,
    ...lands.map(
      (c) => `${c.quantity} ${c.name}${c.proxy ? " [PROXY]" : ""}`
    ),
  ]
    .join("\n")
    .trim();
}
