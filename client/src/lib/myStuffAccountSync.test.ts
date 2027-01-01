import { describe, expect, it, vi } from "vitest";
import {
  applyMyStuffAccountCopyToLocal,
  areMyStuffPayloadsEqual,
  inspectMyStuffAccount,
  isMyStuffSyncPayload,
  mergeMyStuffSyncPayloads,
  MY_STUFF_SYNC_META_KEY,
  projectMyStuffPayload,
  readMyStuffPayloadFromStorage,
  summarizeMyStuffCollectionMerge,
  syncMyStuffToAccount,
} from "./myStuffAccountSync";
import {
  PRIVATE_COMMANDER_LINKS_STORAGE_KEY,
  PRIVATE_MY_BUILDS_STORAGE_KEY,
  PRIVATE_MY_STUFF_LOCAL_STATE_KEY,
  type StorageLike,
} from "./myBuildsStorage";
import {
  setSupabaseSyncOptIn,
  SUPABASE_SYNC_SESSION_KEY,
  type SupabaseSyncDependencies,
  type SupabaseWorkspaceSession,
} from "./supabaseWorkspaceSync";
import { OWNED_COLLECTION_STORAGE_KEY, type OwnedCard } from "./manaboxParser";

const config = { url: "https://sample-project.supabase.co", anonKey: "public-anon-key" };

class MemoryStorage implements StorageLike {
  values = new Map<string, string>();
  failKeyOnce: string | null = null;
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) {
    if (this.failKeyOnce === key) {
      this.failKeyOnce = null;
      throw new Error("simulated local storage quota error");
    }
    this.values.set(key, value);
  }
  removeItem(key: string) { this.values.delete(key); }
}

function installSession(storage: MemoryStorage) {
  const session: SupabaseWorkspaceSession = {
    accessToken: "user-access-token",
    refreshToken: "user-refresh-token",
    expiresAt: Date.now() + 60 * 60_000,
    user: { id: "user-uuid-1", email: "collector@example.com" },
  };
  storage.setItem(SUPABASE_SYNC_SESSION_KEY, JSON.stringify(session));
}

function makeDependencies(fetcher: typeof fetch = fetch) {
  const localStorage = new MemoryStorage();
  const sessionStorage = new MemoryStorage();
  const dependencies: SupabaseSyncDependencies = {
    localStorage,
    sessionStorage,
    fetcher,
    now: () => Date.now(),
  };
  setSupabaseSyncOptIn(true, dependencies);
  installSession(sessionStorage);
  return { dependencies, localStorage, sessionStorage };
}

function sampleBundle() {
  return {
    schemaVersion: 1 as const,
    privacy: "private-local-only" as const,
    title: "Local plans",
    entries: [{
      id: "build-a",
      title: "Example build",
      commander: "Example Commander",
      status: "in_brewery" as const,
      statusLabel: "In the Brewery",
      syncScope: "manual" as const,
      sourceRecord: {
        main: [{ name: "Example Card", quantity: 2, purchaseCost: 9.99, scanPath: "private-local-file" }],
        sideboard: [{ name: "Side Card", quantity: 1, storageBin: "private" }],
        commander: [{ name: "Example Commander", quantity: 1 }],
        maybeboard: [],
        description: "local-only private note text",
        note: "A second local note.",
        sourceNote: "Local source context.",
        sourceCompletenessNote: "Partial list.",
        attributionNote: "Private attribution note.",
        unrelatedPrivateField: "must not sync",
        links: [
          { label: "Public build", href: "/deck-gallery/example-build" },
          { label: "Outside source", href: "https://example.com/private-context" },
          { label: "Unsafe route", href: "/trade/private-record" },
        ],
        sourceUrl: "https://example.com/source-list",
      },
    }],
  };
}

function samplePayload() {
  return projectMyStuffPayload(sampleBundle(), ["Other Commander", "Example Commander"]);
}

function sampleRow(payload = samplePayload()) {
  return {
    schema_version: 2 as const,
    payload,
    revision: 4,
    updated_at: "2026-12-31T17:00:00.000Z",
  };
}

