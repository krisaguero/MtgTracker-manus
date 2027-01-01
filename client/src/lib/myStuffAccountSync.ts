import {
  getMyBuildCards,
  loadPrivateMyStuffLocalState,
  myBuildStatusLabel,
  savePrivateMyStuffLocalState,
  PRIVATE_MY_STUFF_LOCAL_STATE_KEY,
  type MyBuildBundle,
  type MyBuildEntry,
  type StorageLike,
} from "@/lib/myBuildsStorage";
import {
  loadOwnedCollectionForSync,
  OWNED_COLLECTION_STORAGE_KEY,
  replaceOwnedCollectionStrict,
  type CollectionStorageLike,
  type OwnedCard,
} from "@/lib/manaboxParser";
import {
  getAuthorizedSupabaseSession,
  type SupabasePublicConfig,
  type SupabaseSyncDependencies,
} from "@/lib/supabaseWorkspaceSync";

export const MY_STUFF_SYNC_META_KEY = "mtg_tracker_private_my_stuff_sync_meta_v1";
export const MY_STUFF_SYNC_SCHEMA_VERSION = 2 as const;

export type MyStuffCardZone = "main" | "sideboard" | "commander" | "maybeboard";

export type MyStuffSyncPayload = {
  commanderNames: string[];
  builds: Array<{
    id: string;
    title: string;
    commander: string;
    status: "complete" | "in_brewery";
    cards: Array<{ zone: MyStuffCardZone; name: string; quantity: number }>;
  }>;
  collection: MyStuffCollectionCard[];
};

export type MyStuffCollectionCard = {
  name: string;
  quantity: number;
  finish: string;
  language: string;
  scryfallId?: string;
  setCode?: string;
  collectorNumber?: string;
};

export type MyStuffSyncRow = {
  schema_version: 2;
  payload: MyStuffSyncPayload;
  revision: number;
  updated_at: string;
};

export type MyStuffSyncMetadata = {
  ownerId: string;
  revision: number;
  payloadHash: string;
};

export type MyStuffSyncDependencies = SupabaseSyncDependencies;

const MAX_COMMANDERS = 200;
const MAX_BUILDS = 200;
const MAX_CARDS_PER_BUILD = 1000;
const MAX_COLLECTION_ROWS = 50_000;
const MAX_SYNC_PAYLOAD_BYTES = 5_000_000;
const ALLOWED_ZONES = new Set<MyStuffCardZone>(["main", "sideboard", "commander", "maybeboard"]);
const defaultDependencies = (): MyStuffSyncDependencies => ({
  localStorage: window.localStorage,
  sessionStorage: window.sessionStorage,
  fetcher: fetch,
  now: () => Date.now(),
});

function isSyncCardRow(value: unknown): value is { name: string; quantity: number } {
  return isRecord(value)
    && typeof value.name === "string"
    && value.name.trim().length > 0
    && value.name.length <= 300
    && typeof value.quantity === "number"
    && Number.isSafeInteger(value.quantity)
    && value.quantity >= 1
    && value.quantity <= 100_000;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, expected: readonly string[]): boolean {
  const keys = Object.keys(value).sort();
  const wanted = [...expected].sort();
  return keys.length === wanted.length && keys.every((key, index) => key === wanted[index]);
}

function uniqueNames(values: readonly string[]): string[] {
  const result = new Map<string, string>();
  for (const raw of values) {
    const name = raw.trim();
    if (!name) continue;
    const key = name.toLocaleLowerCase("en-US");
    if (!result.has(key)) result.set(key, name);
  }
  return Array.from(result.values());
}

function normalizeCollectionFinish(value: unknown): string {
  if (value !== undefined && typeof value !== "string") throw new Error("A local collection finish failed validation. Your browser copy is unchanged.");
  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (["no", "false", "n", "normal", "nonfoil", "non-foil", "regular"].includes(normalized)) return "normal";
  if (["yes", "true", "y", "foil"].includes(normalized)) return "foil";
  return normalized || "normal";
}

function normalizeCollectionLanguage(value: unknown): string {
  if (value !== undefined && typeof value !== "string") throw new Error("A local collection language failed validation. Your browser copy is unchanged.");
  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
  const aliases: Record<string, string> = {
    english: "en", eng: "en", french: "fr", "français": "fr", german: "de", deutsch: "de",
    japanese: "ja", spanish: "es", italian: "it", portuguese: "pt", korean: "ko", russian: "ru",
  };
  return aliases[normalized] || normalized || "en";
}

