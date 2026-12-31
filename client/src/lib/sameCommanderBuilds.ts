import type { DeckGalleryEntry } from "@/lib/deckGallery";

export type SameCommanderBuildMatch = {
  entry: DeckGalleryEntry;
  href: string;
};

export function sameCommanderBuilds(
  entries: readonly DeckGalleryEntry[],
  commanderName: string,
): SameCommanderBuildMatch[] {
  const needle = commanderName.trim().toLocaleLowerCase();
  if (!needle) return [];
  return entries
    .filter((entry) => entry.helm.status === "assigned"
      && entry.helm.commanders.some((commander) => commander.name.trim().toLocaleLowerCase() === needle))
    .map((entry) => ({
      entry,
      href: `/deck-gallery/${encodeURIComponent(entry.slug || entry.id)}`,
    }))
    .sort((a, b) => a.entry.title.localeCompare(b.entry.title));
}
