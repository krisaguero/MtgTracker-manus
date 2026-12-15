import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { loadCustomSetCards, parseDuelDecklist } from "./_core/duelParse";

const VAULT_DIR = path.resolve(
  process.cwd(),
  "client",
  "public",
  "decklists",
  "sidekick-vault"
);

describe("custom-set-cards registry & duelParse", () => {
  it("loads custom-set-cards.json without fabricated rules metadata", () => {
    const registry = loadCustomSetCards();
    const entries = Object.values(registry.cards);
    expect(entries.length).toBeGreaterThan(100);

    for (const entry of entries) {
      expect(entry.name).toBeTruthy();
      expect(["SWTG", "STZA"]).toContain(entry.set);
      expect(entry.source).toBe("local_custom_override");
      expect(entry.decklists.length).toBeGreaterThan(0);
      expect(entry).not.toHaveProperty("mana_cost");
      expect(entry).not.toHaveProperty("oracle_text");
      expect(entry).not.toHaveProperty("custom_mechanics");
    }
  });

  it("resolves Star Wars and Starfleet custom card names from all 6 sidekick-vault decklists", () => {
    const registry = loadCustomSetCards();
    const files = fs
      .readdirSync(VAULT_DIR)
      .filter((name) => name.endsWith(".txt"))
      .sort();

    expect(files).toHaveLength(6);

    for (const file of files) {
      const content = fs.readFileSync(path.join(VAULT_DIR, file), "utf-8");
      const parsed = parseDuelDecklist(content, registry);
      expect(parsed.totalCount).toBeGreaterThanOrEqual(60);
      expect(parsed.resolvedCustomCards.length).toBeGreaterThan(0);
    }
  });

  it("handles 2x notation, comments, and case-insensitive custom card lookup", () => {
    const registry = loadCustomSetCards();
    const parsed = parseDuelDecklist(
      [
        "// COMMANDER",
        "1 darth sidious, sith lord",
        "2x AT-AT",
        "4 Plains",
      ].join("\n"),
      registry
    );

    expect(parsed.totalCount).toBe(7);
    expect(parsed.resolvedCustomCards.map((c) => c.name)).toEqual([
      "Darth Sidious, Sith Lord",
      "AT-AT",
    ]);
  });
});