function normalizeOptionalIdentity(value: unknown, label: string, transform: (text: string) => string = (text) => text): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") throw new Error(`A local collection ${label} failed validation. Your browser copy is unchanged.`);
  const normalized = value.trim();
  return normalized ? transform(normalized) : undefined;
}

function collectionCardKey(card: MyStuffCollectionCard): string {
  const printing = card.scryfallId
    ? `scryfall:${card.scryfallId}`
    : `printing:${card.name.toLocaleLowerCase("en-US")}::${card.setCode ?? ""}::${card.collectorNumber ?? ""}`;
  return `${printing}::${card.finish}::${card.language}`;
}

function isMyStuffCollectionCard(value: unknown): value is MyStuffCollectionCard {
  if (!isRecord(value)) return false;
  const allowed = new Set(["name", "quantity", "finish", "language", "scryfallId", "setCode", "collectorNumber"]);
  const keys = Object.keys(value);
  if (keys.some((key) => !allowed.has(key))) return false;
  if (!["name", "quantity", "finish", "language"].every((key) => Object.hasOwn(value, key))) return false;
  if (typeof value.name !== "string" || !value.name.trim() || value.name !== value.name.trim() || value.name.length > 300
    || typeof value.quantity !== "number" || !Number.isSafeInteger(value.quantity) || value.quantity < 1 || value.quantity > 100_000
    || typeof value.finish !== "string" || !value.finish.trim() || value.finish !== value.finish.trim().toLowerCase() || value.finish.length > 40
    || typeof value.language !== "string" || !value.language.trim() || value.language !== value.language.trim().toLowerCase() || value.language.length > 12) return false;
  if (Object.hasOwn(value, "scryfallId") && (typeof value.scryfallId !== "string"
    || value.scryfallId !== value.scryfallId.toLowerCase()
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value.scryfallId))) return false;
  if (Object.hasOwn(value, "setCode") && (typeof value.setCode !== "string"
    || value.setCode !== value.setCode.toUpperCase() || !/^[A-Z0-9]{1,20}$/.test(value.setCode))) return false;
  if (Object.hasOwn(value, "collectorNumber") && (typeof value.collectorNumber !== "string"
    || !value.collectorNumber.trim() || value.collectorNumber !== value.collectorNumber.trim() || value.collectorNumber.length > 40)) return false;
  return true;
}

export function isMyStuffSyncPayload(value: unknown): value is MyStuffSyncPayload {
  if (!isRecord(value) || !hasExactKeys(value, ["commanderNames", "builds", "collection"])) return false;
  if (!Array.isArray(value.commanderNames) || value.commanderNames.length > MAX_COMMANDERS) return false;
  const commanderNames = value.commanderNames;
  if (!commanderNames.every((name) => typeof name === "string" && name.trim().length > 0 && name.length <= 300)) return false;
  if (new Set(commanderNames.map((name) => (name as string).trim().toLocaleLowerCase("en-US"))).size !== commanderNames.length) return false;
  if (!Array.isArray(value.builds) || value.builds.length > MAX_BUILDS) return false;

  const buildIds = new Set<string>();
  for (const build of value.builds) {
    if (!isRecord(build) || !hasExactKeys(build, ["id", "title", "commander", "status", "cards"])) return false;
    if (typeof build.id !== "string" || !build.id.trim() || build.id.length > 120 || buildIds.has(build.id)) return false;
    buildIds.add(build.id);
    if (typeof build.title !== "string" || !build.title.trim() || build.title.length > 300) return false;
    if (typeof build.commander !== "string" || !build.commander.trim() || build.commander.length > 300) return false;
    if (build.status !== "complete" && build.status !== "in_brewery") return false;

    if (!Array.isArray(build.cards) || build.cards.length > MAX_CARDS_PER_BUILD) return false;
    for (const card of build.cards) {
      if (!isRecord(card) || !hasExactKeys(card, ["zone", "name", "quantity"])) return false;
      if (typeof card.zone !== "string" || !ALLOWED_ZONES.has(card.zone as MyStuffCardZone)) return false;
      if (typeof card.name !== "string" || !card.name.trim() || card.name.length > 300) return false;
      if (typeof card.quantity !== "number" || !Number.isSafeInteger(card.quantity) || card.quantity < 1 || card.quantity > 100_000) return false;
    }

  }

  if (!Array.isArray(value.collection) || value.collection.length > MAX_COLLECTION_ROWS
    || !value.collection.every(isMyStuffCollectionCard)) return false;
  const collectionKeys = value.collection.map((card) => collectionCardKey(card as MyStuffCollectionCard));
  if (new Set(collectionKeys).size !== collectionKeys.length) return false;

  try {
    return new TextEncoder().encode(JSON.stringify(value)).byteLength <= MAX_SYNC_PAYLOAD_BYTES;
  } catch {
    return false;
  }
}

