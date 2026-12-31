export type MyBuildStatus = "complete" | "in_brewery";

export function myBuildStatusLabel(status: MyBuildStatus): string {
  return status === "complete" ? "Complete · upgrade paths open" : "In the Brewery";
}

export type MyBuildCardRow = {
  name: string;
  quantity: number;
  [key: string]: unknown;
};

export type MyBuildEntry = {
  id: string;
  title: string;
  commander: string;
  status: MyBuildStatus;
  statusLabel: string;
  syncScope?: "manual";
  sourceRecord: Record<string, unknown>;
};

export type MyBuildBundle = {
  schemaVersion: 1;
  privacy: "private-local-only";
  title: string;
  entries: MyBuildEntry[];
};

export type PrivateMyStuffLocalState = {
  schemaVersion: 1;
  privacy: "private-local-only";
  builds: MyBuildBundle | null;
  commanders: string[];
};

export type PrivateCommanderLinksBundle = {
  schemaVersion: 1;
  privacy: "private-local-only";
  commanders: string[];
};

export type MyBuildLink = {
  label: string;
  href: string;
  external: boolean;
};

export const PRIVATE_MY_BUILDS_STORAGE_KEY = "mtg_tracker_private_my_builds_v1";
export const PRIVATE_COMMANDER_LINKS_STORAGE_KEY = "mtg_tracker_private_commander_links_v1";
export const PRIVATE_MY_STUFF_LOCAL_STATE_KEY = "mtg_tracker_private_my_stuff_local_v1";
const MAX_IMPORT_CHARS = 10_000_000;
const MAX_COMMANDER_LINKS = 200;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const isShortString = (value: unknown, max = 500): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;

function isCardRow(value: unknown): value is MyBuildCardRow {
  return isRecord(value)
    && isShortString(value.name, 300)
    && Number.isSafeInteger(value.quantity)
    && Number(value.quantity) > 0
    && Number(value.quantity) <= 100_000;
}

function isEntry(value: unknown): value is MyBuildEntry {
  if (!isRecord(value)) return false;
  if (!isShortString(value.id, 120) || !isShortString(value.title, 300)) return false;
  if (!isShortString(value.commander, 300) || !isShortString(value.statusLabel, 300)) return false;
  if (value.status !== "complete" && value.status !== "in_brewery") return false;
  if (value.syncScope !== undefined && value.syncScope !== "manual") return false;
  if (!isRecord(value.sourceRecord) || !Array.isArray(value.sourceRecord.main)) return false;
  if (!value.sourceRecord.main.every(isCardRow)) return false;
  return value.sourceRecord.sideboard === undefined
    || (Array.isArray(value.sourceRecord.sideboard) && value.sourceRecord.sideboard.every(isCardRow));
}

export function isMyBuildBundle(value: unknown): value is MyBuildBundle {
  if (!isRecord(value) || value.schemaVersion !== 1 || value.privacy !== "private-local-only") return false;
  if (!isShortString(value.title, 300) || !Array.isArray(value.entries) || value.entries.length > 200) return false;
  if (!value.entries.every(isEntry)) return false;
  const ids = value.entries.map((entry) => (entry as MyBuildEntry).id);
  return new Set(ids).size === ids.length;
}

export function parseMyBuildsBundle(text: string): MyBuildBundle {
  if (text.length > MAX_IMPORT_CHARS) {
    throw new Error("This file is too large to load as a My Builds backup.");
  }
  let value: unknown;
  try {
    value = JSON.parse(text) as unknown;
  } catch {
    throw new Error("This file is not valid JSON. Choose a private My Builds bundle.");
  }
  if (!isMyBuildBundle(value)) {
    throw new Error("This file is not a supported My Builds bundle, or it contains invalid list data.");
  }
  return value;
}

function browserStorage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function loadPrivateMyBuildsBundle(storage = browserStorage()): MyBuildBundle | null {
  return loadPrivateMyStuffLocalState(storage).builds;
}

