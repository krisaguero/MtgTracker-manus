import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DeckGalleryPayload } from "@/lib/deckGallery";
import { getDeckGalleryCardImageUri, getPublicCardImageSrcSet } from "@/lib/deckGalleryImageUris";
import { getDeckGalleryFocusCard } from "@/lib/deckGalleryFocusCard";
import { DeckGalleryFocusCardPreview } from "./DeckGalleryFocusCardPreview";

const payload = JSON.parse(
  readFileSync(resolve(process.cwd(), "client/public/data/deck-gallery.json"), "utf8")
) as DeckGalleryPayload;

function galleryEntry(id: string) {
  const match = payload.entries.find(entry => entry.id === id);
  if (!match) throw new Error(`Missing public Gallery entry: ${id}`);
  return match;
}

describe("DeckGalleryFocusCardPreview", () => {
  it("shows a focus label, card name, and responsive direct-CDN card image", () => {
    const entry = galleryEntry("star-trek-zero-cut-picard-commander");
    const focus = getDeckGalleryFocusCard(entry);
    if (!focus) throw new Error("Expected the source entry to have a focus card");

    const imageUri = getDeckGalleryCardImageUri(focus.name, "normal");
    const srcSet = getPublicCardImageSrcSet(focus.name);
    if (!imageUri || !srcSet) throw new Error(`Expected mapped art for ${focus.name}`);

    const html = renderToStaticMarkup(
      <DeckGalleryFocusCardPreview focus={focus} density="cozy" />
    );

    expect(html).toContain('aria-label="Commander focus: Captain Jean-Luc Picard"');
    expect(html).toContain('alt="Captain Jean-Luc Picard"');
    expect(html).toContain(imageUri);
    expect(html).toContain(srcSet);
    expect(html).toContain("https://cards.scryfall.io/");
  });
});