export function projectMyStuffPayload(
  bundle: MyBuildBundle | null,
  commanderNames: readonly string[],
  collection: readonly OwnedCard[] = [],
): MyStuffSyncPayload {
  if (bundle && bundle.entries.length > MAX_BUILDS) throw new Error("My Stuff has too many builds for account sync.");
  const manualEntries = (bundle?.entries ?? []).filter((entry) => entry.syncScope === "manual");
  const names = uniqueNames([
    ...commanderNames,
    ...manualEntries.map((entry) => entry.commander),
  ]);
  if (names.length > MAX_COMMANDERS) throw new Error("My Stuff has too many commander links for account sync.");

  const builds = manualEntries.map((entry: MyBuildEntry) => {
    const sourceRecord = entry.sourceRecord;
    if (!isRecord(sourceRecord)) throw new Error("A manual My Stuff build failed validation. Your browser copy is unchanged.");
    const rawSourceZones = sourceRecord.sourceZones;
    if (rawSourceZones !== undefined && !isRecord(rawSourceZones)) {
      throw new Error("A manual My Stuff build has invalid card zones. Your browser copy is unchanged.");
    }
    const sourceZones = isRecord(rawSourceZones) ? rawSourceZones : {};
    const readZone = (value: unknown, label: string, required = false) => {
      if (value === undefined && !required) return [] as Array<{ name: string; quantity: number }>;
      if (!Array.isArray(value) || !value.every(isSyncCardRow)) {
        throw new Error(`The ${label} cards in a manual My Stuff build failed validation. Your browser copy is unchanged.`);
      }
      return value;
    };
    const zoneRows = {
      main: readZone(sourceRecord.main, "main", true),
      sideboard: readZone(sourceRecord.sideboard, "sideboard"),
      commander: readZone(sourceZones.commander ?? sourceRecord.commander, "commander"),
      maybeboard: readZone(sourceZones.maybeboard ?? sourceRecord.maybeboard, "maybeboard"),
    };
    const cards = (["main", "sideboard", "commander", "maybeboard"] as MyStuffCardZone[])
      .flatMap((zone) => zoneRows[zone].map((card) => ({
        zone,
        name: card.name.trim(),
        quantity: card.quantity,
      })));
    return {
      id: entry.id,
      title: entry.title,
      commander: entry.commander,
      status: entry.status,
      cards,
    };
  });

  const projectedCollection = projectMyStuffCollection(collection);
  const payload: MyStuffSyncPayload = { commanderNames: names, builds, collection: projectedCollection };
  if (!isMyStuffSyncPayload(payload)) throw new Error("My Stuff did not pass account-sync validation. Your browser copy is unchanged.");
  return payload;
}

export function projectMyStuffCollection(cards: readonly OwnedCard[]): MyStuffCollectionCard[] {
  if (cards.length > MAX_COLLECTION_ROWS) throw new Error("The local collection has too many entries for account sync.");
  const result = cards.map((raw) => {
    if (!isRecord(raw) || typeof raw.name !== "string" || !raw.name.trim() || raw.name.trim().length > 300
      || !Number.isSafeInteger(raw.quantity) || Number(raw.quantity) < 1 || Number(raw.quantity) > 100_000) {
      throw new Error("A local collection row failed validation. Your browser copy is unchanged.");
    }
    const finish = normalizeCollectionFinish(raw.finish);
    const language = normalizeCollectionLanguage(raw.language);
    if (finish.length > 40 || language.length > 12) throw new Error("A local collection finish or language value is too long. Your browser copy is unchanged.");
    const scryfallId = normalizeOptionalIdentity(raw.scryfallId, "Scryfall ID", (value) => value.toLowerCase());
    const setCode = normalizeOptionalIdentity(raw.setCode, "set code", (value) => value.toUpperCase());
    const collectorNumber = normalizeOptionalIdentity(raw.collectorNumber, "collector number");
    const projected: MyStuffCollectionCard = {
      name: raw.name.trim(),
      quantity: Number(raw.quantity),
      finish,
      language,
      ...(scryfallId ? { scryfallId } : {}),
      ...(setCode ? { setCode } : {}),
      ...(collectorNumber ? { collectorNumber } : {}),
    };
    if (!isMyStuffCollectionCard(projected)) throw new Error("A local collection identity failed validation. Your browser copy is unchanged.");
    return projected;
  });
  const keys = result.map(collectionCardKey);
  if (new Set(keys).size !== keys.length) throw new Error("The local collection has repeated normalized printings. Review it before syncing; your browser copy is unchanged.");
  return result;
}