function loadLegacyMyBuildsBundle(storage: StorageLike): MyBuildBundle | null {
  try {
    const raw = storage.getItem(PRIVATE_MY_BUILDS_STORAGE_KEY);
    return raw ? parseMyBuildsBundle(raw) : null;
  } catch {
    return null;
  }
}

function loadLegacyCommanderNames(storage: StorageLike): string[] {
  try {
    const raw = storage.getItem(PRIVATE_COMMANDER_LINKS_STORAGE_KEY);
    return raw ? parsePrivateCommanderLinksBundle(raw).commanders : [];
  } catch {
    return [];
  }
}

export function loadPrivateMyStuffLocalState(storage = browserStorage()): PrivateMyStuffLocalState {
  const empty: PrivateMyStuffLocalState = { schemaVersion: 1, privacy: "private-local-only", builds: null, commanders: [] };
  if (!storage) return empty;
  try {
    const raw = storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY);
    if (raw) {
      const value: unknown = JSON.parse(raw);
      if (isRecord(value) && value.schemaVersion === 1 && value.privacy === "private-local-only"
        && (value.builds === null || isMyBuildBundle(value.builds)) && Array.isArray(value.commanders)) {
        const rawCommanders = value.commanders;
        const commanders = normalizeCommanderNames(rawCommanders);
        if (commanders.length === rawCommanders.length
          && commanders.every((name, index) => name === rawCommanders[index])) {
          return { schemaVersion: 1, privacy: "private-local-only", builds: value.builds as MyBuildBundle | null, commanders };
        }
      }
    }
  } catch {
    // Fall back to the two pre-existing dedicated My Stuff keys.
  }
  return {
    schemaVersion: 1,
    privacy: "private-local-only",
    builds: loadLegacyMyBuildsBundle(storage),
    commanders: loadLegacyCommanderNames(storage),
  };
}

export function savePrivateMyStuffLocalState(state: Pick<PrivateMyStuffLocalState, "builds" | "commanders">, storage = browserStorage()): PrivateMyStuffLocalState {
  if (!storage) throw new Error("Browser-local storage is not available.");
  if (state.builds !== null && !isMyBuildBundle(state.builds)) throw new Error("The My Builds bundle failed validation and was not saved.");
  const next: PrivateMyStuffLocalState = {
    schemaVersion: 1,
    privacy: "private-local-only",
    builds: state.builds,
    commanders: normalizeCommanderNames(state.commanders),
  };
  storage.setItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY, JSON.stringify(next));
  return next;
}

export function savePrivateMyBuildsBundle(bundle: MyBuildBundle, storage = browserStorage()): void {
  if (!isMyBuildBundle(bundle)) throw new Error("The My Builds bundle failed validation and was not saved.");
  const current = loadPrivateMyStuffLocalState(storage);
  savePrivateMyStuffLocalState({ builds: bundle, commanders: current.commanders }, storage);
}

export function localizeImportedMyBuildBundle(incoming: MyBuildBundle): MyBuildBundle {
  if (!isMyBuildBundle(incoming)) throw new Error("The incoming My Builds bundle failed validation.");
  return {
    ...incoming,
    entries: incoming.entries.map(({ syncScope: _syncScope, ...entry }) => entry),
  };
}

export function mergePrivateMyBuildBundles(
  current: MyBuildBundle | null,
  incoming: MyBuildBundle,
): { bundle: MyBuildBundle; addedCount: number; refreshedCount: number } {
  if (current && !isMyBuildBundle(current)) throw new Error("The current My Builds copy failed validation.");
  if (!isMyBuildBundle(incoming)) throw new Error("The incoming My Builds bundle failed validation.");

  const imported = localizeImportedMyBuildBundle(incoming);
  const merged = new Map<string, MyBuildEntry>((current?.entries ?? []).map((entry) => [entry.id, entry]));
  let addedCount = 0;
  let refreshedCount = 0;
  for (const importedEntry of imported.entries) {
    const entry = importedEntry;
    if (merged.has(entry.id)) refreshedCount += 1;
    else addedCount += 1;
    merged.set(entry.id, importedEntry);
  }
  return {
    bundle: {
      schemaVersion: 1,
      privacy: "private-local-only",
      title: current?.title ?? incoming.title,
      entries: Array.from(merged.values()),
    },
    addedCount,
    refreshedCount,
  };
}

