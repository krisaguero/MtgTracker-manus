import { describe, expect, it } from "vitest";
import type { DeckGalleryEntry } from "@/lib/deckGallery";
import { sameCommanderBuilds } from "./sameCommanderBuilds";

function entry({
  id,
  title,
  status = "assigned",
  commanders,
  slug,
}: {
  id: string;
  title: string;
  status?: "assigned" | "unconfirmed" | "not_a_commander_deck";
  commanders: string[];
  slug?: string;
}): DeckGalleryEntry {
  return {
    id,
    title,
    slug,
    helm: {
      status,
      commanders: commanders.map((name) => ({ name, sourceLocation: "main", proposedZoneMove: false })),
    },
  } as DeckGalleryEntry;
}

describe("sameCommanderBuilds", () => {
  it("returns exact assigned commander matches with internal gallery routes", () => {
    const matches = sameCommanderBuilds([
      entry({ id: "first-build", slug: "custom-first-build", title: "First build", commanders: ["Example Captain"] }),
      entry({ id: "other-commander", title: "Other", commanders: ["Different Captain"] }),
      entry({ id: "inferred", title: "Inferred", status: "unconfirmed", commanders: ["Example Captain"] }),
      entry({ id: "second-build", title: "Second build", commanders: ["EXAMPLE CAPTAIN"] }),
    ], " Example Captain ");

    expect(matches.map((match) => [match.entry.title, match.href])).toEqual([
      ["First build", "/deck-gallery/custom-first-build"],
      ["Second build", "/deck-gallery/second-build"],
    ]);
  });

  it("ignores blank names and does not match a card that is only in the main list", () => {
    expect(sameCommanderBuilds([
      entry({ id: "main-only", title: "Main only", commanders: ["Different Captain"] }),
    ], " ")).toEqual([]);
  });
});
