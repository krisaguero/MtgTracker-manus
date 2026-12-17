import type { DeckGalleryEntry } from "@/lib/deckGallery";
import { getDeckGalleryRoleReading } from "@/lib/deckGalleryRoles";
import { resolveMakesItHum } from "@/lib/makesItHum";

export type DeckGalleryFocusCard = {
  name: string;
  label: "Commander focus" | "Makes it hum";
};

/**
 * Pick a public, source-backed visual for a Gallery list card. An assigned helm
 * is the clearest main focus; lists without an assigned commander reuse the
 * same Make It Hum picks shown on the individual deck page.
 */
export function getDeckGalleryFocusCard(
  entry: DeckGalleryEntry
): DeckGalleryFocusCard | null {
  if (entry.helm?.status === "assigned") {
    const commander = entry.helm.commanders.find(card => card.name.trim());
    if (commander) return { name: commander.name, label: "Commander focus" };
  }

  const roleReading = getDeckGalleryRoleReading(entry.id);
  const makeItHum = resolveMakesItHum({
    deckId: entry.id,
    roleReading,
    cards: entry.main,
  }).find(pick => pick.card.trim());

  return makeItHum ? { name: makeItHum.card, label: "Makes it hum" } : null;
}
