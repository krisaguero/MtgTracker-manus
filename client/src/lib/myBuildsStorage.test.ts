import { describe, expect, it } from "vitest";
import {
  addCardToMyBuildEntry,
  addPrivateCommanderLinks,
  clearPrivateMyBuildsBundle,
  countMyBuildCopies,
  createManualMyBuildEntry,
  decrementMyBuildCardInEntry,
  getMyBuildCards,
  getMyBuildCommanderNames,
  isMyBuildBundle,
  localizeImportedMyBuildBundle,
  loadPrivateMyBuildsBundle,
  loadPrivateMyStuffLocalState,
  mergePrivateMyBuildBundles,
  myBuildStatusLabel,
  parseCommanderNamesFromBrowserBackup,
  parseMyBuildsBundle,
  PRIVATE_COMMANDER_LINKS_STORAGE_KEY,
  PRIVATE_MY_BUILDS_STORAGE_KEY,
  PRIVATE_MY_STUFF_LOCAL_STATE_KEY,
  removePrivateCommanderLink,
  savePrivateMyStuffLocalState,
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
  it("validates, parses, and saves a private bundle in the atomic My Stuff local snapshot", () => {
    const storage = new MemoryStorage();
    expect(isMyBuildBundle(validBundle)).toBe(true);
    expect(parseMyBuildsBundle(JSON.stringify(validBundle))).toEqual(validBundle);
    savePrivateMyBuildsBundle(validBundle, storage);
    expect(storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY)).not.toBeNull();
    expect(loadPrivateMyBuildsBundle(storage)).toEqual(validBundle);
  });

  it("loads the two legacy local keys and persists both values together", () => {
    const storage = new MemoryStorage();
    storage.setItem(PRIVATE_MY_BUILDS_STORAGE_KEY, JSON.stringify(validBundle));
    storage.setItem(PRIVATE_COMMANDER_LINKS_STORAGE_KEY, JSON.stringify({ schemaVersion: 1, privacy: "private-local-only", commanders: ["Example Commander"] }));

    const legacy = loadPrivateMyStuffLocalState(storage);
    const saved = savePrivateMyStuffLocalState(legacy, storage);

    expect(saved.builds).toEqual(validBundle);
    expect(saved.commanders).toEqual(["Example Commander"]);
    expect(JSON.parse(storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY) || "null")).toMatchObject({
      builds: validBundle,
      commanders: ["Example Commander"],
    });
  });

  it("preserves main and sideboard sections as distinct rows", () => {
    const entry = validBundle.entries[0];
    const main = getMyBuildCards(entry.sourceRecord, "main");
    const sideboard = getMyBuildCards(entry.sourceRecord, "sideboard");
    expect(main.map((row) => [row.name, row.quantity])).toEqual([["Example Card", 2]]);
    expect(sideboard.map((row) => [row.name, row.quantity])).toEqual([["Side Card", 1]]);
    expect(countMyBuildCopies(main)).toBe(2);
  });

  it("creates a manual Commander build and adds cards into distinct zones", () => {
    const entry = createManualMyBuildEntry("A fresh brew", "Example Commander");
    expect(entry).toMatchObject({ title: "A fresh brew", commander: "Example Commander", status: "in_brewery", statusLabel: "In the Brewery", syncScope: "manual" });
    expect(isMyBuildBundle({ ...validBundle, entries: [entry] })).toBe(true);

    const oneCopy = addCardToMyBuildEntry(entry, "main", "Example Card", 1);
    const threeCopies = addCardToMyBuildEntry(oneCopy, "main", "example card", 2);
    const sideboard = addCardToMyBuildEntry(threeCopies, "sideboard", "Side Card", 1);
    expect(getMyBuildCards(sideboard.sourceRecord, "main")).toEqual([{ name: "Example Card", quantity: 3 }]);
    expect(getMyBuildCards(sideboard.sourceRecord, "sideboard")).toEqual([{ name: "Side Card", quantity: 1 }]);
    const twoCopies = decrementMyBuildCardInEntry(sideboard, "main", "EXAMPLE CARD");
    const oneCopyLeft = decrementMyBuildCardInEntry(twoCopies, "main", "Example Card");
    const removed = decrementMyBuildCardInEntry(oneCopyLeft, "main", "Example Card");
    expect(getMyBuildCards(twoCopies.sourceRecord, "main")).toEqual([{ name: "Example Card", quantity: 2 }]);
    expect(getMyBuildCards(removed.sourceRecord, "main")).toEqual([]);
  });

  it("shows the requested build status labels", () => {
    expect(myBuildStatusLabel("in_brewery")).toBe("In the Brewery");
    expect(myBuildStatusLabel("complete")).toBe("Complete · upgrade paths open");
  });

  it("merges new entries and refreshes matching IDs without replacing unrelated local entries", () => {
    const current = structuredClone(validBundle);
    current.entries.push({
      id: "untouched-build",
      title: "Keep this build",
      commander: "Another Commander",
      status: "in_brewery",
      statusLabel: "In the Brewery",
      sourceRecord: { main: [{ name: "Keep Card", quantity: 1 }] },
    });
    const incoming = structuredClone(validBundle);
    incoming.entries[0].title = "Refreshed Build";
    const result = mergePrivateMyBuildBundles(current, incoming);

    expect(result).toMatchObject({ addedCount: 0, refreshedCount: 1 });
    expect(result.bundle.entries.map((entry) => entry.title)).toEqual([
      "Refreshed Build",
      "Keep this build",
    ]);
  });

  it("strips the sync marker from entries imported through a private bundle", () => {
    const incoming = structuredClone(validBundle);
    incoming.entries[0].syncScope = "manual";

    const localized = localizeImportedMyBuildBundle(incoming);
    const result = mergePrivateMyBuildBundles(null, incoming);

    expect(localized.entries[0].syncScope).toBeUndefined();
    expect(result.bundle.entries[0].syncScope).toBeUndefined();
  });

  it("collects a distinct commander list from imported build entries", () => {
    const bundle = structuredClone(validBundle);
    bundle.entries.push({ ...bundle.entries[0], id: "another-build" });
    expect(getMyBuildCommanderNames(bundle)).toEqual(["Example Commander"]);
  });

  it("keeps commander links in the atomic local snapshot and deduplicates names case-insensitively", () => {
    const storage = new MemoryStorage();
    const result = addPrivateCommanderLinks(["Example Commander", "example commander"], storage);
    expect(result.addedCount).toBe(1);
    expect(result.bundle.commanders).toEqual(["Example Commander"]);
    expect(storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY)).toContain("Example Commander");
    expect(storage.getItem(PRIVATE_MY_BUILDS_STORAGE_KEY)).toBeNull();

    const removed = removePrivateCommanderLink("EXAMPLE COMMANDER", storage);
    expect(removed.commanders).toEqual([]);
    expect(storage.getItem(PRIVATE_MY_STUFF_LOCAL_STATE_KEY)).toContain('"commanders":[]');
  });

  it("extracts only commander names from recent-deck navigation records", () => {
    const backup = JSON.stringify({
      "mtgtracker-recent-decks": JSON.stringify([
        { commander: "Example Captain // Example Partner", deck: "private-deck-row" },
        { commander: "Second Captain" },
        { title: "No commander field" },
      ]),
      "mtgtracker-private-inventory": "not imported by this helper",
    });

    expect(parseCommanderNamesFromBrowserBackup(backup)).toEqual([
      "Example Captain",
      "Example Partner",
      "Second Captain",
    ]);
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

  it("clears the private My Builds value while preserving unrelated local settings", () => {
    const storage = new MemoryStorage();
    storage.setItem("unrelated-local-setting", "keep");
    savePrivateMyBuildsBundle(validBundle, storage);
    clearPrivateMyBuildsBundle(storage);
    expect(storage.getItem(PRIVATE_MY_BUILDS_STORAGE_KEY)).toBeNull();
    expect(loadPrivateMyBuildsBundle(storage)).toBeNull();
    expect(storage.getItem("unrelated-local-setting")).toBe("keep");
  });
});
