import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function loadPublicJson(relativePath: string) {
  return JSON.parse(readFileSync(new URL(`../../public/${relativePath}`, import.meta.url), "utf8")) as Record<string, any>;
}

const privateDeckIds = [
  "deck-queen-marchesa",
  "deck-queen-marchesa-upgrades",
  "deck-queen-marchesa-equipment",
];
const privateReviewSlugs = ["queen-marchesa", "queen-marchesa-upgrades", "queen-marchesa-equipment"];
const privateTunedChild = "deck-queen-marchesa-tuned-child";

describe("private My Builds public-asset boundary", () => {
  it("keeps Queen list and derivative records out of current public JSON payloads", () => {
    const gallery = loadPublicJson("data/deck-gallery.json");
    const tunedChildren = loadPublicJson("data/deckbox-tuned-children.json");
    const reviews = loadPublicJson("data/deck-brewery-reviews.json");
    const roles = loadPublicJson("../src/data/deckGalleryRoles.json");
    const roleAudit = loadPublicJson("../src/data/deckGalleryFunctionalRoleAudit.json");

    expect(gallery.entries.map((entry: { id: string }) => entry.id)).not.toEqual(expect.arrayContaining(privateDeckIds));
    expect(tunedChildren.children.map((entry: { childSlug: string }) => entry.childSlug)).not.toContain(privateTunedChild);
    expect(reviews.entries.map((entry: { slug: string }) => entry.slug)).not.toEqual(expect.arrayContaining(privateReviewSlugs));
    expect(roles.entries.map((entry: { deckId: string }) => entry.deckId)).not.toEqual(expect.arrayContaining(privateDeckIds));
    expect(roleAudit.entries.map((entry: { deckId: string }) => entry.deckId)).not.toEqual(expect.arrayContaining(privateDeckIds));

    expect(gallery.entries).toHaveLength(172);
    expect(tunedChildren.children).toHaveLength(49);
    expect(tunedChildren.batchValidationSummary.childrenValidated).toBe(49);
    expect(reviews.entries).toHaveLength(163);
    expect(roles.entries).toHaveLength(164);
    expect(roleAudit.entries).toHaveLength(163);
    expect(roleAudit.summary).toMatchObject({
      entriesWithAssignments: 216,
      remainderCopiesBefore: 11253,
      remainderCopiesAfter: 0,
      unmatchedOracleNames: 0,
    });
  });
});