export function getMyBuildCommanderNames(bundle: MyBuildBundle): string[] {
  if (!isMyBuildBundle(bundle)) throw new Error("The My Builds bundle failed validation.");
  return normalizeCommanderNames(bundle.entries.map((entry) => entry.commander));
}

export function clearPrivateMyBuildsBundle(storage = browserStorage()): void {
  if (!storage) return;
  const current = loadPrivateMyStuffLocalState(storage);
  savePrivateMyStuffLocalState({ builds: null, commanders: current.commanders }, storage);
  try {
    storage.removeItem(PRIVATE_MY_BUILDS_STORAGE_KEY);
  } catch {
    // The combined My Stuff snapshot is authoritative after its single-key write.
  }
}

export function getMyBuildCards(
  record: Record<string, unknown>,
  zone: "main" | "sideboard" | "commander" | "maybeboard",
): MyBuildCardRow[] {
  const sourceZones = isRecord(record.sourceZones) ? record.sourceZones : null;
  const value = zone === "commander" || zone === "maybeboard"
    ? sourceZones?.[zone] ?? record[zone]
    : record[zone];
  return Array.isArray(value) && value.every(isCardRow) ? value : [];
}

export function getMyBuildLinks(record: Record<string, unknown>): MyBuildLink[] {
  const links: MyBuildLink[] = [];
  const seen = new Set<string>();
  const add = (label: unknown, rawHref: unknown) => {
    if (!isShortString(rawHref, 2_000)) return;
    const href = rawHref.trim();
    const isInternal = href.startsWith("/")
      && !href.startsWith("//")
      && !href.includes("\\")
      && !href.split("/").includes("..");
    let isExternal = false;
    if (!isInternal) {
      try {
        const parsed = new URL(href);
        isExternal = parsed.protocol === "https:" && !parsed.username && !parsed.password;
      } catch {
        return;
      }
      if (!isExternal) return;
    }
    if (seen.has(href)) return;
    seen.add(href);
    links.push({
      label: isShortString(label, 300) ? label.trim() : (isInternal ? "Open related page" : "Open source list"),
      href,
      external: isExternal,
    });
  };

  add("Open parent archive build", record.parentHref);
  if (Array.isArray(record.relatedPublicBuilds)) {
    for (const value of record.relatedPublicBuilds) {
      if (!isRecord(value)) continue;
      const title = isShortString(value.title, 300) ? value.title.trim() : "Related public build";
      const relation = isShortString(value.relation, 200) ? ` · ${value.relation.trim()}` : "";
      add(`${title}${relation}`, value.publicHref);
    }
  }
  if (Array.isArray(record.links)) {
    for (const value of record.links) {
      if (!isRecord(value)) continue;
      add(value.label, value.href);
    }
  }
  add("Open source list", record.sourceUrl);
  return links;
}

export function getMyBuildNotes(record: Record<string, unknown>): Array<{ label: string; value: string }> {
  const fields: Array<[string, string]> = [
    ["description", "Description"],
    ["note", "Concept note"],
    ["sourceNote", "Source note"],
    ["sourceCompletenessNote", "Source completeness"],
    ["attributionNote", "Attribution note"],
  ];
  return fields.flatMap(([key, label]) => {
    const value = record[key];
    return isShortString(value, 10_000) ? [{ label, value: value.trim() }] : [];
  });
}

function normalizeCommanderNames(names: unknown): string[] {
  if (!Array.isArray(names) || names.length > MAX_COMMANDER_LINKS) {
    throw new Error("The commander list is not in the supported format.");
  }
  const unique = new Map<string, string>();
  for (const value of names) {
    if (!isShortString(value, 300)) throw new Error("Commander names must be non-empty text under 300 characters.");
    const name = value.trim();
    const key = name.toLocaleLowerCase();
    if (!unique.has(key)) unique.set(key, name);
  }
  if (unique.size > MAX_COMMANDER_LINKS) throw new Error("The commander list has too many entries.");
  return Array.from(unique.values());
}

