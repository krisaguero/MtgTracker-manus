import { PERIOD_BATTLE_BOXES } from "@/data/periodBattleBoxes";
import type { DeckGalleryEntry } from "@/lib/deckGallery";
import { getDeckGalleryRoleReading } from "@/lib/deckGalleryRoles";
import {
  cardsNamedInEngineNote,
  CURATED_MAKES_IT_HUM,
  resolveMakesItHum,
  type MakeItHumPick,
} from "@/lib/makesItHum";
import { retroBattleBoxDecks } from "@/lib/retroBattleBox";

export const MAKES_IT_HUM_ROLES = [
  "Payoff Engine",
  "Token/Resource Generator",
  "Recursion Loop",
  "Cost Reduction / Cheat",
  "Tribal/Type Lord",
  "Sac/Trigger Enabler",
  "Utility Staple",
] as const;

export type MakesItHumRole = (typeof MAKES_IT_HUM_ROLES)[number];
export const MAKES_IT_HUM_FORMATS = [
  "Commander",
  "Battle Box 60-Card",
  "Precon Swerve",
  "Brawlternative",
  "Archive",
] as const;
export type MakesItHumFormat = (typeof MAKES_IT_HUM_FORMATS)[number];

export type MakesItHumSort = "most-used" | "least-used" | "card-name" | "effect";

export type MakesItHumFilters = {
  role: MakesItHumRole | "all";
  format: MakesItHumFormat | "all";
  sort: MakesItHumSort;
  excludeGenericStaples: boolean;
  query: string;
};

export const DEFAULT_MAKES_IT_HUM_FILTERS: MakesItHumFilters = {
  role: "all",
  format: "all",
  sort: "most-used",
  excludeGenericStaples: true,
  query: "",
};

export type MakesItHumRecord = MakeItHumPick & {
  deckId: string;
  deckTitle: string;
  deckFormat: string;
  sourceLabel: string;
  deckHref: string;
  deckStatus?: string;
  commander?: string;
  mechanics?: string[];
  isGenericStaple?: boolean;
  artist?: string;
  curatedHref?: boolean;
};

export type MakesItHumCardGroup = {
  card: string;
  records: MakesItHumRecord[];
};

export type CuratedMakesItHumDeck = {
  name: string;
  slug: string;
  href?: string;
  commander?: string;
  format?: string;
  why: string;
  status?: string;
  mechanics?: string[] | string;
};

export type CuratedMakesItHumCard = {
  name: string;
  role?: string;
  isGenericStaple?: boolean;
  artist?: string;
  mechanics?: string[] | string;
  decks: CuratedMakesItHumDeck[];
};

export type CuratedMakesItHumPayload = {
  cards: CuratedMakesItHumCard[];
};

export type MakesItHumScryfallArt = { artist: string; imageUri: string };

/** Keep the thumbnail and credit coupled to the same exact Scryfall printing response. */
export function extractMakesItHumScryfallArt(
  value: unknown
): MakesItHumScryfallArt | undefined {
  if (!value || typeof value !== "object") return undefined;
  const card = value as {
    artist?: unknown;
    image_uris?: { normal?: unknown; large?: unknown; png?: unknown };
    card_faces?: Array<{
      image_uris?: { normal?: unknown; large?: unknown; png?: unknown };
    }>;
  };
  const artist = asString(card.artist);
  const imageUris = card.image_uris ?? card.card_faces?.[0]?.image_uris;
  const imageUri = [imageUris?.normal, imageUris?.large, imageUris?.png].find(
    (uri): uri is string => typeof uri === "string" && /^https:\/\//i.test(uri)
  );
  return artist && imageUri ? { artist, imageUri } : undefined;
}