function mergeCollectionRows(left: readonly MyStuffCollectionCard[], right: readonly MyStuffCollectionCard[]): MyStuffCollectionCard[] {
  const merged = new Map(left.map((card) => [collectionCardKey(card), card]));
  for (const incoming of right) {
    const key = collectionCardKey(incoming);
    const existing = merged.get(key);
    if (!existing) merged.set(key, incoming);
    else if (incoming.quantity > existing.quantity) merged.set(key, { ...existing, quantity: incoming.quantity });
  }
  return Array.from(merged.values());
}

export function summarizeMyStuffCollectionMerge(
  local: readonly MyStuffCollectionCard[],
  account: readonly MyStuffCollectionCard[],
): { add: number; update: number; keep: number; newCopies: number; copiesIncreased: number; localOnlyRowsOnReplace: number; accountOnlyRowsOnReplace: number } {
  const accountByKey = new Map(account.map((card) => [collectionCardKey(card), card]));
  let add = 0;
  let update = 0;
  let keep = 0;
  let newCopies = 0;
  let copiesIncreased = 0;
  for (const localCard of local) {
    const existing = accountByKey.get(collectionCardKey(localCard));
    if (!existing) {
      add += 1;
      newCopies += localCard.quantity;
    } else if (localCard.quantity > existing.quantity) {
      update += 1;
      copiesIncreased += localCard.quantity - existing.quantity;
    } else {
      keep += 1;
    }
  }
  const localOnlyRowsOnReplace = local.filter((card) => !accountByKey.has(collectionCardKey(card))).length;
  const localKeys = new Set(local.map(collectionCardKey));
  const accountOnlyRowsOnReplace = account.filter((card) => !localKeys.has(collectionCardKey(card))).length;
  return { add, update, keep, newCopies, copiesIncreased, localOnlyRowsOnReplace, accountOnlyRowsOnReplace };
}

export function mergeMyStuffSyncPayloads(
  left: MyStuffSyncPayload,
  right: MyStuffSyncPayload,
): MyStuffSyncPayload {
  if (!isMyStuffSyncPayload(left) || !isMyStuffSyncPayload(right)) {
    throw new Error("A My Stuff copy failed validation. Nothing was merged.");
  }
  const builds = new Map(left.builds.map((build) => [build.id, build]));
  for (const incoming of right.builds) {
    const existing = builds.get(incoming.id);
    if (existing && canonical(existing) !== canonical(incoming)) {
      throw new Error(`Build ID ${incoming.id} has different content in the browser and account copies. Nothing was merged; choose which copy to replace.`);
    }
    if (!existing) builds.set(incoming.id, incoming);
  }
  const merged: MyStuffSyncPayload = {
    commanderNames: uniqueNames([...left.commanderNames, ...right.commanderNames]),
    builds: Array.from(builds.values()),
    collection: mergeCollectionRows(left.collection, right.collection),
  };
  if (!isMyStuffSyncPayload(merged)) {
    throw new Error("The merged My Stuff copy exceeds a supported limit. Neither copy was changed.");
  }
  return merged;
}

