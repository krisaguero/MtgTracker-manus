import type { MtgColor } from "@/data/periodBattleBoxes";
import { battleBoxDeckPath } from "@/lib/battleBoxPaths";
import { battleBoxReferences } from "@/lib/battleBoxStrategy";
import type {
  PlaystyleFilter,
  UnifiedBattleBoxDeck,
  UnifiedDeckCard,
  UnifiedEngineCard,
} from "@/lib/unifiedBattleBox";

export const INVENTORY_SUMMARY_STORAGE_KEY = "mtgtracker-inventory-summary";
export const GENERATED_BATTLE_BOXES_STORAGE_KEY =
  "mtgtracker-generated-battle-boxes";

export type SurplusThemeKey =
  | "auto"
  | "two-color-synergy"
  | "mono-color-swarm"
  | "cross-era-jank";

export type SurplusSeedTheme = SurplusThemeKey;

export interface ShelfInventoryCard {
  name: string;
  setCode?: string;
  finish?: string;
  quantity: number;
  colors?: MtgColor[];
  typeLine?: string;
  role?: "spell" | "land";
}

export interface NormalizedSurplusCard {
  name: string;
  quantity: number;
  setCode: string;
  sets: string[];
  colors: MtgColor[];
  isLand: boolean;
}

export interface SynthesizeResult {
  decks: UnifiedBattleBoxDeck[];
  source: "api" | "deterministic";
  fallbackReason?: string;
}

const VALID_COLORS: MtgColor[] = ["W", "U", "B", "R", "G"];
const VALID_COLOR_SET = new Set<MtgColor>(VALID_COLORS);

const BASIC_LAND_BY_COLOR: Record<MtgColor, string> = {
  W: "Plains",
  U: "Island",
  B: "Swamp",
  R: "Mountain",
  G: "Forest",
};