export function isPrivateCommanderLinksBundle(value: unknown): value is PrivateCommanderLinksBundle {
  if (!isRecord(value) || value.schemaVersion !== 1 || value.privacy !== "private-local-only") return false;
  const commanders = value.commanders;
  if (!Array.isArray(commanders)) return false;
  try {
    const normalized = normalizeCommanderNames(commanders);
    return normalized.length === commanders.length
      && normalized.every((name, index) => name === commanders[index]);
  } catch {
    return false;
  }
}

export function parsePrivateCommanderLinksBundle(text: string): PrivateCommanderLinksBundle {
  if (text.length > MAX_IMPORT_CHARS) throw new Error("This file is too large to load as a commander-link backup.");
  let value: unknown;
  try {
    value = JSON.parse(text) as unknown;
  } catch {
    throw new Error("This file is not valid JSON.");
  }
  if (!isPrivateCommanderLinksBundle(value)) throw new Error("This is not a supported private commander-link bundle.");
  return value;
}

export function loadPrivateCommanderLinks(storage = browserStorage()): PrivateCommanderLinksBundle {
  return { schemaVersion: 1, privacy: "private-local-only", commanders: loadPrivateMyStuffLocalState(storage).commanders };
}

export function savePrivateCommanderLinks(
  commanders: unknown,
  storage = browserStorage(),
): PrivateCommanderLinksBundle {
  if (!storage) throw new Error("Browser-local storage is not available.");
  const bundle: PrivateCommanderLinksBundle = {
    schemaVersion: 1,
    privacy: "private-local-only",
    commanders: normalizeCommanderNames(commanders),
  };
  const current = loadPrivateMyStuffLocalState(storage);
  savePrivateMyStuffLocalState({ builds: current.builds, commanders: bundle.commanders }, storage);
  try {
    storage.removeItem(PRIVATE_COMMANDER_LINKS_STORAGE_KEY);
  } catch {
    // The combined My Stuff snapshot is authoritative after its single-key write.
  }
  return bundle;
}

export function addPrivateCommanderLinks(
  names: unknown,
  storage = browserStorage(),
): { bundle: PrivateCommanderLinksBundle; addedCount: number } {
  const incoming = normalizeCommanderNames(names);
  const current = loadPrivateCommanderLinks(storage);
  const seen = new Set(current.commanders.map((name) => name.toLocaleLowerCase()));
  const additions = incoming.filter((name) => !seen.has(name.toLocaleLowerCase()));
  return {
    bundle: savePrivateCommanderLinks([...current.commanders, ...additions], storage),
    addedCount: additions.length,
  };
}

export function removePrivateCommanderLink(name: string, storage = browserStorage()): PrivateCommanderLinksBundle {
  const normalized = name.trim().toLocaleLowerCase();
  const current = loadPrivateCommanderLinks(storage);
  return savePrivateCommanderLinks(
    current.commanders.filter((saved) => saved.toLocaleLowerCase() !== normalized),
    storage,
  );
}

export function parseCommanderNamesFromBrowserBackup(text: string): string[] {
  if (text.length > MAX_IMPORT_CHARS) throw new Error("This browser backup is too large to read.");
  let backup: unknown;
  try {
    backup = JSON.parse(text) as unknown;
  } catch {
    throw new Error("This file is not valid JSON.");
  }
  if (!isRecord(backup) || typeof backup["mtgtracker-recent-decks"] !== "string") {
    throw new Error("This file does not contain recent Deck Gallery navigation records.");
  }
  let recent: unknown;
  try {
    recent = JSON.parse(backup["mtgtracker-recent-decks"] as string) as unknown;
  } catch {
    throw new Error("The recent-deck records in this backup are not valid JSON.");
  }
  if (!Array.isArray(recent) || recent.length > MAX_COMMANDER_LINKS) {
    throw new Error("The recent-deck records are not in the supported format.");
  }
  const names: string[] = [];
  for (const row of recent) {
    if (!isRecord(row) || typeof row.commander !== "string") continue;
    names.push(...row.commander.split(/\s+\/\/\s+/).map((name) => name.trim()).filter(Boolean));
  }
  const normalized = normalizeCommanderNames(names);
  if (!normalized.length) throw new Error("No commander names were found in the recent-deck records.");
  return normalized;
}

