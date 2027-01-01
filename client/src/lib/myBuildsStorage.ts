export type MyBuildStatus = "complete" | "in_brewery";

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
  sourceRecord: Record<string, unknown>;
};

export type MyBuildBundle = {
  schemaVersion: 1;
  privacy: "private-local-only";
  title: string;
  entries: MyBuildEntry[];
};

export const PRIVATE_MY_BUILDS_STORAGE_KEY = "mtg_tracker_private_my_builds_v1";
const MAX_IMPORT_CHARS = 10_000_000;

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
  if (!storage) return null;
  try {
    const raw = storage.getItem(PRIVATE_MY_BUILDS_STORAGE_KEY);
    return raw ? parseMyBuildsBundle(raw) : null;
  } catch {
    return null;
  }
}

export function savePrivateMyBuildsBundle(bundle: MyBuildBundle, storage = browserStorage()): void {
  if (!storage) throw new Error("Browser-local storage is not available.");
  if (!isMyBuildBundle(bundle)) throw new Error("The My Builds bundle failed validation and was not saved.");
  storage.setItem(PRIVATE_MY_BUILDS_STORAGE_KEY, JSON.stringify(bundle));
}

export function clearPrivateMyBuildsBundle(storage = browserStorage()): void {
  storage?.removeItem(PRIVATE_MY_BUILDS_STORAGE_KEY);
}

export function getMyBuildCards(record: Record<string, unknown>, zone: "main" | "sideboard"): MyBuildCardRow[] {
  const value = record[zone];
  return Array.isArray(value) && value.every(isCardRow) ? value : [];
}

export function countMyBuildCopies(cards: readonly MyBuildCardRow[]): number {
  return cards.reduce((sum, card) => sum + card.quantity, 0);
}