const BASIC_LAND_COLOR_BY_NAME: Record<string, MtgColor> = {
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

const LAND_NAME_RE =
  /^(wastes|command tower|evolving wilds|terramorphic expanse|fabled passage|myriad landscape|path of ancestry|exotic orchard|city of brass|mana confluence|cavern of souls|ancient tomb|strip mine|wasteland|ghost quarter|field of ruin|mutavault|mishra's factory|reliquary tower|rogue's passage|temple of the false god|bojuka bog)$/i;

const LAND_SUFFIX_RE =
  /(guildgate|gateway|pathway|triome|refuge|tapland|bounceland|karoo|temple of |vivid |panorama|sanctuary|citadel|fountain|tomb|garden|foundry|vents|pool|crypt|graves|marsh|mesa|tarn|catacombs|flats|foothills|heath|mire|delta|strand|canyon|meadow|prairie|lagoon|woods|crag|thicket|falls|cliffs|harbor|cove|estuary|glade|summit|highlands|bluffs|dunes|barrens|oasis|ruins|stronghold|lair|steppe)$/i;

const RPG_CLASS_BY_PAIR: Record<string, string> = {
  W: "Phalanx Tactician",
  U: "Aether Archivist",
  B: "Blight Necromancer",
  R: "Cinder Berserker",
  G: "Briarwarden",
  WU: "Azorius Arbitrator",
  UB: "Dimir Infiltrator",
  BR: "Rakdos Hellraiser",
  RG: "Gruul Battlemage",
  WG: "Selesnya Vanguard",
  WB: "Orzhov Prelate",
  UR: "Izzet Artificer",
  BG: "Golgari Dredgecaller",
  WR: "Boros Warmaster",
  UG: "Simic Biomancer",
};

function scryfallArtCrop(cardName: string): string {
  return `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(
    cardName
  )}&format=image&version=art_crop`;
}

function stableHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function normalizeThemeKey(seedTheme?: string): SurplusThemeKey {
  const lower = (seedTheme ?? "").trim().toLowerCase();
  if (!lower || lower.includes("auto")) return "auto";
  if (lower.includes("2-color") || lower.includes("two-color") || lower.includes("synergy")) {
    return "two-color-synergy";
  }
  if (lower.includes("mono")) return "mono-color-swarm";
  if (lower.includes("old-school") || lower.includes("cross-era") || lower.includes("jank")) {
    return "cross-era-jank";
  }
  return "auto";
}

function detectIsLand(item: ShelfInventoryCard): boolean {
  if (item.role === "land") return true;
  if (item.role === "spell") return false;
  if (item.typeLine && /\bland\b/i.test(item.typeLine)) return true;
  const ref = battleBoxReferences[item.name];
  if (ref?.type_line && /\bland\b/i.test(ref.type_line)) return true;
  const lower = item.name.trim().toLowerCase();
  if (lower in BASIC_LAND_COLOR_BY_NAME) return true;
  if (LAND_NAME_RE.test(lower)) return true;
  return LAND_SUFFIX_RE.test(lower);
}

function inferCardColors(item: ShelfInventoryCard): MtgColor[] {
  const explicit = (item.colors ?? []).filter((c): c is MtgColor =>
    VALID_COLOR_SET.has(c)
  );
  if (explicit.length > 0) {
    return VALID_COLORS.filter((c) => explicit.includes(c));
  }

  const ref = battleBoxReferences[item.name];
  const refColors = ((ref as { color_identity?: string[]; colors?: string[] } | undefined)?.color_identity ?? (ref as { color_identity?: string[]; colors?: string[] } | undefined)?.colors ?? []).filter(
    (c): c is MtgColor => VALID_COLOR_SET.has(c as MtgColor)
  );
  if (refColors.length > 0) {
    return VALID_COLORS.filter((c) => refColors.includes(c));
  }

  const lower = item.name.trim().toLowerCase();
  const basic = BASIC_LAND_COLOR_BY_NAME[lower];
  if (basic) return [basic];

  const guessed = new Set<MtgColor>();
  if (/\b(angel|knight|soldier|cleric|plains|paladin|seraph|griffin|lion|warden|pacifism|swords|wrath|heal|light|dawn|sun|white)\b/.test(lower)) {
    guessed.add("W");
  }
  if (/\b(merfolk|wizard|sphinx|drake|island|counter|cancel|opt|ponder|brainstorm|delver|illusion|faerie|leviathan|tide|frost|blue|aether)\b/.test(lower)) {
    guessed.add("U");
  }
  if (/\b(zombie|vampire|demon|skeleton|swamp|doom|terror|murder|blight|drain|reanimate|necromancer|rat|imp|shade|dark|shadow|black)\b/.test(lower)) {
    guessed.add("B");
  }
  if (/\b(goblin|dragon|phoenix|mountain|bolt|shock|burn|flame|fire|blast|pyromancer|spark|rage|fury|ash|ember|cinder|red)\b/.test(lower)) {
    guessed.add("R");
  }
  if (/\b(elf|elves|beast|wurm|hydra|forest|giant|growth|rampant|llanowar|saproling|treefolk|wolf|bear|fang|briar|wild|green)\b/.test(lower)) {
    guessed.add("G");
  }

  return VALID_COLORS.filter((c) => guessed.has(c));
}

function aggregateInventory(
  inventory: ShelfInventoryCard[]
): NormalizedSurplusCard[] {
  const byName = new Map<
    string,
    {
      name: string;
      quantity: number;
      setCounts: Map<string, number>;
      colors: Set<MtgColor>;
      isLand: boolean;
    }
  >();

  for (const row of inventory) {
    const name = String(row?.name ?? "").trim();
    if (!name) continue;
    const key = name.toLowerCase();
    const qty = Math.max(0, Math.floor(Number(row?.quantity ?? 0) || 0));
    if (qty <= 0) continue;

    const setCode = String(row?.setCode ?? "").trim().toUpperCase();
    const inferredColors = inferCardColors(row);
    const isLand = detectIsLand(row);

    const existing = byName.get(key);
    if (existing) {
      existing.quantity += qty;
      if (setCode) {
        existing.setCounts.set(setCode, (existing.setCounts.get(setCode) ?? 0) + qty);
      }
      for (const c of inferredColors) existing.colors.add(c);
      if (isLand) existing.isLand = true;
    } else {
      const setCounts = new Map<string, number>();
      if (setCode) setCounts.set(setCode, qty);
      byName.set(key, {
        name,
        quantity: qty,
        setCounts,
        colors: new Set(inferredColors),
        isLand,
      });
    }
  }

  return Array.from(byName.values())
    .map((entry) => {
      const sets = Array.from(entry.setCounts.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([code]) => code);
      return {
        name: entry.name,
        quantity: entry.quantity,
        setCode: sets[0] ?? "",
        sets,
        colors: VALID_COLORS.filter((c) => entry.colors.has(c)),
        isLand: entry.isLand,
      };
    })
    .sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name));
}