describe("My Stuff account sync", () => {
  it("projects only manual build planning fields and commander names", () => {
    const payload = samplePayload();
    expect(payload.commanderNames).toEqual(["Other Commander", "Example Commander"]);
    expect(payload.collection).toEqual([]);
    expect(payload.builds[0]).toEqual({
      id: "build-a",
      title: "Example build",
      commander: "Example Commander",
      status: "in_brewery",
      cards: [
        { zone: "main", name: "Example Card", quantity: 2 },
        { zone: "sideboard", name: "Side Card", quantity: 1 },
        { zone: "commander", name: "Example Commander", quantity: 1 },
      ],
    });
    expect(JSON.stringify(payload)).not.toMatch(/purchaseCost|scanPath|storageBin|unrelatedPrivateField|private-context|sourceUrl|local-only private note/);
    expect(isMyStuffSyncPayload(payload)).toBe(true);
    expect(isMyStuffSyncPayload({ ...payload, privateInventory: [] })).toBe(false);
    expect(isMyStuffSyncPayload({ ...payload, builds: [{ ...payload.builds[0], notes: [{ label: "Description", value: "local-only" }] }] })).toBe(false);
  });

  it("projects normalized card identity, quantity, finish, and language without local-only fields", () => {
    const localCards = [
      {
        name: " Sol Ring ", quantity: 2, setCode: "cmm", collectorNumber: "389", finish: "Foil", language: "English",
        scryfallId: "A1234567-1234-4234-8234-1234567890ab", condition: "Near Mint", proxy: true, tradeQuantity: 1,
        purchaseCost: 4.5, scanPath: "private/scan.png", acquiredAt: "private-date",
      },
    ] as unknown as OwnedCard[];
    const payload = projectMyStuffPayload(null, [], localCards);

    expect(payload.collection).toEqual([{
      name: "Sol Ring", quantity: 2, finish: "foil", language: "en",
      scryfallId: "a1234567-1234-4234-8234-1234567890ab", setCode: "CMM", collectorNumber: "389",
    }]);
    expect(JSON.stringify(payload)).not.toMatch(/condition|proxy|tradeQuantity|purchaseCost|scanPath|acquiredAt/);
    expect(isMyStuffSyncPayload(payload)).toBe(true);
  });

  it("keeps finish and language as separate collection identity fields and rejects extra DTO keys", () => {
    const base = {
      name: "Sol Ring", quantity: 1, scryfallId: "a1234567-1234-4234-8234-1234567890ab",
      setCode: "CMM", collectorNumber: "389", finish: "normal", language: "en",
    };
    const payload = projectMyStuffPayload(null, [], [
      base,
      { ...base, finish: "foil" },
      { ...base, language: "ja" },
    ] as OwnedCard[]);

    expect(payload.collection).toHaveLength(3);
    expect(isMyStuffSyncPayload({ ...payload, collection: [{ ...payload.collection[0], price: 3.25 }] })).toBe(false);
  });

  it("does not project builds imported from private local bundles", () => {
    const imported = structuredClone(sampleBundle());
    delete (imported.entries[0] as { syncScope?: "manual" }).syncScope;
    expect(projectMyStuffPayload(imported, [])).toEqual({ commanderNames: [], builds: [], collection: [] });
  });

  it("rejects malformed card rows in a manual build instead of silently dropping them", () => {
    const malformed = structuredClone(sampleBundle());
    malformed.entries[0].sourceRecord.sideboard = [{ name: "Broken row", quantity: 0 }];

    expect(() => projectMyStuffPayload(malformed, [])).toThrow("sideboard cards in a manual My Stuff build failed validation");
  });

  it("merges unique commander names and distinct build IDs without changing either input", () => {
    const left = samplePayload();
    const right = structuredClone(samplePayload());
    right.commanderNames = ["Third Commander"];
    right.builds[0].id = "build-b";
    right.builds[0].commander = "Third Commander";

    const merged = mergeMyStuffSyncPayloads(left, right);

    expect(merged.commanderNames).toEqual(["Other Commander", "Example Commander", "Third Commander"]);
    expect(merged.builds.map((build) => build.id)).toEqual(["build-a", "build-b"]);
    expect(left.builds[0].id).toBe("build-a");
    expect(right.builds[0].id).toBe("build-b");
  });

  it("merges matching collection identities using the larger quantity and keeps finish/language variants distinct", () => {
    const left = samplePayload();
    const right = structuredClone(left);
    const card = {
      name: "Sol Ring", quantity: 2, scryfallId: "a1234567-1234-4234-8234-1234567890ab",
      setCode: "CMM", collectorNumber: "389", finish: "foil", language: "en",
    };
    left.collection = [card];
    right.collection = [
      { ...card, quantity: 3 },
      { ...card, finish: "normal" },
      { ...card, language: "ja" },
    ];

    const merged = mergeMyStuffSyncPayloads(left, right);

    expect(merged.collection).toHaveLength(3);
    expect(merged.collection.find((row) => row.finish === "foil" && row.language === "en")?.quantity).toBe(3);
    expect(left.collection[0]?.quantity).toBe(2);
  });

  it("summarizes collection merge decisions and account/local replacement removals", () => {
    const local = projectMyStuffPayload(null, [], [
      { name: "Sol Ring", quantity: 4, setCode: "SET", collectorNumber: "1", finish: "normal", language: "en" },
      { name: "Equal row", quantity: 2, setCode: "SET", collectorNumber: "2", finish: "foil", language: "ja" },
      { name: "Local-only", quantity: 3, setCode: "SET", collectorNumber: "3", finish: "normal", language: "en" },
    ] as OwnedCard[]).collection;
    const account = projectMyStuffPayload(null, [], [
      { name: "Sol Ring", quantity: 2, setCode: "SET", collectorNumber: "1", finish: "normal", language: "en" },
      { name: "Equal row", quantity: 2, setCode: "SET", collectorNumber: "2", finish: "foil", language: "ja" },
      { name: "Account-only", quantity: 1, setCode: "SET", collectorNumber: "4", finish: "etched", language: "fr" },
    ] as OwnedCard[]).collection;

    expect(summarizeMyStuffCollectionMerge(local, account)).toEqual({
      add: 1,
      update: 1,
      keep: 1,
      newCopies: 3,
      copiesIncreased: 2,
      localOnlyRowsOnReplace: 1,
      accountOnlyRowsOnReplace: 1,
    });
  });

  it("rejects divergent content under the same build ID without mutating either copy", () => {
    const left = samplePayload();
    const right = structuredClone(left);
    right.builds[0].title = "Different content";

    expect(() => mergeMyStuffSyncPayloads(left, right)).toThrow("has different content in the browser and account copies");
    expect(left.builds[0].title).toBe("Example build");
    expect(right.builds[0].title).toBe("Different content");
  });

  it("reads only dedicated My Stuff storage keys and falls back to the two legacy keys", () => {
    const storage = new MemoryStorage();
    storage.setItem(PRIVATE_MY_BUILDS_STORAGE_KEY, JSON.stringify(sampleBundle()));
    storage.setItem(PRIVATE_COMMANDER_LINKS_STORAGE_KEY, JSON.stringify({ schemaVersion: 1, privacy: "private-local-only", commanders: ["Other Commander"] }));
    storage.setItem("unrelated-private-inventory", "leave untouched");
    const readKeys: string[] = [];
    const wrapped: StorageLike = {
      getItem: (key) => { readKeys.push(key); return storage.getItem(key); },
      setItem: (key, value) => storage.setItem(key, value),
      removeItem: (key) => storage.removeItem(key),
    };

    const payload = readMyStuffPayloadFromStorage(wrapped);
    expect(payload.builds).toHaveLength(1);
    expect(readKeys).toEqual([
      PRIVATE_MY_STUFF_LOCAL_STATE_KEY,
      PRIVATE_MY_BUILDS_STORAGE_KEY,
      PRIVATE_COMMANDER_LINKS_STORAGE_KEY,
      OWNED_COLLECTION_STORAGE_KEY,
      "mtg_tracker_manabox_collection_v1",
    ]);
    expect(storage.getItem("unrelated-private-inventory")).toBe("leave untouched");
  });

  it("uses the My Shelf bearer token, inserts without upsert, then verifies the row by reading it back", async () => {
    const payload = samplePayload();
    const row = sampleRow(payload);
    let requestBody: unknown;
    const fetcher = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer user-access-token");
      if (init?.method === "POST") {
        expect(url).toBe(`${config.url}/rest/v1/my_stuff_sync_state?select=schema_version,payload,revision,updated_at`);
        requestBody = JSON.parse(String(init.body));
        return new Response(JSON.stringify([row]), { status: 201 });
      }
      expect(url).toBe(`${config.url}/rest/v1/my_stuff_sync_state?select=schema_version,payload,revision,updated_at&limit=2`);
      return new Response(JSON.stringify([row]), { status: 200 });
    });
    const { dependencies, localStorage } = makeDependencies(fetcher);

    const result = await syncMyStuffToAccount(payload, null, config, dependencies);

    expect(requestBody).toEqual({ owner_id: "user-uuid-1", schema_version: 2, payload });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.row).toEqual(row);
    expect(result.metadataSaved).toBe(true);
    expect(JSON.parse(localStorage.getItem(MY_STUFF_SYNC_META_KEY) || "null")).toMatchObject({
      ownerId: "user-uuid-1",
      revision: 4,
    });
    expect(localStorage.getItem(PRIVATE_MY_BUILDS_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(PRIVATE_COMMANDER_LINKS_STORAGE_KEY)).toBeNull();
  });

  it("does not read by client-supplied owner ID and detects an account/browser identity mismatch", async () => {
    const row = sampleRow();
    const fetcher = vi.fn<typeof fetch>(async (input, init) => {
      expect(String(input)).not.toContain("owner_id=");
      expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer user-access-token");
      return new Response(JSON.stringify([row]), { status: 200 });
    });
    const { dependencies, localStorage } = makeDependencies(fetcher);
    localStorage.setItem(MY_STUFF_SYNC_META_KEY, JSON.stringify({ ownerId: "different-account", revision: 3, payloadHash: "fnv1a32:12345678" }));

    const result = await inspectMyStuffAccount(config, dependencies);

    expect(result.row).toEqual(row);
    expect(result.metadataOwnerMismatch).toBe(true);
  });

  it("leaves both local My Stuff keys and sync metadata unchanged if upload fails", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => new Response("{}", { status: 500 }));
    const { dependencies, localStorage } = makeDependencies(fetcher);
    const originalBuilds = JSON.stringify(sampleBundle());
    const originalCommanders = JSON.stringify({ schemaVersion: 1, privacy: "private-local-only", commanders: ["Other Commander"] });
    localStorage.setItem(PRIVATE_MY_BUILDS_STORAGE_KEY, originalBuilds);
    localStorage.setItem(PRIVATE_COMMANDER_LINKS_STORAGE_KEY, originalCommanders);

    await expect(syncMyStuffToAccount(samplePayload(), null, config, dependencies)).rejects.toThrow("browser copy is unchanged");

    expect(localStorage.getItem(PRIVATE_MY_BUILDS_STORAGE_KEY)).toBe(originalBuilds);
    expect(localStorage.getItem(PRIVATE_COMMANDER_LINKS_STORAGE_KEY)).toBe(originalCommanders);
    expect(localStorage.getItem(MY_STUFF_SYNC_META_KEY)).toBeNull();
  });

  it("keeps local records unchanged if account read-back does not match the uploaded payload", async () => {
    const payload = samplePayload();
    const uploadedRow = sampleRow(payload);
    const changedPayload = { ...payload, builds: [{ ...payload.builds[0], title: "Changed account copy" }] };
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify([uploadedRow]), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([sampleRow(changedPayload)]), { status: 200 }));
    const { dependencies, localStorage } = makeDependencies(fetcher);
    const originalBuilds = JSON.stringify(sampleBundle());
    const originalCommanders = JSON.stringify({ schemaVersion: 1, privacy: "private-local-only", commanders: ["Other Commander"] });
    localStorage.setItem(PRIVATE_MY_BUILDS_STORAGE_KEY, originalBuilds);
    localStorage.setItem(PRIVATE_COMMANDER_LINKS_STORAGE_KEY, originalCommanders);

    await expect(syncMyStuffToAccount(payload, null, config, dependencies)).rejects.toThrow("not verified after upload");

    expect(localStorage.getItem(PRIVATE_MY_BUILDS_STORAGE_KEY)).toBe(originalBuilds);
    expect(localStorage.getItem(PRIVATE_COMMANDER_LINKS_STORAGE_KEY)).toBe(originalCommanders);
    expect(localStorage.getItem(MY_STUFF_SYNC_META_KEY)).toBeNull();
  });

  it("treats a zero-row revision update as a conflict and leaves local data intact", async () => {
    const fetcher = vi.fn<typeof fetch>(async (input, init) => {
      expect(init?.method).toBe("PATCH");
      expect(String(input)).toContain("revision=eq.3");
      return new Response("[]", { status: 200 });
    });
    const { dependencies, localStorage } = makeDependencies(fetcher);
    const originalBuilds = JSON.stringify(sampleBundle());
    localStorage.setItem(PRIVATE_MY_BUILDS_STORAGE_KEY, originalBuilds);

    await expect(syncMyStuffToAccount(samplePayload(), 3, config, dependencies)).rejects.toThrow("changed since preview");

    expect(localStorage.getItem(PRIVATE_MY_BUILDS_STORAGE_KEY)).toBe(originalBuilds);
    expect(localStorage.getItem(MY_STUFF_SYNC_META_KEY)).toBeNull();
  });

  it("applies a validated account copy with one atomic local snapshot write", () => {
    const storage = new MemoryStorage();
    storage.setItem("unrelated-private-inventory", "leave untouched");
    const result = applyMyStuffAccountCopyToLocal(sampleRow(), "user-uuid-1", storage);

    expect(result.bundle.entries).toHaveLength(1);
    expect(result.commanders).toEqual(["Other Commander", "Example Commander"]);
    expect(storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY)).toContain("Example build");
    expect(storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY)).toContain("Other Commander");
    expect(storage.getItem(PRIVATE_MY_BUILDS_STORAGE_KEY)).toBeNull();
    expect(storage.getItem(PRIVATE_COMMANDER_LINKS_STORAGE_KEY)).toBeNull();
    expect(storage.getItem("unrelated-private-inventory")).toBe("leave untouched");
    expect(result.metadataSaved).toBe(true);
  });

  it("merges account collection rows without losing local-only details and replaces only on explicit choice", () => {
    const storage = new MemoryStorage();
    const localCollection: OwnedCard[] = [
      { name: "Sol Ring", quantity: 1, scryfallId: "a1234567-1234-4234-8234-1234567890ab", setCode: "CMM", collectorNumber: "389", finish: "foil", language: "ja", condition: "Near Mint", tradeQuantity: 1 },
      { name: "Local-only printing", quantity: 2, setCode: "SET", collectorNumber: "1", finish: "normal", language: "en" },
    ];
    storage.setItem(OWNED_COLLECTION_STORAGE_KEY, JSON.stringify(localCollection));
    const row = sampleRow({
      ...samplePayload(),
      collection: [
        { name: "Sol Ring", quantity: 3, scryfallId: "a1234567-1234-4234-8234-1234567890ab", setCode: "CMM", collectorNumber: "389", finish: "foil", language: "ja" },
        { name: "Account-only printing", quantity: 1, setCode: "SET", collectorNumber: "2", finish: "etched", language: "fr" },
      ],
    });

    const merged = applyMyStuffAccountCopyToLocal(row, "user-uuid-1", storage, "merge");
    const mergedRows = JSON.parse(storage.getItem(OWNED_COLLECTION_STORAGE_KEY) || "[]") as OwnedCard[];
    expect(merged.collection).toHaveLength(3);
    expect(mergedRows.find((card) => card.name === "Sol Ring")).toMatchObject({ quantity: 3, condition: "Near Mint", tradeQuantity: 1 });
    expect(mergedRows.some((card) => card.name === "Local-only printing")).toBe(true);

    applyMyStuffAccountCopyToLocal(row, "user-uuid-1", storage, "replace");
    const replacedRows = JSON.parse(storage.getItem(OWNED_COLLECTION_STORAGE_KEY) || "[]") as OwnedCard[];
    expect(replacedRows.map((card) => card.name)).toEqual(["Sol Ring", "Account-only printing"]);
    expect(replacedRows[0]).toMatchObject({ quantity: 3, condition: "Near Mint" });
  });

  it("preserves imported builds and local notes/source links when applying the account sync set", () => {
    const storage = new MemoryStorage();
    const localBundle = structuredClone(sampleBundle());
    localBundle.entries[0].sourceRecord.description = "Keep this private local note.";
    localBundle.entries[0].sourceRecord.links = [{ label: "Keep this source link", href: "/deck-gallery/local-source" }];
    const importedEntry = { ...structuredClone(localBundle.entries[0]), id: "imported-build", title: "Imported local build" };
    delete (importedEntry as { syncScope?: "manual" }).syncScope;
    importedEntry.sourceRecord.description = "Imported note stays here.";
    localBundle.entries.push(importedEntry);
    storage.setItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY, JSON.stringify({
      schemaVersion: 1,
      privacy: "private-local-only",
      builds: localBundle,
      commanders: ["Local-only commander"],
    }));

    const result = applyMyStuffAccountCopyToLocal(sampleRow(), "user-uuid-1", storage);

    expect(result.bundle.entries.map((entry) => entry.title)).toEqual(["Imported local build", "Example build"]);
    expect(result.bundle.entries[0].sourceRecord.description).toBe("Imported note stays here.");
    expect(result.bundle.entries[1].sourceRecord.description).toBe("Keep this private local note.");
    expect(result.bundle.entries[1].sourceRecord.links).toEqual([{ label: "Keep this source link", href: "/deck-gallery/local-source" }]);
    expect(result.bundle.entries[1].sourceRecord.main).toEqual([{ name: "Example Card", quantity: 2 }]);
    expect(result.commanders).toEqual(["Other Commander", "Example Commander"]);
  });

  it("keeps local storage unchanged when an account build ID collides with an imported build", () => {
    const storage = new MemoryStorage();
    const imported = structuredClone(sampleBundle());
    delete (imported.entries[0] as { syncScope?: "manual" }).syncScope;
    const previousSnapshot = JSON.stringify({
      schemaVersion: 1,
      privacy: "private-local-only",
      builds: imported,
      commanders: ["Local commander"],
    });
    storage.setItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY, previousSnapshot);

    expect(() => applyMyStuffAccountCopyToLocal(sampleRow(), "user-uuid-1", storage)).toThrow("Existing My Stuff records are unchanged");
    expect(storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY)).toBe(previousSnapshot);
    expect(storage.getItem(MY_STUFF_SYNC_META_KEY)).toBeNull();
  });

  it("leaves the previous local snapshot untouched if applying the account copy fails", () => {
    const storage = new MemoryStorage();
    const oldBuilds = JSON.stringify({ old: "builds" });
    const oldCommanders = JSON.stringify({ old: "commanders" });
    storage.setItem(PRIVATE_MY_BUILDS_STORAGE_KEY, oldBuilds);
    storage.setItem(PRIVATE_COMMANDER_LINKS_STORAGE_KEY, oldCommanders);
    const previousSnapshot = JSON.stringify({ schemaVersion: 1, privacy: "private-local-only", builds: null, commanders: [] });
    storage.setItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY, previousSnapshot);
    storage.failKeyOnce = PRIVATE_MY_STUFF_LOCAL_STATE_KEY;

    expect(() => applyMyStuffAccountCopyToLocal(sampleRow(), "user-uuid-1", storage)).toThrow("Existing My Stuff records are unchanged");
    expect(storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY)).toBe(previousSnapshot);
    expect(storage.getItem(PRIVATE_MY_BUILDS_STORAGE_KEY)).toBe(oldBuilds);
    expect(storage.getItem(PRIVATE_COMMANDER_LINKS_STORAGE_KEY)).toBe(oldCommanders);
    expect(storage.getItem(MY_STUFF_SYNC_META_KEY)).toBeNull();
  });

  it("rolls back the My Stuff snapshot if the collection write fails", () => {
    const storage = new MemoryStorage();
    const previousSnapshot = JSON.stringify({ schemaVersion: 1, privacy: "private-local-only", builds: sampleBundle(), commanders: ["Local commander"] });
    const previousCollection = JSON.stringify([{ name: "Local card", quantity: 2, setCode: "SET", collectorNumber: "1", finish: "foil", language: "ja", condition: "Near Mint" }]);
    storage.setItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY, previousSnapshot);
    storage.setItem(OWNED_COLLECTION_STORAGE_KEY, previousCollection);
    storage.failKeyOnce = OWNED_COLLECTION_STORAGE_KEY;

    expect(() => applyMyStuffAccountCopyToLocal(sampleRow(), "user-uuid-1", storage)).toThrow("Existing My Stuff records are unchanged");
    expect(storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY)).toBe(previousSnapshot);
    expect(storage.getItem(OWNED_COLLECTION_STORAGE_KEY)).toBe(previousCollection);
    expect(storage.getItem(MY_STUFF_SYNC_META_KEY)).toBeNull();
  });

  it("compares payloads independent of JSON object key order", () => {
    const payload = samplePayload();
    const reversed = JSON.parse(JSON.stringify(payload), (_key, value) => {
      if (value && !Array.isArray(value) && typeof value === "object") {
        return Object.fromEntries(Object.entries(value).reverse());
      }
      return value;
    }) as unknown;
    expect(areMyStuffPayloadsEqual(payload, reversed)).toBe(true);
  });
});

