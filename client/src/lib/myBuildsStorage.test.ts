import { describe, expect, it } from "vitest";
import {
  clearPrivateMyBuildsBundle,
  countMyBuildCopies,
  getMyBuildCards,
  isMyBuildBundle,
  loadPrivateMyBuildsBundle,
  parseMyBuildsBundle,
  PRIVATE_MY_BUILDS_STORAGE_KEY,
  savePrivateMyBuildsBundle,
  type MyBuildBundle,
  type StorageLike,
} from "./myBuildsStorage";

class MemoryStorage implements StorageLike {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

const validBundle: MyBuildBundle = {
  schemaVersion: 1,
  privacy: "private-local-only",
  title: "Local test bundle",
  entries: [{
    id: "example-build",
    title: "Example Build",
    commander: "Example Commander",
    status: "complete",
    statusLabel: "Complete · upgrade paths open",
    sourceRecord: {
      main: [{ name: "Example Card", quantity: 2 }],
      sideboard: [{ name: "Side Card", quantity: 1 }],
    },
  }],
};

describe("private My Builds storage", () => {
  it("validates, parses, saves, and reloads a private bundle under a dedicated local key", () => {
    const storage = new MemoryStorage();
    expect(isMyBuildBundle(validBundle)).toBe(true);
    expect(parseMyBuildsBundle(JSON.stringify(validBundle))).toEqual(validBundle);
    savePrivateMyBuildsBundle(validBundle, storage);
    expect(storage.getItem(PRIVATE_MY_BUILDS_STORAGE_KEY)).not.toBeNull();
    expect(loadPrivateMyBuildsBundle(storage)).toEqual(validBundle);
  });

  it("preserves main and sideboard sections as distinct rows", () => {
    const entry = validBundle.entries[0];
    const main = getMyBuildCards(entry.sourceRecord, "main");
    const sideboard = getMyBuildCards(entry.sourceRecord, "sideboard");
    expect(main.map((row) => [row.name, row.quantity])).toEqual([["Example Card", 2]]);
    expect(sideboard.map((row) => [row.name, row.quantity])).toEqual([["Side Card", 1]]);
    expect(countMyBuildCopies(main)).toBe(2);
  });

  it("rejects malformed bundles and duplicate build IDs", () => {
    expect(() => parseMyBuildsBundle("{")).toThrow("not valid JSON");
    const duplicate = structuredClone(validBundle);
    duplicate.entries.push({ ...duplicate.entries[0] });
    expect(isMyBuildBundle(duplicate)).toBe(false);
    const invalidRow = structuredClone(validBundle);
    (invalidRow.entries[0].sourceRecord.main as Array<{ name: string; quantity: number }>)[0].quantity = 0;
    expect(isMyBuildBundle(invalidRow)).toBe(false);
  });

  it("clears only the private My Builds key", () => {
    const storage = new MemoryStorage();
    storage.setItem("unrelated-local-setting", "keep");
    savePrivateMyBuildsBundle(validBundle, storage);
    clearPrivateMyBuildsBundle(storage);
    expect(storage.getItem(PRIVATE_MY_BUILDS_STORAGE_KEY)).toBeNull();
    expect(storage.getItem("unrelated-local-setting")).toBe("keep");
  });
});
