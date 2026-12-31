import React from "react";

const flareByPart: Record<number, string> = {
  1: "/images/zine/flare-tabletop-coffee-mug-320.webp",
  2: "/images/zine/flare-starburst-spark-320.webp",
  3: "/images/zine/flare-fanned-deck-badge-320.webp",
};

export function NewPlayerGuideArt({ part }: { part?: number }) {
  const src = part ? flareByPart[part] : undefined;
  if (!src) return null;

  return (
    <div className="journal-new-player-art" aria-hidden="true">
      <img src={src} alt="" width="320" height="320" loading="eager" decoding="async" />
    </div>
  );
}