function chooseTargetColors(
  surplusSpells: NormalizedSurplusCard[],
  theme: SurplusThemeKey
): MtgColor[] {
  const colorWeights = new Map<MtgColor, number>(
    VALID_COLORS.map((c) => [c, 0])
  );
  for (const card of surplusSpells) {
    for (const c of card.colors) {
      colorWeights.set(c, (colorWeights.get(c) ?? 0) + card.quantity);
    }
  }

  const ranked = VALID_COLORS.slice().sort(
    (a, b) => (colorWeights.get(b) ?? 0) - (colorWeights.get(a) ?? 0) || a.localeCompare(b)
  );
  const activeColors = ranked.filter((c) => (colorWeights.get(c) ?? 0) > 0);

  if (activeColors.length === 0) {
    return ["R", "G"];
  }

  if (theme === "mono-color-swarm") {
    return [activeColors[0]];
  }

  if (theme === "two-color-synergy") {
    return activeColors.length >= 2
      ? VALID_COLORS.filter((c) => c === activeColors[0] || c === activeColors[1])
      : [activeColors[0]];
  }

  if (theme === "cross-era-jank") {
    const picked = activeColors.slice(0, Math.min(3, activeColors.length));
    return VALID_COLORS.filter((c) => picked.includes(c));
  }

  const totalColored = activeColors.reduce(
    (sum, c) => sum + (colorWeights.get(c) ?? 0),
    0
  );
  const topWeight = colorWeights.get(activeColors[0]) ?? 0;
  if (activeColors.length === 1 || (totalColored > 0 && topWeight / totalColored >= 0.65)) {
    return [activeColors[0]];
  }
  return VALID_COLORS.filter((c) => c === activeColors[0] || c === activeColors[1]);
}

function assignRpgClass(colors: MtgColor[], theme: SurplusThemeKey): string {
  if (theme === "cross-era-jank") {
    return colors.length >= 3 ? "Cross-Era Planeswalker" : "Chronicle Tinkerer";
  }
  if (theme === "mono-color-swarm" && colors.length === 1) {
    const monoMap: Record<MtgColor, string> = {
      W: "White-Weenie Marshal",
      U: "Tidecaller Swarmist",
      B: "Plague Rat Packlord",
      R: "Goblin Cavalcade Raider",
      G: "Elvish Stampede Druid",
    };
    return monoMap[colors[0]];
  }
  const key = colors.join("");
  return RPG_CLASS_BY_PAIR[key] ?? "Battle Box Nomad";
}

function inferPlaystylesForTheme(
  theme: SurplusThemeKey,
  colors: MtgColor[],
  rpgClass: string
): PlaystyleFilter[] {
  if (theme === "mono-color-swarm") return ["Aggro", "Tribal"];
  if (theme === "cross-era-jank") return ["Jank/Type 4", "Midrange/Ramp"];
  if (colors.includes("R") && !colors.includes("U")) return ["Aggro", "Midrange/Ramp"];
  if (colors.includes("U") && (colors.includes("W") || colors.includes("B"))) {
    return ["Control", "Midrange/Ramp"];
  }
  if (/dragon|goblin|elf|zombie|knight|soldier/i.test(rpgClass)) {
    return ["Tribal", "Midrange/Ramp"];
  }
  return ["Midrange/Ramp"];
}

function buildEngineReasons(
  selectedSpells: Array<{ card: NormalizedSurplusCard; qty: number }>,
  rpgClass: string,
  theme: SurplusThemeKey
): UnifiedEngineCard[] {
  const topThree = selectedSpells.slice(0, 3);
  const templates = [
    (c: NormalizedSurplusCard, qty: number) =>
      `${qty}x surplus anchor${c.setCode ? ` (${c.setCode})` : ""} — sets the early curve and gives ${rpgClass} repeatable pressure.`,
    (c: NormalizedSurplusCard, qty: number) =>
      `${qty}x core synergy piece${c.setCode ? ` from ${c.setCode}` : ""} — bridges mid-game trades and keeps Battle Box pods interactive.`,
    (c: NormalizedSurplusCard, qty: number) =>
      `${qty}x ${theme === "cross-era-jank" ? "cross-era haymaker" : "finisher"} — turns surplus shelf copies into a clean closing threat.`,
  ];

  return topThree.map((entry, idx) => ({
    card: entry.card.name,
    reason: templates[idx](entry.card, entry.qty),
  }));
}

export function loadShelfInventorySummary(): ShelfInventoryCard[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(INVENTORY_SUMMARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ShelfInventoryCard[]) : [];
  } catch {
    return [];
  }
}