describe("My Stuff restore ownership guard", () => {
  it("fails closed when the active account changed mid-restore", () => {
    const storage = new MemoryStorage();
    expect(() => applyMyStuffAccountCopyToLocal(sampleRow(), "user-uuid-1", storage, "replace", "user-uuid-2")).toThrow("changed while restoring");
    expect(storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY)).toBeNull();
    expect(storage.getItem(MY_STUFF_SYNC_META_KEY)).toBeNull();
  });

  it("fails closed when ownerId does not match the browser sync marker", () => {
    const storage = new MemoryStorage();
    storage.setItem(MY_STUFF_SYNC_META_KEY, JSON.stringify({ ownerId: "other-account", revision: 4, payloadHash: "fnv1a32:12345678" }));
    expect(() => applyMyStuffAccountCopyToLocal(sampleRow(), "user-uuid-1", storage, "replace")).toThrow("does not match this browser's sync marker");
    expect(storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY)).toBeNull();
  });

  it("fails closed on ambiguous ownership when active and stored owners disagree", () => {
    const storage = new MemoryStorage();
    storage.setItem(MY_STUFF_SYNC_META_KEY, JSON.stringify({ ownerId: "stored-account", revision: 4, payloadHash: "fnv1a32:12345678" }));
    expect(() => applyMyStuffAccountCopyToLocal(sampleRow(), "stored-account", storage, "replace", "active-account")).toThrow("could not be verified");
    expect(storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY)).toBeNull();
  });

  it("fails closed when the owner id is empty", () => {
    const storage = new MemoryStorage();
    expect(() => applyMyStuffAccountCopyToLocal(sampleRow(), "   ", storage, "replace")).toThrow("could not be verified");
  });

  it("preserves existing data when restore is blocked", () => {
    const storage = new MemoryStorage();
    const previousSnapshot = JSON.stringify({ schemaVersion: 1, privacy: "private-local-only", builds: null, commanders: [] });
    const previousCollection = JSON.stringify([{ name: "Local card", quantity: 2, setCode: "SET", collectorNumber: "1", finish: "foil", language: "ja" }]);
    storage.setItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY, previousSnapshot);
    storage.setItem(OWNED_COLLECTION_STORAGE_KEY, previousCollection);
    storage.setItem(MY_STUFF_SYNC_META_KEY, JSON.stringify({ ownerId: "other-account", revision: 4, payloadHash: "fnv1a32:12345678" }));

    expect(() => applyMyStuffAccountCopyToLocal(sampleRow(), "user-uuid-1", storage, "replace")).toThrow();
    expect(storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY)).toBe(previousSnapshot);
    expect(storage.getItem(OWNED_COLLECTION_STORAGE_KEY)).toBe(previousCollection);
  });
});
