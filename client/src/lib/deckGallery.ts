import { PRECON_SWERVE_DECK_GALLERY_ENTRIES } from "@/data/preconSwerveDecks";
import { commanderDecklists, type RawCommanderDeck } from "@/data/commanderDecklists";
import { mtgjsonPreconCatalog, type DiscoveredCommanderDeck } from "@/data/mtgjsonPreconCatalog";
import preconColorIdentities from "@/data/preconColorIdentities.json";

export type DeckGalleryCard = {
  name: string;
  quantity: number;
  printing?: string;
  /** Authoritative card metadata when available; source rows remain unmodified. */
  typeLine?: string;
  cmc?: number;
};

export type DeckGallerySourceZones = {
  commander: DeckGalleryCard[];
  maybeboard: DeckGalleryCard[];
};

export type DeckGalleryHelmCard = {
  name: string;
  sourceLocation: "main" | "sideboard" | "commander" | "not_in_source";
  proposedZoneMove: boolean;
};

export type DeckGalleryHelmEvidence = { label: string; url: string };

export type DeckGalleryChildGuess = {
  name: string;
  label: string;
  sourceLocation: "main" | "sideboard" | "not_in_source";
  proposedZoneMove: boolean;
  note: string;
  evidence: DeckGalleryHelmEvidence[];
};

export type DeckGalleryHelm = {
  status: "assigned" | "not_a_commander_deck" | "unconfirmed";
  confidence:
    | "official_precon"
    | "source_commander"
    | "strongly_supported_partner_pair"
    | "best_fit_inferred"
    | "not_applicable"
    | "unconfirmed";
  label: string;
  commanders: DeckGalleryHelmCard[];
  note: string;
  evidence: DeckGalleryHelmEvidence[];
  separateChildGuess?: DeckGalleryChildGuess;
};

export type DeckGalleryEntry = {
  id: string;
  slug?: string;
  title: string;
  commander?: string;
  colors?: string[];
  format?: string;
  setCode?: string;
  setName?: string;
  releaseYear?: number;
  releaseDate?: string | null;
  source?: string;
  category?: string;
  cardCount?: number;
  decklist?: DeckGalleryCard[];
  cards?: DeckGalleryCard[];
  group:
    | "owner_archive_list"
    | "robert_title_credit"
    | "owner_wip_offbeat"
    | "owner_wip_empty";
  creditLine: string;
  savedFormat: string | null;
  displayStatus: string;
  mainCopies: number;
  mainRows: number;
  sideboardCopies: number;
  sideboardRows: number;
  contextualTarget: number | null;
  sourceSectionsOmitted: boolean;
  helm: DeckGalleryHelm;
  main: DeckGalleryCard[];
  sideboard: DeckGalleryCard[];
  sourceZones?: DeckGallerySourceZones;
};

export type DeckGalleryPayload = {
  schemaVersion: number;
  entries: DeckGalleryEntry[];
};

export type DeckGalleryDisplayMeta = {
  formatLabel: string;
  displayStatus: string;
  contextualTarget: number | null;
  vintageOversizeOverride: boolean;
  formatNote: string | null;
};

type ExtendedRawCommanderDeck = RawCommanderDeck & {
  release_date?: string;
  synopsis?: string;
  source_url?: string;
  colors?: string[];
};

function normalizeSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeTitle(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function buildPreconGalleryEntry(
  rawDeck: RawCommanderDeck,
  catalogByKey: Map<string, DiscoveredCommanderDeck>,
  seenSlugs: Set<string>,
  seenTitles: Set<string>
): DeckGalleryEntry | null {
  const deck = rawDeck as ExtendedRawCommanderDeck;
  const setCode = (deck.set_code || "precon").trim();
  const nameSlug = normalizeSlug(deck.name);
  const slug = `precon-${normalizeSlug(setCode)}-${nameSlug}`;
  const normTitle = normalizeTitle(deck.name);

  if (!normTitle || seenSlugs.has(slug) || seenSlugs.has(nameSlug) || seenTitles.has(normTitle)) {
    return null;
  }

  seenSlugs.add(slug);
  seenSlugs.add(nameSlug);
  seenTitles.add(normTitle);

  const catalogMatch = catalogByKey.get(`${setCode.toLowerCase()}|${normTitle}`);
  const releaseDate = deck.release_date || catalogMatch?.releaseDate || null;
  const releaseYearMatch = releaseDate ? releaseDate.match(/^(\d{4})/) : null;
  const releaseYear = releaseYearMatch ? Number(releaseYearMatch[1]) : undefined;
  const setName = deck.set_name || catalogMatch?.setName || setCode.toUpperCase();

  const rawCards = Array.isArray(deck.cards) ? deck.cards : [];
  const main: DeckGalleryCard[] = rawCards.map((c) => {
    const cardAny = c as {
      name: string;
      count?: number;
      quantity?: number;
      type_line?: string;
      cmc?: number;
      manaValue?: number;
    };
    return {
      name: cardAny.name,
      quantity: Number(cardAny.count ?? cardAny.quantity ?? 1) || 1,
      ...(cardAny.type_line ? { typeLine: cardAny.type_line } : {}),
      ...(typeof cardAny.cmc === "number"
        ? { cmc: cardAny.cmc }
        : typeof cardAny.manaValue === "number"
          ? { cmc: cardAny.manaValue }
          : {}),
    };
  });

  const commanders = Array.isArray(deck.commander) ? deck.commander : [];
  const mainNames = new Set(main.map((c) => c.name.toLowerCase()));
  for (const cmd of commanders) {
    if (cmd?.name && !mainNames.has(cmd.name.toLowerCase())) {
      const commanderCard = cmd as {
        count?: number;
        type_line?: string;
        cmc?: number;
        manaValue?: number;
      };
      const cmdCount = Number(commanderCard.count ?? 1) || 1;
      main.unshift({
        name: cmd.name,
        quantity: cmdCount,
        ...(commanderCard.type_line ? { typeLine: commanderCard.type_line } : {}),
        ...(typeof commanderCard.cmc === "number"
          ? { cmc: commanderCard.cmc }
          : typeof commanderCard.manaValue === "number"
            ? { cmc: commanderCard.manaValue }
            : {}),
      });
      mainNames.add(cmd.name.toLowerCase());
    }
  }

  const mainCopies = main.reduce((sum, c) => sum + c.quantity, 0);
  const mainRows = main.length;
  const commanderLabel = commanders
    .map((c) => c.name)
    .filter(Boolean)
    .join(" // ");

  return {
    id: slug,
    slug,
    title: deck.name,
    commander: commanderLabel || undefined,
    colors: Array.isArray(deck.colors) ? deck.colors : [],
    format: "Commander",
    setCode: setCode.toUpperCase(),
    setName,
    releaseYear,
    releaseDate,
    source: "commanderDecklists",
    category: "precon",
    cardCount: mainCopies,
    decklist: main,
    cards: main,
    group: "owner_archive_list",
    creditLine: `Official Commander Precon · ${setName} (${setCode.toUpperCase()}${releaseYear ? ` · ${releaseYear}` : ""})`,
    savedFormat: "Commander",
    displayStatus: "Official Precon",
    mainCopies,
    mainRows,
    sideboardCopies: 0,
    sideboardRows: 0,
    contextualTarget: 100,
    sourceSectionsOmitted: false,
    helm: {
      status: commanders.length > 0 ? "assigned" : "unconfirmed",
      confidence: "official_precon",
      label: commanderLabel || deck.name,
      commanders: commanders.map((c) => ({
        name: c.name,
        sourceLocation: "main" as const,
        proposedZoneMove: false,
      })),
      note:
        deck.synopsis ||
        `Official Commander Precon from ${setName} (${setCode.toUpperCase()}).`,
      evidence: deck.source_url
        ? [{ label: "MTGJSON Precon Source", url: deck.source_url }]
        : [],
    },
    main,
    sideboard: [],
  };
}

export async function loadDeckGallery(
  fetcher: typeof fetch = fetch
): Promise<DeckGalleryPayload> {
  const response = await fetcher("/data/deck-gallery.json?v=20261206", {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok)
    throw new Error(`Deck Gallery data request failed (${response.status}).`);
  const payload = (await response.json()) as DeckGalleryPayload;
  if (!payload || !Array.isArray(payload.entries))
    throw new Error("Deck Gallery data is not in the expected format.");

  const swerveIds = new Set(PRECON_SWERVE_DECK_GALLERY_ENTRIES.map((e) => e.id));
  const curatedEntries: DeckGalleryEntry[] = [
    ...PRECON_SWERVE_DECK_GALLERY_ENTRIES,
    ...payload.entries.filter((e) => !swerveIds.has(e.id)),
  ];

  const seenSlugs = new Set<string>();
  const seenTitles = new Set<string>();
  for (const entry of curatedEntries) {
    seenSlugs.add(normalizeSlug(entry.slug || entry.id));
    seenSlugs.add(normalizeSlug(entry.id));
    seenTitles.add(normalizeTitle(entry.title));
  }

  const catalogByKey = new Map(
    mtgjsonPreconCatalog.decks.map((d) => [
      `${d.code.trim().toLowerCase()}|${normalizeTitle(d.name)}`,
      d,
    ])
  );

  const preconEntries: DeckGalleryEntry[] = [];
  for (const deck of commanderDecklists) {
    const entry = buildPreconGalleryEntry(deck, catalogByKey, seenSlugs, seenTitles);
    if (entry) preconEntries.push(entry);
  }

  return {
    schemaVersion: payload.schemaVersion,
    entries: [...curatedEntries, ...preconEntries],
  };
}

/**
 * Deckbox's saved format label is retained as source metadata. Kris clarified that
 * Vintage-tagged lists with more than 100 main-card copies are oversized Commander
 * builds, so the public display uses a 100-card Commander context without changing
 * any title, card row, quantity, order, or sideboard.
 */
export function getDeckGalleryDisplayMeta(
  entry: DeckGalleryEntry
): DeckGalleryDisplayMeta {
  const vintageOversizeOverride =
    entry.savedFormat?.trim().toLowerCase() === "vintage" &&
    entry.mainCopies > 100;
  return {
    formatLabel: vintageOversizeOverride
      ? "Commander · oversized"
      : entry.savedFormat || "Format not specified",
    displayStatus: vintageOversizeOverride
      ? "Over target · candidate pool"
      : entry.displayStatus,
    contextualTarget: vintageOversizeOverride ? 100 : entry.contextualTarget,
    vintageOversizeOverride,
    formatNote: vintageOversizeOverride
      ? `Deckbox saved this as Vintage. Kris notes that this ${entry.mainCopies}-main-card list is an oversized Commander build; its source card rows are unchanged.`
      : null,
  };
}

export function isDeckGalleryWip(entry: DeckGalleryEntry): boolean {
  const status = getDeckGalleryDisplayMeta(entry).displayStatus;
  return (
    status === "Below contextual target" ||
    status === "Over target · candidate pool" ||
    status === "WIP / offbeat source list" ||
    status === "Empty source list"
  );
}

export type DeckGallerySimilarityMatch = {
  candidate: DeckGalleryEntry;
  candMeta: DeckGalleryDisplayMeta;
  score: number;
};

const GALLERY_COLOR_ORDER = ["W", "U", "B", "R", "G"] as const;
const GALLERY_COLOR_NAMES: Record<string, string> = {
  WHITE: "W",
  BLUE: "U",
  BLACK: "B",
  RED: "R",
  GREEN: "G",
};
const GENERIC_SIMILARITY_TAGS = new Set([
  "commander",
  "deck",
  "magic",
  "mtg",
  "constructed",
]);

function knownColors(value: unknown): Set<string> {
  const values = Array.isArray(value) ? value : typeof value === "string" ? [value] : [];
  const colors = new Set<string>();
  for (const raw of values) {
    if (typeof raw !== "string") continue;
    const normalized = raw.trim().toUpperCase();
    if (!normalized) continue;
    if (/^[WUBRG]+$/.test(normalized)) {
      for (const color of normalized) colors.add(color);
      continue;
    }
    for (const token of normalized.split(/[^A-Z]+/).filter(Boolean)) {
      const color = GALLERY_COLOR_ORDER.includes(token as (typeof GALLERY_COLOR_ORDER)[number])
        ? token
        : GALLERY_COLOR_NAMES[token];
      if (color) colors.add(color);
    }
  }
  return colors;
}

function relevantTags(value: unknown): Set<string> {
  if (!Array.isArray(value)) return new Set();
  return new Set(
    value
      .filter((tag): tag is string => typeof tag === "string")
      .map((tag) => tag.trim().toLowerCase())
      .filter((tag) => tag.length > 0 && !GENERIC_SIMILARITY_TAGS.has(tag))
  );
}

type PreconColorIdentityRecord = {
  deckName: string;
  commanderNames: string[];
  colorIdentity: string[];
};

function addNormalizedNames(names: Set<string>, value: string | undefined): void {
  if (!value) return;
  for (const name of value.split("//")) {
    const normalized = normalizeTitle(name);
    if (normalized) names.add(normalized);
  }
}

const PRECON_COLORS_BY_NAME = new Map<string, Set<string>>();
for (const record of Object.values(preconColorIdentities.records) as PreconColorIdentityRecord[]) {
  const colors = knownColors(record.colorIdentity);
  if (colors.size === 0) continue;
  const names = new Set<string>();
  addNormalizedNames(names, record.deckName);
  for (const commanderName of record.commanderNames) addNormalizedNames(names, commanderName);
  names.forEach((name) => PRECON_COLORS_BY_NAME.set(name, colors));
}

function resolvedColors(entry: DeckGalleryEntry): Set<string> {
  const colors = knownColors(entry.colors);
  if (colors.size > 0) return colors;

  const names = new Set<string>();
  addNormalizedNames(names, entry.title);
  addNormalizedNames(names, entry.commander);
  for (const commander of entry.helm.commanders) addNormalizedNames(names, commander.name);
  let identity: Set<string> | undefined;
  names.forEach((name) => {
    if (!identity) identity = PRECON_COLORS_BY_NAME.get(name);
  });
  return identity ?? colors;
}

function hasExplicitColorMetadata(entry: DeckGalleryEntry): boolean {
  return (entry as DeckGalleryEntry & { colors?: unknown }).colors != null;
}

function isPrecon(entry: DeckGalleryEntry): boolean {
  return (
    entry.category?.trim().toLowerCase() === "precon" ||
    entry.source?.trim() === "commanderDecklists"
  );
}

function releaseYear(entry: DeckGalleryEntry): number | null {
  if (typeof entry.releaseYear === "number" && Number.isFinite(entry.releaseYear)) {
    return entry.releaseYear;
  }
  const match = entry.releaseDate?.match(/^(\d{4})/);
  return match ? Number(match[1]) : null;
}

function normalizedFormat(entry: DeckGalleryEntry): string {
  const extended = entry as DeckGalleryEntry & { tags?: string[]; format?: string };
  const format = String(
    extended.format || entry.savedFormat || getDeckGalleryDisplayMeta(entry).formatLabel || ""
  ).trim().toLowerCase();
  return format === "format not specified" ? "" : format;
}

/**
 * Rank decks by known color overlap or shared non-generic tags. Use a same-format
 * precon fallback only when color metadata is absent and there are no relevant tags.
 */
export function getDeckGallerySimilarDecks(
  entry: DeckGalleryEntry,
  galleryEntries: DeckGalleryEntry[],
  limit = 3
): DeckGallerySimilarityMatch[] {
  const base = entry as DeckGalleryEntry & { tags?: string[]; format?: string };
  const baseColors = resolvedColors(base);
  const baseTags = relevantTags(base.tags);
  const candidates = galleryEntries.filter((candidate) => candidate.id !== entry.id);

  const evidenceMatches = candidates
    .map((candidate) => {
      const extended = candidate as DeckGalleryEntry & { tags?: string[] };
      const candidateColors = resolvedColors(candidate);
      const candidateTags = relevantTags(extended.tags);
      let score = 0;
      if (baseColors.size > 0 && candidateColors.size > 0) {
        baseColors.forEach((color) => {
          if (candidateColors.has(color)) score += 3;
        });
      }
      if (baseTags.size > 0 && candidateTags.size > 0) {
        baseTags.forEach((tag) => {
          if (candidateTags.has(tag)) score += 2;
        });
      }
      return { candidate, candMeta: getDeckGalleryDisplayMeta(candidate), score };
    })
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score || left.candidate.title.localeCompare(right.candidate.title));

  if (evidenceMatches.length > 0) return evidenceMatches.slice(0, Math.max(0, limit));

  if (baseColors.size > 0 || baseTags.size > 0 || hasExplicitColorMetadata(entry)) return [];

  const baseFormat = normalizedFormat(entry);
  if (!baseFormat) return [];
  const baseYear = releaseYear(entry);
  return candidates
    .filter((candidate) => isPrecon(candidate) && normalizedFormat(candidate) === baseFormat)
    .map((candidate) => ({ candidate, candMeta: getDeckGalleryDisplayMeta(candidate), score: 1 }))
    .sort((left, right) => {
      const leftYear = releaseYear(left.candidate);
      const rightYear = releaseYear(right.candidate);
      if (baseYear !== null) {
        if (leftYear !== null && rightYear !== null) {
          const distance = Math.abs(leftYear - baseYear) - Math.abs(rightYear - baseYear);
          if (distance !== 0) return distance;
        } else if (leftYear !== null) {
          return -1;
        } else if (rightYear !== null) {
          return 1;
        }
      } else if (leftYear !== null && rightYear !== null && leftYear !== rightYear) {
        return rightYear - leftYear;
      } else if (leftYear !== null) {
        return -1;
      } else if (rightYear !== null) {
        return 1;
      }
      return left.candidate.title.localeCompare(right.candidate.title);
    })
    .slice(0, Math.max(0, limit));
}
