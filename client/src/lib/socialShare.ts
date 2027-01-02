export const PUBLIC_SITE_ORIGIN =
  "https://mtg-tracker-manus-current.vercel.app";
const PRIVATE_SWERVE_PART_PATTERN =
  /(?:^|\/)precon-swerve-part-(?:9|10)(?:-[^/]*)?(?:\/|$)/i;

export type SocialShareTargets = {
  url: string;
  message: string;
  facebook: string;
  x: string;
  whatsapp: string;
};

/**
 * Build a clean canonical link only for public card, Deck Gallery, and
 * single-segment Battle Box detail routes.
 * Query strings and fragments are intentionally discarded; private routes are
 * never converted into shareable links.
 */
export function buildPublicShareUrl(path: string): string | null {
  if (typeof path !== "string") return null;
  const pathWithoutState = path.trim().split(/[?#]/, 1)[0];
  if (!pathWithoutState.startsWith("/") || pathWithoutState.startsWith("//")) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(pathWithoutState, PUBLIC_SITE_ORIGIN);
  } catch {
    return null;
  }
  if (parsed.origin !== PUBLIC_SITE_ORIGIN) return null;

  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(parsed.pathname);
  } catch {
    return null;
  }

  const normalizedPath = parsed.pathname.replace(/\/+$/, "") || "/";
  const normalizedDecodedPath = decodedPath.replace(/\/+$/, "") || "/";
  const isPublicDeckGalleryPath =
    normalizedPath === "/deck-gallery" ||
    normalizedPath.startsWith("/deck-gallery/");
  const isPublicBrewsPath = normalizedPath === "/brews";
  const isPublicCardPath = /^\/card\/[^/]+$/i.test(normalizedPath);
  const isPublicBattleBoxPath =
    /^\/battle-box\/[^/]+$/i.test(normalizedPath) &&
    /^\/battle-box\/[^/]+$/i.test(normalizedDecodedPath);
  if (!isPublicDeckGalleryPath && !isPublicCardPath && !isPublicBattleBoxPath && !isPublicBrewsPath) {
    return null;
  }
  if (PRIVATE_SWERVE_PART_PATTERN.test(decodedPath)) return null;

  return `${PUBLIC_SITE_ORIGIN}${normalizedPath}`;
}

/** Share text deliberately excludes deck contents, inventory, quantities, and prices. */
export function buildSocialShareTargets(
  path: string,
  refCode?: string
): SocialShareTargets | null {
  const baseUrl = buildPublicShareUrl(path);
  if (!baseUrl) return null;
  let url = baseUrl;
  if (refCode && /^dt-[a-z0-9]+$/.test(refCode)) {
    const parsed = new URL(baseUrl);
    parsed.searchParams.set("ref", refCode);
    url = parsed.toString();
  }

  const message = "View this page on DeckTune";
  return {
    url,
    message,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}&url=${encodeURIComponent(url)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}`,
  };
}
