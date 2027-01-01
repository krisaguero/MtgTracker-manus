type ScryfallIdentityCard = {
  name?: unknown;
  card_faces?: Array<{ name?: unknown }> | null;
};

function normalizedIdentity(value: unknown): string {
  return typeof value === 'string' ? value.trim().normalize('NFC').toLowerCase() : '';
}

export function isLookupForRequestedRoute(lookup: { requestedName: string }, requestedName: string): boolean {
  return lookup.requestedName === requestedName;
}

/**
 * Match the requested card identity exactly. Scryfall names double-faced and
 * split cards by their combined name, while search links may name one face.
 */
export function matchesRequestedCardIdentity(card: ScryfallIdentityCard, requestedName: string): boolean {
  const requested = normalizedIdentity(requestedName);
  if (!requested) return false;
  if (normalizedIdentity(card.name) === requested) return true;
  return Array.isArray(card.card_faces)
    && card.card_faces.some((face) => normalizedIdentity(face?.name) === requested);
}

/** Return the matching face index only when the route names an individual face. */
export function requestedCardFaceIndex(card: ScryfallIdentityCard, requestedName: string): number | null {
  const requested = normalizedIdentity(requestedName);
  if (!requested || normalizedIdentity(card.name) === requested || !Array.isArray(card.card_faces)) return null;
  const index = card.card_faces.findIndex((face) => normalizedIdentity(face?.name) === requested);
  return index < 0 ? null : index;
}
