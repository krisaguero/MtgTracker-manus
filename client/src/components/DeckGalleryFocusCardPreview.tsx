import React, { useEffect, useState } from "react";
import { getDeckGalleryCardImageUri, getPublicCardImageSrcSet } from "@/lib/deckGalleryImageUris";
import { getMarketCardImageUrls } from "@/lib/marketCardArtLookup";
import type { DeckGalleryFocusCard } from "@/lib/deckGalleryFocusCard";

type GalleryDensity = "cozy" | "compact";

type DeckGalleryFocusCardPreviewProps = {
  focus: DeckGalleryFocusCard;
  density: GalleryDensity;
};

type FallbackImage = { name: string; uri: string | null };

export function DeckGalleryFocusCardPreview({
  focus,
  density,
}: DeckGalleryFocusCardPreviewProps) {
  const imageUri = getDeckGalleryCardImageUri(focus.name, "normal");
  const srcSet = imageUri ? getPublicCardImageSrcSet(focus.name) : undefined;
  const [localImageFailed, setLocalImageFailed] = useState(false);
  const [fallback, setFallback] = useState<FallbackImage | null>(null);

  useEffect(() => {
    setLocalImageFailed(false);
    setFallback(null);
  }, [focus.name, imageUri]);

  useEffect(() => {
    if (imageUri && !localImageFailed) return;
    if (fallback?.name === focus.name) return;

    let active = true;
    setFallback({ name: focus.name, uri: null });
    void getMarketCardImageUrls(focus.name).then(urls => {
      if (!active) return;
      setFallback({
        name: focus.name,
        uri: urls?.normal ?? urls?.small ?? null,
      });
    });

    return () => {
      active = false;
    };
  }, [focus.name, imageUri, localImageFailed, fallback]);

  const fallbackUri = fallback?.name === focus.name ? fallback.uri : undefined;
  const activeUri = imageUri && !localImageFailed ? imageUri : fallbackUri;
  const compact = density === "compact";

  return (
    <figure
      className="min-w-0 self-start"
      aria-label={`${focus.label}: ${focus.name}`}
    >
      <div className="overflow-hidden border border-border bg-gradient-to-br from-primary/15 via-muted to-amber-500/15 shadow-sm">
        {activeUri ? (
          <img
            src={activeUri}
            srcSet={imageUri && !localImageFailed ? srcSet : undefined}
            sizes={compact ? "60px" : "80px"}
            alt={focus.name}
            loading="lazy"
            decoding="async"
            className="block aspect-[488/680] w-full object-cover"
            onError={() => {
              if (imageUri && !localImageFailed) setLocalImageFailed(true);
              else setFallback({ name: focus.name, uri: null });
            }}
          />
        ) : (
          <div
            role="img"
            aria-label={`${focus.name} card art unavailable`}
            className="flex aspect-[488/680] items-center justify-center p-1.5 text-center font-mono text-[9px] font-bold leading-3 text-muted-foreground"
          >
            {focus.name}
          </div>
        )}
      </div>
      <figcaption className="mt-1.5 text-center">
        <span className="block break-words font-mono text-[8px] font-black uppercase leading-3 tracking-wide text-primary">
          {focus.label}
        </span>
        <span
          className={`mt-0.5 block break-words text-[9px] leading-3 text-muted-foreground ${compact ? "line-clamp-2" : "line-clamp-3"}`}
        >
          {focus.name}
        </span>
      </figcaption>
    </figure>
  );
}
