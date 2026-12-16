import { PRECON_SWERVE_DECK_GALLERY_ENTRIES } from "@/data/preconSwerveDecks";
import { commanderDecklists, type RawCommanderDeck } from "@/data/commanderDecklists";
import { mtgjsonPreconCatalog, type DiscoveredCommanderDeck } from "@/data/mtgjsonPreconCatalog";

export type DeckGalleryCard = {
  name: string;
  quantity: number;
  printing?: string;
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
    const cardAny = c as { name: string; count?: number; quantity?: number };
    return {
      name: cardAny.name,
      quantity: Number(cardAny.count ?? cardAny.quantity ?? 1) || 1,
    };
  });

  const commanders = Array.isArray(deck.commander) ? deck.commander : [];
  const mainNames = new Set(main.map((c) => c.name.toLowerCase()));
  for (const cmd of commanders) {
    if (cmd?.name && !mainNames.has(cmd.name.toLowerCase())) {
      const cmdCount = Number((cmd as { count?: number }).count ?? 1) || 1;
      main.unshift({ name: cmd.name, quantity: cmdCount });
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
