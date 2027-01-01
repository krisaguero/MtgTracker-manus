import { describe, expect, it } from "vitest";
import { getScryfallAttributionForName } from "@/components/DeckGalleryAttribution";

describe("Scryfall gallery attribution", () => {
  it("returns the artist and normal/art-crop URLs from the same matching printing", () => {
    expect(
      getScryfallAttributionForName("Sol Ring", {
        name: "Sol Ring",
        artist: "Verified Artist",
        image_uris: {
          normal: "https://cards.scryfall.io/normal/sol-ring.jpg",
          art_crop: "https://cards.scryfall.io/art_crop/sol-ring.jpg",
        },
      })
    ).toEqual({
      artist: "Verified Artist",
      normal: "https://cards.scryfall.io/normal/sol-ring.jpg",
      artCrop: "https://cards.scryfall.io/art_crop/sol-ring.jpg",
    });
  });

  it("falls back per image size to that printing's card-face image data", () => {
    expect(
      getScryfallAttributionForName("Fire // Ice", {
        name: "Fire // Ice",
        card_faces: [
          {
            artist: "Face Artist",
            image_uris: {
              normal: "https://cards.scryfall.io/normal/fire.jpg",
              art_crop: "https://cards.scryfall.io/art_crop/fire.jpg",
            },
          },
        ],
      })
    ).toEqual({
      artist: "Face Artist",
      normal: "https://cards.scryfall.io/normal/fire.jpg",
      artCrop: "https://cards.scryfall.io/art_crop/fire.jpg",
    });

    expect(
      getScryfallAttributionForName("Sol Ring", {
        name: "Sol Ring",
        artist: "Verified Artist",
        image_uris: { normal: "https://cards.scryfall.io/normal/sol-ring.jpg" },
        card_faces: [{ image_uris: { art_crop: "https://cards.scryfall.io/art_crop/sol-ring.jpg" } }],
      })
    ).toEqual({
      artist: "Verified Artist",
      normal: "https://cards.scryfall.io/normal/sol-ring.jpg",
      artCrop: "https://cards.scryfall.io/art_crop/sol-ring.jpg",
    });
  });

  it("rejects a different returned name or artwork without an artist byline", () => {
    expect(
      getScryfallAttributionForName("Sol Ring", {
        name: "Arcane Signet",
        artist: "Other Artist",
        image_uris: { normal: "https://cards.scryfall.io/normal/arcane-signet.jpg" },
      })
    ).toBeUndefined();
    expect(
      getScryfallAttributionForName("Sol Ring", {
        name: "Sol Ring",
        image_uris: { normal: "https://cards.scryfall.io/normal/sol-ring.jpg" },
      })
    ).toBeUndefined();
  });
});
