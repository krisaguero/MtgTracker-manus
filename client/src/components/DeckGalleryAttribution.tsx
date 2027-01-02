import React, { useEffect, useState } from "react";
export type ScryfallAttribution = {
  artist: string;
  normal?: string;
  artCrop?: string;
};
type ScryfallImageUris = { normal?: string; art_crop?: string };
export type ScryfallPrinting = {
  name?: string;
  artist?: string;
  image_uris?: ScryfallImageUris;
  card_faces?: Array<{ artist?: string; image_uris?: ScryfallImageUris }>;
};
type PendingAttribution = {
  name: string;
  resolve: (attribution?: ScryfallAttribution) => void;
};
const attributionCache = new Map<string, ScryfallAttribution>();
const pendingAttributions = new Map<string, PendingAttribution>();
let attributionFlushTimer: ReturnType<typeof setTimeout> | undefined;

function normalizeName(name: string): string {
  return name.trim().toLocaleLowerCase();
}

/** Extract a byline and its artwork only from the requested returned printing. */
export function getScryfallAttributionForName(
  requestedName: string,
  printing: ScryfallPrinting
): ScryfallAttribution | undefined {
  if (!printing.name || normalizeName(printing.name) !== normalizeName(requestedName))
    return undefined;
  const normalFace = printing.card_faces?.find(face => face.image_uris?.normal);
  const artCropFace = printing.card_faces?.find(face => face.image_uris?.art_crop);
  const normal = printing.image_uris?.normal ?? normalFace?.image_uris?.normal;
  const artCrop = printing.image_uris?.art_crop ?? artCropFace?.image_uris?.art_crop;
  const artist = printing.artist?.trim() || normalFace?.artist?.trim() || artCropFace?.artist?.trim();
  if (!artist || (!normal && !artCrop)) return undefined;
  return {
    artist,
    ...(normal ? { normal } : {}),
    ...(artCrop ? { artCrop } : {}),
  };
}

function requestScryfallAttribution(name: string): Promise<ScryfallAttribution | undefined> {
  const key = normalizeName(name);
  const cached = attributionCache.get(key);
  if (cached) return Promise.resolve(cached);
  return new Promise(resolve => {
    const current = pendingAttributions.get(key);
    if (current) {
      const previous = current.resolve;
      current.resolve = attribution => { previous(attribution); resolve(attribution); };
    } else pendingAttributions.set(key, { name: name.trim(), resolve });
    if (attributionFlushTimer === undefined) {
      attributionFlushTimer = setTimeout(() => { void flushScryfallAttributions(); }, 100);
    }
  });
}

async function flushScryfallAttributions() {
  attributionFlushTimer = undefined;
  const batch = Array.from(pendingAttributions.entries()).slice(0, 75);
  for (const [key] of batch) pendingAttributions.delete(key);
  try {
    const response = await fetch("https://api.scryfall.com/cards/collection", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ identifiers: batch.map(([, item]) => ({ name: item.name })) }),
    });
    if (response.ok) {
      const payload = await response.json() as { data?: ScryfallPrinting[] };
      const requested = new Map(batch);
      for (const printing of payload.data ?? []) {
        if (!printing.name) continue;
        const key = normalizeName(printing.name);
        const item = requested.get(key);
        if (!item) continue;
        const attribution = getScryfallAttributionForName(item.name, printing);
        if (attribution) attributionCache.set(key, attribution);
      }
    }
  } catch {
    // On lookup failure, leave both the art and byline unavailable.
  }
  for (const [key, item] of batch) item.resolve(attributionCache.get(key));
  if (pendingAttributions.size && attributionFlushTimer === undefined) {
    // Space follow-up collection requests to respect Scryfall's API.
    attributionFlushTimer = setTimeout(() => { void flushScryfallAttributions(); }, 1100);
  }
}

export function useScryfallArtists(names: string[]): Record<string, ScryfallAttribution> {
  const key = Array.from(new Set(names.map(name => name.trim()).filter(Boolean)))
    .sort()
    .join("\u0000");
  const [attributions, setAttributions] = useState<Record<string, ScryfallAttribution>>({});
  useEffect(() => {
    let active = true;
    const requested = key ? key.split("\u0000") : [];
    Promise.all(requested.map(name => requestScryfallAttribution(name))).then(rows => {
      if (!active) return;
      const resolved: Record<string, ScryfallAttribution> = {};
      requested.forEach((name, index) => { if (rows[index]) resolved[name] = rows[index]!; });
      setAttributions(resolved);
    });
    return () => { active = false; };
  }, [key]);
  return attributions;
}

export function DeckGalleryAttribution() {
  return (
    <p className="mt-8 border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
      Card art is shown only when Scryfall provides a verified artist byline; the artist appears beside each image. Images are provided by{" "}
      <a href="https://scryfall.com/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
        Scryfall
      </a>
      . Card imagery © Wizards of the Coast.
      This independent fan content is not produced or endorsed by Wizards. See the{" "}
      <a href="https://company.wizards.com/en/legal/fancontentpolicy" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
        Wizards of the Coast Fan Content Policy
      </a>
      .
    </p>
  );
}