function isSafeCuratedHref(value: string): boolean {
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u0020]/.test(value)
  )
    return false;
  try {
    const url = new URL(value, "https://makes-it-hum.invalid");
    return (
      url.origin === "https://makes-it-hum.invalid" &&
      /^\/(?:deck-gallery|battle-box)\/[A-Za-z0-9_-]+\/?$/.test(url.pathname) &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}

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
  const text = reason.trim();
  return (
    Boolean(text) &&
    text !== "Core synergy piece in the main decklist." &&
    !/^Core .* drives the deck's main plan\.$/i.test(text) &&
    !/^\[Placeholder\b/i.test(text) &&
    !/needs (?:custom |a )?(?:synergy )?blurb/i.test(text) &&
    !/full custom synergy blurb not yet populated/i.test(text)
  );
}

function addRecord(
  records: MakesItHumRecord[],
  seen: Set<string>,
  record: MakesItHumRecord,
  sourceCardNames: Set<string>
): void {
  const key = cardKey(record.card);
  if (!key || !sourceCardNames.has(key) || !hasSpecificReason(record.reason))
    return;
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
    const mainCards = deck.groups.flatMap(group => group.cards);
    const sourceCardNames = new Set(mainCards.map(card => cardKey(card.name)));
    for (const pick of deck.engines ?? []) {
      addRecord(
        records,
        seen,
        {
          ...pick,
          deckId: deck.id,
          deckTitle: deck.name,
          deckFormat: "60-card Battle Box",
          sourceLabel: "Retro Core Battle Box",
          deckHref: `/battle-box/${encodeURIComponent(deck.id)}`,
        },
        sourceCardNames
      );
    }
  }

  for (const box of PERIOD_BATTLE_BOXES) {
    for (const deck of box.decks) {
      const spells = deck.cards.filter(card => card.role === "spell");
      const sourceCardNames = new Set(
        deck.cards.map(card => cardKey(card.name))
      );
      for (const card of cardsNamedInEngineNote(deck.rpgSupercharge, spells)) {
        addRecord(
          records,
          seen,
          {
            card: card.name,
            role: "RPG engine card",
            reason: deck.rpgSupercharge,
            deckId: deck.id,
            deckTitle: deck.name,
            deckFormat: "60-card Period Battle Box",
            sourceLabel: box.title,
            deckHref: `/battle-box/${encodeURIComponent(deck.id)}`,
          },
          sourceCardNames
        );
      }
    }
  }

  for (const entry of publicDeckEntries) {
    if (!Array.isArray(entry.main) || entry.main.length === 0) continue;
    const roleReading = getDeckGalleryRoleReading(entry.id);
    const curated = CURATED_MAKES_IT_HUM[entry.id];
    // Only publish explained picks: a curated engine note or a public role/category reading.
    if (!curated?.length && !roleReading?.main?.length) continue;
    const sourceCardNames = new Set(entry.main.map(card => cardKey(card.name)));
    const picks = resolveMakesItHum({
      deckId: entry.id,
      roleReading,
      cards: entry.main,
    });
    for (const pick of picks) {
      addRecord(
        records,
        seen,
        {
          ...pick,
          deckId: entry.id,
          deckTitle: entry.title,
          deckFormat: entry.savedFormat || entry.format || "Deck Gallery",
          sourceLabel: "Public Deck Gallery",
          deckHref: `/deck-gallery/${encodeURIComponent(entry.slug || entry.id)}`,
          deckStatus: entry.displayStatus || undefined,
          commander:
            entry.commander ||
            entry.helm.commanders.map(c => c.name).join(" // ") ||
            undefined,
        },
        sourceCardNames
      );
    }
  }

  return records.sort(
    (a, b) =>
      a.card.localeCompare(b.card) || a.deckTitle.localeCompare(b.deckTitle)
  );
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asStringList(value: unknown): string[] {
  if (typeof value === "string")
    return value
      .split(/[,;|]/)
      .map(part => part.trim())
      .filter(Boolean);
  return Array.isArray(value)
    ? value
        .filter(
          (part): part is string =>
            typeof part === "string" && Boolean(part.trim())
        )
        .map(part => part.trim())
    : [];
}

function isCuratedCard(value: unknown): value is CuratedMakesItHumCard {
  if (!value || typeof value !== "object") return false;
  const card = value as Partial<CuratedMakesItHumCard>;
  return typeof card.name === "string" && Array.isArray(card.decks);
}

/** Accept the requested { cards: [...] } document and a bare array for older exports. */
export function parseCuratedMakesItHumPayload(
  value: unknown
): CuratedMakesItHumPayload {
  const cards = Array.isArray(value)
    ? value
    : value &&
        typeof value === "object" &&
        Array.isArray((value as { cards?: unknown }).cards)
      ? (value as { cards: unknown[] }).cards
      : [];
  return { cards: cards.filter(isCuratedCard) };
}

export function buildCuratedMakesItHumRecords(
  value: unknown
): MakesItHumRecord[] {
  const payload = parseCuratedMakesItHumPayload(value);
  const records: MakesItHumRecord[] = [];
  for (const card of payload.cards) {
    const cardName = asString(card.name);
    if (!cardName) continue;
    const role = asString(card.role) || undefined;
    const isGenericStaple = card.isGenericStaple === true;
    const artist = asString(card.artist) || undefined;
    const cardMechanics = asStringList(card.mechanics);
    for (const deck of card.decks) {
      if (!deck || typeof deck !== "object") continue;
      const title = asString(deck.name);
      const slug = asString(deck.slug);
      const why = asString(deck.why);
      if (!title || !slug || !hasSpecificReason(why)) continue;
      const curatedHref = asString(deck.href);
      const safeHref = isSafeCuratedHref(curatedHref);
      records.push({
        card: cardName,
        role,
        reason: why,
        deckId: slug,
        deckTitle: title,
        deckFormat: asString(deck.format) || "Archive",
        sourceLabel: "Curated Makes It Hum index",
        deckHref: safeHref
          ? curatedHref
          : `/deck-gallery/${encodeURIComponent(slug)}`,
        curatedHref: safeHref,
        deckStatus: asString(deck.status) || undefined,
        commander: asString(deck.commander) || undefined,
        mechanics: [...cardMechanics, ...asStringList(deck.mechanics)].filter(
          (mechanic, index, all) => all.indexOf(mechanic) === index
        ),
        isGenericStaple,
        artist,
      });
    }
  }
  return records;
}

/**
 * Merge curated sheet pairings into the established public index. New rows are additive;
 * an authored curated explanation enriches, but never removes, an existing card/deck pairing.
 */
export function mergeMakesItHumRecords(
  existing: MakesItHumRecord[],
  curated: MakesItHumRecord[]
): MakesItHumRecord[] {
  const merged = new Map<string, MakesItHumRecord>();
  for (const record of existing)
    merged.set(`${record.deckId}|${cardKey(record.card)}`, record);
  for (const record of curated) {
    const key = `${record.deckId}|${cardKey(record.card)}`;
    const prior = merged.get(key);
    if (!prior) {
      merged.set(key, record);
      continue;
    }
    merged.set(key, {
      ...prior,
      ...record,
      // Keep fields that the curated sheet doesn't have, while favoring its card-specific copy.
      role: record.role || prior.role,
      reason: hasSpecificReason(record.reason) ? record.reason : prior.reason,
      deckHref: record.curatedHref
        ? record.deckHref
        : prior.deckHref || record.deckHref,
      curatedHref: record.curatedHref || prior.curatedHref,
      commander: record.commander || prior.commander,
      mechanics: record.mechanics?.length ? record.mechanics : prior.mechanics,
      isGenericStaple: record.isGenericStaple ?? prior.isGenericStaple,
      artist: record.artist || prior.artist,
      sourceLabel: prior.sourceLabel,
      deckStatus: record.deckStatus || prior.deckStatus,
    });
  }
  return Array.from(merged.values()).sort(
    (a, b) =>
      a.card.localeCompare(b.card) || a.deckTitle.localeCompare(b.deckTitle)
  );
}

export async function loadCuratedMakesItHum(
  fetcher: typeof fetch = fetch
): Promise<MakesItHumRecord[]> {
  const response = await fetcher("/data/makes-it-hum-curated.json?v=20261231", {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok)
    throw new Error(
      `Makes It Hum curated data request failed (${response.status}).`
    );
  return buildCuratedMakesItHumRecords(await response.json());
}

export function makesItHumRoleForRecord(role?: string): MakesItHumRole {
  const value = (role || "").toLocaleLowerCase();
  if (/tribal|\blord\b|type lord|anthem/.test(value)) return "Tribal/Type Lord";
  if (/sac|sacrifice|trigger|aristocrat|enabler/.test(value))
    return "Sac/Trigger Enabler";
  if (/recurs|graveyard|reanimat|loop|persist|weld/.test(value))
    return "Recursion Loop";
  if (
    /cost reduc|discount|cheat|cascade|free cast|mana accelerator/.test(value)
  )
    return "Cost Reduction / Cheat";
  if (/payoff|finisher|drain|draw|combat|wincon|storm/.test(value))
    return "Payoff Engine";
  if (/token|resource|treasure|food|clue|generator/.test(value))
    return "Token/Resource Generator";
  if (/engine|counter/.test(value)) return "Payoff Engine";
  return "Utility Staple";
}

export function makesItHumFormatForRecord(
  format?: string,
  title = ""
): MakesItHumFormat {
  const value = `${format || ""} ${title}`.toLocaleLowerCase();
  if (/brawlternative/.test(value)) return "Brawlternative";
  if (/precon\s*swerve|swerve/.test(value)) return "Precon Swerve";
  if (/commander|edh/.test(value)) return "Commander";
  if (/battle\s*box|60\s*-?\s*card|zero-cut|zero cut/.test(value))
    return "Battle Box 60-Card";
  return "Archive";
}

const GENERIC_STAPLE_NAMES = new Set([
  "sol ring",
  "arcane signet",
  "command tower",
  "burnished hart",
  "armillary sphere",
  "wayfarer's bauble",
  "traveler's amulet",
  "myriad landscape",
  "evolving wilds",
  "terramorphic expanse",
  "ash barrens",
  "cultivate",
  "kodama's reach",
  "commander's sphere",
  "mind stone",
  "fellwar stone",
  "swiftfoot boots",
]);

export function isMakesItHumGenericStaple(group: MakesItHumCardGroup): boolean {
  return (
    GENERIC_STAPLE_NAMES.has(cardKey(group.card)) ||
    group.records.some(record => record.isGenericStaple === true)
  );
}

export function filterMakesItHumRecords(
  records: MakesItHumRecord[],
  filters: MakesItHumFilters
): MakesItHumCardGroup[] {
  const needle = filters.query.trim().toLocaleLowerCase();
  const filtered = records.filter(record => {
    if (
      filters.excludeGenericStaples &&
      (record.isGenericStaple === true ||
        GENERIC_STAPLE_NAMES.has(cardKey(record.card)))
    )
      return false;
    if (
      filters.role !== "all" &&
      makesItHumRoleForRecord(record.role) !== filters.role
    )
      return false;
    if (
      filters.format !== "all" &&
      makesItHumFormatForRecord(record.deckFormat, record.deckTitle) !==
        filters.format
    )
      return false;
    if (!needle) return true;
    return [
      record.card,
      record.deckTitle,
      record.deckFormat,
      record.deckStatus,
      record.commander,
      record.role,
      record.reason,
      ...(record.mechanics || []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase()
      .includes(needle);
  });
  return groupMakesItHumByCard(filtered).sort((a, b) =>
    compareMakesItHumGroups(a, b, filters.sort)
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
    .map(group => ({
      ...group,
      records: [...group.records].sort((a, b) =>
        a.deckTitle.localeCompare(b.deckTitle)
      ),
    }))
    .sort(
      (a, b) =>
        b.records.length - a.records.length || a.card.localeCompare(b.card)
    );
}

function compareMakesItHumGroups(
  left: MakesItHumCardGroup,
  right: MakesItHumCardGroup,
  sort: MakesItHumSort
): number {
  if (sort === "card-name") return left.card.localeCompare(right.card);
  if (sort === "effect") {
    const leftRole = makesItHumRoleForRecord(left.records[0]?.role);
    const rightRole = makesItHumRoleForRecord(right.records[0]?.role);
    return leftRole.localeCompare(rightRole) || left.card.localeCompare(right.card);
  }
  const usageDifference = left.records.length - right.records.length;
  if (sort === "least-used")
    return usageDifference || left.card.localeCompare(right.card);
  return -usageDifference || left.card.localeCompare(right.card);
}

export function makesItHumForCard(
  records: MakesItHumRecord[],
  cardName: string
): MakesItHumRecord[] {
  const key = cardKey(cardName);
  if (!key) return [];
  return records
    .filter(record => cardKey(record.card) === key)
    .sort((a, b) => a.deckTitle.localeCompare(b.deckTitle));
}

function isValidRole(value: string): value is MakesItHumRole {
  return (MAKES_IT_HUM_ROLES as readonly string[]).includes(value);
}

function isValidFormat(value: string): value is MakesItHumFormat {
  return (MAKES_IT_HUM_FORMATS as readonly string[]).includes(value);
}

function isValidSort(value: string): value is MakesItHumSort {
  return ["most-used", "least-used", "card-name", "effect"].includes(value);
}

export function parseMakesItHumFilters(search: string): MakesItHumFilters {
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search
  );
  const roleValue = params.get("role") || "";
  const formatValue = params.get("format") || "";
  const sortValue = params.get("sort") || "";
  return {
    role: isValidRole(roleValue) ? roleValue : "all",
    format: isValidFormat(formatValue) ? formatValue : "all",
    sort: isValidSort(sortValue) ? sortValue : "most-used",
    // `staples=0` means zero generic staples shown; `1` includes them.
    excludeGenericStaples: params.get("staples") !== "1",
    query: (params.get("q") ?? params.get("card") ?? "").trim(),
  };
}

export function serializeMakesItHumFilters(
  search: string,
  filters: MakesItHumFilters
): string {
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search
  );
  params.delete("card");
  if (filters.role === "all") params.delete("role");
  else params.set("role", filters.role);
  if (filters.format === "all") params.delete("format");
  else params.set("format", filters.format);
  if (filters.sort === "most-used") params.delete("sort");
  else params.set("sort", filters.sort);
  params.set("staples", filters.excludeGenericStaples ? "0" : "1");
  if (filters.query.trim()) params.set("q", filters.query.trim());
  else params.delete("q");
  return params.toString();
}