export function createManualMyBuildEntry(
  title: string,
  commander: string,
  status: MyBuildStatus = "in_brewery",
): MyBuildEntry {
  const cleanTitle = title.trim();
  const cleanCommander = commander.trim();
  if (!isShortString(cleanTitle, 300) || !isShortString(cleanCommander, 300)) {
    throw new Error("Add a build title and commander name under 300 characters.");
  }
  if (status !== "complete" && status !== "in_brewery") throw new Error("Choose a supported build status.");
  const id = typeof globalThis.crypto?.randomUUID === "function"
    ? globalThis.crypto.randomUUID()
    : `manual-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return {
    id,
    title: cleanTitle,
    commander: cleanCommander,
    status,
    statusLabel: myBuildStatusLabel(status),
    syncScope: "manual",
    sourceRecord: { main: [], sideboard: [], commander: [], maybeboard: [], links: [] },
  };
}

function withMyBuildCards(
  entry: MyBuildEntry,
  zone: "main" | "sideboard" | "commander" | "maybeboard",
  cards: MyBuildCardRow[],
): MyBuildEntry {
  const sourceRecord: Record<string, unknown> = { ...entry.sourceRecord };
  if (zone === "commander" || zone === "maybeboard") {
    const sourceZones = isRecord(sourceRecord.sourceZones) ? sourceRecord.sourceZones : {};
    sourceRecord.sourceZones = { ...sourceZones, [zone]: cards };
  } else {
    sourceRecord[zone] = cards;
  }
  return { ...entry, sourceRecord };
}

export function addCardToMyBuildEntry(
  entry: MyBuildEntry,
  zone: "main" | "sideboard" | "commander" | "maybeboard",
  name: string,
  quantity: number,
): MyBuildEntry {
  if (!isEntry(entry)) throw new Error("This My Stuff build failed validation and was not changed.");
  const cleanName = name.trim();
  if (!isShortString(cleanName, 300)) throw new Error("Add a card name under 300 characters.");
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100_000) {
    throw new Error("Card quantity must be a whole number from 1 to 100,000.");
  }
  const cards = [...getMyBuildCards(entry.sourceRecord, zone)];
  const existingIndex = cards.findIndex((card) => card.name.toLocaleLowerCase() === cleanName.toLocaleLowerCase());
  if (existingIndex >= 0) {
    const nextQuantity = cards[existingIndex].quantity + quantity;
    if (nextQuantity > 100_000) throw new Error("That card row would exceed 100,000 copies.");
    cards[existingIndex] = { name: cards[existingIndex].name, quantity: nextQuantity };
  } else {
    if (cards.length >= 1000) throw new Error("This section has reached the 1,000-row limit.");
    cards.push({ name: cleanName, quantity });
  }

  return withMyBuildCards(entry, zone, cards);
}

export function decrementMyBuildCardInEntry(
  entry: MyBuildEntry,
  zone: "main" | "sideboard" | "commander" | "maybeboard",
  name: string,
): MyBuildEntry {
  if (!isEntry(entry)) throw new Error("This My Stuff build failed validation and was not changed.");
  const normalizedName = name.trim().toLocaleLowerCase();
  const cards = [...getMyBuildCards(entry.sourceRecord, zone)];
  const index = cards.findIndex((card) => card.name.toLocaleLowerCase() === normalizedName);
  if (index < 0) return entry;
  if (cards[index].quantity <= 1) cards.splice(index, 1);
  else cards[index] = { name: cards[index].name, quantity: cards[index].quantity - 1 };
  return withMyBuildCards(entry, zone, cards);
}

export function countMyBuildCopies(cards: readonly MyBuildCardRow[]): number {
  return cards.reduce((sum, card) => sum + card.quantity, 0);
}