export function readMyStuffPayloadFromStorage(storage: StorageLike): MyStuffSyncPayload {
  const local = loadPrivateMyStuffLocalState(storage);
  return projectMyStuffPayload(local.builds, local.commanders, loadOwnedCollectionForSync(storage as CollectionStorageLike));
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (isRecord(value)) {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

export function areMyStuffPayloadsEqual(left: unknown, right: unknown): boolean {
  return isMyStuffSyncPayload(left) && isMyStuffSyncPayload(right) && canonical(left) === canonical(right);
}

function hashPayload(payload: MyStuffSyncPayload): string {
  const text = canonical(payload);
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return `fnv1a32:${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

export function loadMyStuffSyncMetadata(storage: Pick<Storage, "getItem">): MyStuffSyncMetadata | null {
  try {
    const raw = storage.getItem(MY_STUFF_SYNC_META_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value) || !hasExactKeys(value, ["ownerId", "revision", "payloadHash"])) return null;
    if (typeof value.ownerId !== "string" || !value.ownerId || !Number.isSafeInteger(value.revision) || Number(value.revision) < 1
      || typeof value.payloadHash !== "string" || !/^fnv1a32:[0-9a-f]{8}$/.test(value.payloadHash)) return null;
    return { ownerId: value.ownerId, revision: Number(value.revision), payloadHash: value.payloadHash };
  } catch {
    return null;
  }
}

function saveMetadata(storage: Pick<Storage, "setItem">, metadata: MyStuffSyncMetadata): boolean {
  try {
    storage.setItem(MY_STUFF_SYNC_META_KEY, JSON.stringify(metadata));
    return true;
  } catch {
    return false;
  }
}

function parseRemoteRow(value: unknown): MyStuffSyncRow {
  if (!isRecord(value) || !hasExactKeys(value, ["schema_version", "payload", "revision", "updated_at"])) {
    throw new Error("The My Stuff account copy has an unsupported shape. Your browser copy is unchanged.");
  }
  if (value.schema_version !== MY_STUFF_SYNC_SCHEMA_VERSION || !Number.isSafeInteger(value.revision) || Number(value.revision) < 1
    || typeof value.updated_at !== "string" || !Number.isFinite(Date.parse(value.updated_at))
    || !isMyStuffSyncPayload(value.payload)) {
    throw new Error("The My Stuff account copy failed validation. Your browser copy is unchanged.");
  }
  return {
    schema_version: 2,
    payload: value.payload,
    revision: Number(value.revision),
    updated_at: value.updated_at,
  };
}

async function responseRows(response: Response): Promise<unknown[]> {
  try {
    const value: unknown = await response.json();
    if (!Array.isArray(value)) throw new Error();
    return value;
  } catch {
    throw new Error("The My Stuff account response could not be validated. Your browser copy is unchanged.");
  }
}

function syncEndpoint(config: SupabasePublicConfig, query = "") {
  return `${config.url}/rest/v1/my_stuff_sync_state${query}`;
}

function authHeaders(config: SupabasePublicConfig, accessToken: string, prefer?: string) {
  return {
    apikey: config.anonKey,
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
    ...(prefer ? { Prefer: prefer } : {}),
  };
}

async function readRemoteRow(
  config: SupabasePublicConfig,
  accessToken: string,
  dependencies: MyStuffSyncDependencies,
): Promise<MyStuffSyncRow | null> {
  const response = await (dependencies.fetcher || fetch)(
    syncEndpoint(config, "?select=schema_version,payload,revision,updated_at&limit=2"),
    { method: "GET", headers: authHeaders(config, accessToken) },
  );
  if (!response.ok) {
    throw new Error(response.status === 404
      ? "My Stuff account sync is not configured in this app environment. Your browser copy is unchanged."
      : "Could not read the My Stuff account copy. Check the My Shelf sign-in and reviewed table migration.");
  }
  const rows = await responseRows(response);
  if (rows.length === 0) return null;
  if (rows.length !== 1) throw new Error("The account returned more than one My Stuff row. Your browser copy is unchanged.");
  return parseRemoteRow(rows[0]);
}

export async function inspectMyStuffAccount(
  config: SupabasePublicConfig,
  dependencies: MyStuffSyncDependencies = defaultDependencies(),
): Promise<{ ownerId: string; row: MyStuffSyncRow | null; metadataOwnerMismatch: boolean }> {
  const session = await getAuthorizedSupabaseSession(config, dependencies);
  const row = await readRemoteRow(config, session.accessToken, dependencies);
  const metadata = loadMyStuffSyncMetadata(dependencies.localStorage);
  return {
    ownerId: session.user.id,
    row,
    metadataOwnerMismatch: Boolean(metadata && metadata.ownerId !== session.user.id),
  };
}

export async function syncMyStuffToAccount(
  payload: MyStuffSyncPayload,
  expectedRevision: number | null,
  config: SupabasePublicConfig,
  dependencies: MyStuffSyncDependencies = defaultDependencies(),
): Promise<{ row: MyStuffSyncRow; metadataSaved: boolean }> {
  if (!isMyStuffSyncPayload(payload)) throw new Error("My Stuff did not pass account-sync validation. Your browser copy is unchanged.");
  if (expectedRevision !== null && (!Number.isSafeInteger(expectedRevision) || expectedRevision < 1)) {
    throw new Error("The account revision is not valid. Check the account copy again.");
  }

  const session = await getAuthorizedSupabaseSession(config, dependencies);
  const fields = "select=schema_version,payload,revision,updated_at";
  const query = expectedRevision === null
    ? `?${fields}`
    : `?revision=eq.${expectedRevision}&${fields}`;
  const response = await (dependencies.fetcher || fetch)(syncEndpoint(config, query), {
    method: expectedRevision === null ? "POST" : "PATCH",
    headers: authHeaders(config, session.accessToken, "return=representation"),
    body: JSON.stringify(expectedRevision === null
      ? { owner_id: session.user.id, schema_version: MY_STUFF_SYNC_SCHEMA_VERSION, payload }
      : { schema_version: MY_STUFF_SYNC_SCHEMA_VERSION, payload }),
  });
  if (!response.ok) {
    throw new Error(response.status === 409
      ? "The account copy already exists or changed since preview. Check it again before choosing a copy."
      : "Could not save My Stuff to the account. Your browser copy is unchanged.");
  }
  const changedRows = await responseRows(response);
  if (changedRows.length !== 1) {
    throw new Error("The account copy changed since preview. Check it again before choosing a copy.");
  }
  const changedRow = parseRemoteRow(changedRows[0]);
  const readBack = await readRemoteRow(config, session.accessToken, dependencies);
  if (!readBack || readBack.revision !== changedRow.revision || !areMyStuffPayloadsEqual(readBack.payload, payload)) {
    throw new Error("My Stuff was not verified after upload. Your browser copy is unchanged; check the account copy before retrying.");
  }

  const metadataSaved = saveMetadata(dependencies.localStorage, {
    ownerId: session.user.id,
    revision: readBack.revision,
    payloadHash: hashPayload(readBack.payload),
  });
  return { row: readBack, metadataSaved };
}

function localBundleFromPayload(payload: MyStuffSyncPayload): MyBuildBundle {
  if (!isMyStuffSyncPayload(payload)) throw new Error("The account copy failed validation. Nothing was loaded here.");
  const entries: MyBuildEntry[] = payload.builds.map((build) => {
    const sourceRecord: Record<string, unknown> = {
      main: [],
      sideboard: [],
      commander: [],
      maybeboard: [],
    };
    for (const card of build.cards) {
      const current = sourceRecord[card.zone];
      if (Array.isArray(current)) current.push({ name: card.name, quantity: card.quantity });
    }
    return {
      id: build.id,
      title: build.title,
      commander: build.commander,
      status: build.status,
      statusLabel: myBuildStatusLabel(build.status),
      syncScope: "manual",
      sourceRecord,
    };
  });
  return {
    schemaVersion: 1,
    privacy: "private-local-only",
    title: "My Stuff account copy",
    entries,
  };
}

function mergeAccountBuildsIntoLocal(localBundle: MyBuildBundle | null, accountBundle: MyBuildBundle): MyBuildBundle {
  const localEntries = localBundle?.entries ?? [];
  const accountIds = new Set(accountBundle.entries.map((entry) => entry.id));
  if (localEntries.some((entry) => entry.syncScope !== "manual" && accountIds.has(entry.id))) {
    throw new Error("An account build ID conflicts with a local imported build. Existing My Stuff records are unchanged.");
  }
  const localManualById = new Map(localEntries.filter((entry) => entry.syncScope === "manual").map((entry) => [entry.id, entry]));
  const importedEntries = localEntries.filter((entry) => entry.syncScope !== "manual");
  const accountEntries = accountBundle.entries.map((accountEntry) => {
    const localEntry = localManualById.get(accountEntry.id);
    if (!localEntry) return accountEntry;
    const localSourceZones = isRecord(localEntry.sourceRecord.sourceZones) ? localEntry.sourceRecord.sourceZones : {};
    const sourceRecord: Record<string, unknown> = {
      ...localEntry.sourceRecord,
      main: getMyBuildCards(accountEntry.sourceRecord, "main"),
      sideboard: getMyBuildCards(accountEntry.sourceRecord, "sideboard"),
      commander: getMyBuildCards(accountEntry.sourceRecord, "commander"),
      maybeboard: getMyBuildCards(accountEntry.sourceRecord, "maybeboard"),
      sourceZones: {
        ...localSourceZones,
        commander: getMyBuildCards(accountEntry.sourceRecord, "commander"),
        maybeboard: getMyBuildCards(accountEntry.sourceRecord, "maybeboard"),
      },
    };
    return { ...accountEntry, sourceRecord };
  });
  return {
    schemaVersion: 1,
    privacy: "private-local-only",
    title: localBundle?.title ?? accountBundle.title,
    entries: [...importedEntries, ...accountEntries],
  };
}

function accountCollectionToLocal(
  localCards: OwnedCard[],
  remoteCards: readonly MyStuffCollectionCard[],
  mode: "merge" | "replace",
): OwnedCard[] {
  const localSync = projectMyStuffCollection(localCards);
  const localByKey = new Map(localSync.map((card, index) => [collectionCardKey(card), localCards[index]! ]));
  const target = mode === "merge" ? mergeCollectionRows(localSync, remoteCards) : [...remoteCards];
  return target.map((card) => ({ ...(localByKey.get(collectionCardKey(card)) ?? {}), ...card }));
}

function restoreStorageValue(storage: StorageLike, key: string, value: string | null) {
  if (value === null) storage.removeItem(key);
  else storage.setItem(key, value);
}

export function applyMyStuffAccountCopyToLocal(
  row: MyStuffSyncRow,
  ownerId: string,
  storage: StorageLike,
  collectionMode: "merge" | "replace" = "merge",
  activeOwnerId?: string,
): { bundle: MyBuildBundle; commanders: string[]; collection: OwnedCard[]; metadataSaved: boolean } {
  const parsedRow = parseRemoteRow(row);
  const normalizedOwnerId = ownerId.trim();
  if (!normalizedOwnerId) throw new Error("The signed-in account could not be verified. Nothing was loaded here.");
  if (activeOwnerId !== undefined && !activeOwnerId.trim()) {
    throw new Error("The signed-in account could not be verified. Nothing was loaded here.");
  }
  const metadata = loadMyStuffSyncMetadata(storage);
  if (metadata && metadata.ownerId !== normalizedOwnerId) {
    throw new Error("The account owner does not match this browser's sync marker. Nothing was loaded here.");
  }
  if (activeOwnerId !== undefined && metadata && metadata.ownerId !== activeOwnerId.trim()) {
    throw new Error("Account ownership could not be verified. Nothing was loaded here.");
  }
  if (activeOwnerId !== undefined && activeOwnerId.trim() !== normalizedOwnerId) {
    throw new Error("The signed-in account changed while restoring. Nothing was loaded here.");
  }
  const accountBundle = localBundleFromPayload(parsedRow.payload);
  const previousStateRaw = storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY);
  const previousCollectionRaw = storage.getItem(OWNED_COLLECTION_STORAGE_KEY);
  let local: ReturnType<typeof savePrivateMyStuffLocalState>;
  let collection: OwnedCard[];
  try {
    const previous = loadPrivateMyStuffLocalState(storage);
    const bundle = mergeAccountBuildsIntoLocal(previous.builds, accountBundle);
    collection = accountCollectionToLocal(loadOwnedCollectionForSync(storage as CollectionStorageLike), parsedRow.payload.collection, collectionMode);
    local = savePrivateMyStuffLocalState({ builds: bundle, commanders: parsedRow.payload.commanderNames }, storage);
    replaceOwnedCollectionStrict(collection, storage as CollectionStorageLike);
  } catch {
    try {
      restoreStorageValue(storage, PRIVATE_MY_STUFF_LOCAL_STATE_KEY, previousStateRaw);
      restoreStorageValue(storage, OWNED_COLLECTION_STORAGE_KEY, previousCollectionRaw);
    } catch {
      // The primary error remains the local save failure; callers are told to re-check local copies.
    }
    throw new Error("The account copy could not be saved locally. Existing My Stuff records are unchanged.");
  }
  const metadataSaved = saveMetadata(storage, {
    ownerId: normalizedOwnerId,
    revision: parsedRow.revision,
    payloadHash: hashPayload(parsedRow.payload),
  });
  return { bundle: local.builds ?? accountBundle, commanders: local.commanders, collection, metadataSaved };
}