export function loadGeneratedBattleBoxDecks(): UnifiedBattleBoxDeck[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GENERATED_BATTLE_BOXES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (d): d is UnifiedBattleBoxDeck =>
        Boolean(d && typeof d.id === "string" && typeof d.title === "string" && Array.isArray(d.cards))
    );
  } catch {
    return [];
  }
}

export function saveGeneratedBattleBoxDecks(
  decks: UnifiedBattleBoxDeck[]
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      GENERATED_BATTLE_BOXES_STORAGE_KEY,
      JSON.stringify(decks)
    );
  } catch {
    // ignore storage errors
  }
}

export function upsertGeneratedBattleBoxDecks(
  newDecks: UnifiedBattleBoxDeck[]
): UnifiedBattleBoxDeck[] {
  const existing = loadGeneratedBattleBoxDecks();
  const byId = new Map<string, UnifiedBattleBoxDeck>();
  for (const d of newDecks) byId.set(d.id, d);
  for (const d of existing) {
    if (!byId.has(d.id)) byId.set(d.id, d);
  }
  const merged = Array.from(byId.values());
  saveGeneratedBattleBoxDecks(merged);
  return merged;
}

export function generateSurplusBattleBoxDecks(
  inventory: ShelfInventoryCard[],
  seedTheme?: string
): UnifiedBattleBoxDeck[] {
  const theme = normalizeThemeKey(seedTheme);
  const aggregated = aggregateInventory(inventory);
  if (aggregated.length === 0) return [];

  const surplusAll = aggregated.filter((c) => c.quantity >= 2);
  const pool = surplusAll.length > 0 ? surplusAll : aggregated;

  const spellPool = pool.filter((c) => !c.isLand);
  const fallbackSpells =
    spellPool.length > 0
      ? spellPool
      : aggregated.filter((c) => !c.isLand);
  const landPool = pool.filter((c) => c.isLand);

  if (fallbackSpells.length === 0) return [];

  const targetColors = chooseTargetColors(fallbackSpells, theme);
  const targetColorSet = new Set<MtgColor>(targetColors);

  const scoreSpell = (c: NormalizedSurplusCard): number => {
    const colorMatch =
      c.colors.length === 0
        ? 2
        : c.colors.every((col) => targetColorSet.has(col))
          ? 6
          : c.colors.some((col) => targetColorSet.has(col))
            ? 3
            : 0;
    const surplusBonus = c.quantity >= 2 ? 10 : 0;
    const setDiversityBonus = theme === "cross-era-jank" ? c.sets.length * 2 : 0;
    return surplusBonus + colorMatch + setDiversityBonus;
  };

  const rankedSpells = fallbackSpells.slice().sort((a, b) => {
    const diff = scoreSpell(b) - scoreSpell(a);
    if (diff !== 0) return diff;
    return b.quantity - a.quantity || a.name.localeCompare(b.name);
  });

  const chosenSpells: Array<{ card: NormalizedSurplusCard; qty: number }> = [];
  let spellCount = 0;
  for (const card of rankedSpells) {
    if (spellCount >= 36) break;
    const take = Math.min(4, card.quantity, 36 - spellCount);
    if (take > 0) {
      chosenSpells.push({ card, qty: take });
      spellCount += take;
    }
  }

  if (spellCount < 36) {
    const alreadyUsed = new Set(chosenSpells.map((s) => s.card.name.toLowerCase()));
    const extraSpells = aggregated.filter(
      (c) => !c.isLand && !alreadyUsed.has(c.name.toLowerCase())
    );
    for (const card of extraSpells) {
      if (spellCount >= 36) break;
      const take = Math.min(4, card.quantity, 36 - spellCount);
      if (take > 0) {
        chosenSpells.push({ card, qty: take });
        spellCount += take;
      }
    }
  }

  const targetLandTotal = 60 - spellCount;
  const chosenLandsMap = new Map<string, number>();
  let landCount = 0;

  for (const land of landPool) {
    if (landCount >= targetLandTotal) break;
    const isBasic = land.name.trim().toLowerCase() in BASIC_LAND_COLOR_BY_NAME;
    const matchesColor =
      land.colors.length === 0 ||
      land.colors.some((c) => targetColorSet.has(c));
    if (!matchesColor && targetColors.length > 0) continue;
    const cap = isBasic ? targetLandTotal : Math.min(4, land.quantity);
    const take = Math.min(cap, land.quantity, targetLandTotal - landCount);
    if (take > 0) {
      chosenLandsMap.set(land.name, (chosenLandsMap.get(land.name) ?? 0) + take);
      landCount += take;
    }
  }

  const basicColors = targetColors.length > 0 ? targetColors : (["W"] as MtgColor[]);
  let colorIdx = 0;
  while (landCount < targetLandTotal) {
    const color = basicColors[colorIdx % basicColors.length];
    const basicName = BASIC_LAND_BY_COLOR[color];
    chosenLandsMap.set(basicName, (chosenLandsMap.get(basicName) ?? 0) + 1);
    landCount += 1;
    colorIdx += 1;
  }

  const spellCards: UnifiedDeckCard[] = chosenSpells.map((s) => ({
    name: s.card.name,
    quantity: s.qty,
    role: "spell",
  }));
  const landCards: UnifiedDeckCard[] = Array.from(chosenLandsMap.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, quantity]) => ({
      name,
      quantity,
      role: "land",
    }));

  const cards = [...spellCards, ...landCards];
  const totalCards = cards.reduce((sum, c) => sum + c.quantity, 0);

  const rpgClass = assignRpgClass(targetColors, theme);
  const colorIdentity = targetColors.length ? targetColors.join("/") : "Colorless";
  const leadCardName = chosenSpells[0]?.card.name ?? cards[0]?.name ?? "Plains";
  const engines = buildEngineReasons(chosenSpells, rpgClass, theme);
  const setList = Array.from(
    new Set(chosenSpells.flatMap((s) => s.card.sets).filter(Boolean))
  ).slice(0, 4);

  const themeLabel =
    theme === "two-color-synergy"
      ? "2-Color Synergy"
      : theme === "mono-color-swarm"
        ? "Mono-Color Swarm"
        : theme === "cross-era-jank"
          ? "Cross-Era Jank"
          : "Auto Surplus";

  const signature = stableHash(
    `${theme}:${colorIdentity}:${cards.map((c) => `${c.quantity}x${c.name}`).join("|")}`
  );
  const id = `surplus-${theme}-${targetColors.join("").toLowerCase() || "c"}-${signature}`;

  const deck: UnifiedBattleBoxDeck = {
    id,
    title: `${rpgClass} (${colorIdentity})`,
    subtitle: `${colorIdentity} · ${themeLabel} · ${totalCards}-Card Surplus Box`,
    summary: `Built deterministically from your /shelf surplus (${spellCount} spells + ${landCount} lands${setList.length ? ` across ${setList.join(", ")}` : ""}).`,
    sourceGroup: "generated-surplus",
    sourceLabel: "Surplus Forge",
    boxSets: setList,
    eraLabel: `Shelf Surplus · ${themeLabel}`,
    archetype: rpgClass,
    rpgClass,
    playstyles: inferPlaystylesForTheme(theme, targetColors, rpgClass),
    colors: targetColors,
    colorIdentity,
    nonlandCount: spellCount,
    landCount,
    totalCards,
    leadCardName,
    artCropUrl: scryfallArtCrop(leadCardName),
    engines,
    cards,
    cardLinesCount: cards.length,
    proxyCopies: 0,
    sourceUrl: battleBoxDeckPath(id),
  };

  return [deck];
}

