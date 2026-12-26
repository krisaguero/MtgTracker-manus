import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const readJson = (path: string) =>
  JSON.parse(readFileSync(resolve(process.cwd(), path), "utf8")) as unknown;
const gallery = readJson("client/public/data/deck-gallery.json") as { entries: { id: string }[] };
const roles = readJson("client/src/data/deckGalleryRoles.json") as { entries: { deckId: string }[] };
const articles = readJson("client/src/data/journalArticles.json") as { slug: string; title: string; summary: string; body: string }[];

describe("public gallery access boundary", () => {
  it("omits the legacy custom deck and its card-role annotations from anonymous data", () => {
    expect(gallery.entries.some((entry) => entry.id.toLowerCase().includes("borg-cube"))).toBe(false);
    expect(roles.entries.some((entry) => entry.deckId.toLowerCase().includes("borg-cube"))).toBe(false);
  });

  it("keeps the replacement strategy article generic and free of personal card-count or spend claims", () => {
    const borgArticles = articles.filter((article) => article.slug.startsWith("borg-cube-"));
    expect(borgArticles).toHaveLength(1);
    const replacement = borgArticles[0];
    expect(replacement.slug).toBe("borg-cube-commander-artifact-strategy");
    expect(replacement).toBeDefined();
    expect(JSON.stringify(replacement)).not.toMatch(/\b\d{1,3}(?:,\d{3})+\s+cards?\b|\$\s*\d|zero[\s-]?dollar|spend(?:ing)?\s+claims?|100-card visual decklist/i);
  });
});