export async function synthesizeBattleBoxWithGroqFallback(
  inventory: ShelfInventoryCard[],
  theme?: string
): Promise<SynthesizeResult> {
  try {
    const response = await fetch("/api/battle-box/synthesize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inventory, theme: theme ?? "auto" }),
    });

    if (response.ok) {
      const payload = (await response.json()) as {
        deck?: UnifiedBattleBoxDeck;
        decks?: UnifiedBattleBoxDeck[];
      };
      const rawDecks = Array.isArray(payload?.decks)
        ? payload.decks
        : payload?.deck
          ? [payload.deck]
          : [];
      const validDecks = rawDecks.filter(
        (d) => d && typeof d.id === "string" && Array.isArray(d.cards) && d.totalCards === 60
      );
      if (validDecks.length > 0) {
        upsertGeneratedBattleBoxDecks(validDecks);
        return { decks: validDecks, source: "api" };
      }
    }
  } catch {
    // Network or server error — fall back cleanly to deterministic Method A
  }

  const decks = generateSurplusBattleBoxDecks(inventory, theme);
  if (decks.length > 0) {
    upsertGeneratedBattleBoxDecks(decks);
  }
  return {
    decks,
    source: "deterministic",
    fallbackReason: "Synthesized locally with deterministic Surplus-First Method A.",
  };
}
