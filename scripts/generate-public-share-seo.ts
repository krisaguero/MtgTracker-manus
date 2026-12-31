import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PRECON_SWERVE_DECK_GALLERY_ENTRIES } from "../client/src/data/preconSwerveDecks";
import { PERIOD_BATTLE_BOXES } from "../client/src/data/periodBattleBoxes";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DEFAULT_SITE_ORIGIN = "https://mtg-tracker-manus-current.vercel.app";
const PRIVATE_SWERVE_PART_PATTERN = /(?:^|-)part-?(?:0?9|10)(?:-|$)/i;
const MAX_STATIC_ROUTE_SEGMENT_LENGTH = 200;
const MAX_STATIC_DECK_SLUG_LENGTH = 160;

type PublicCard = { name?: string };
type PublicDeck = {
  id: string;
  slug?: string;
  title?: string;
  name?: string;
  main?: PublicCard[];
  sideboard?: PublicCard[];
  groups?: Array<{ cards?: PublicCard[] }>;
};
type CardReference = { card_faces?: Array<{ name?: string }> };
export type PublicSeoRoute = {
  path: string;
  title: string;
  description: string;
};

type PublicSeoInputs = {
  galleryEntries: PublicDeck[];
  swerveEntries: PublicDeck[];
  battleBoxDecks: PublicDeck[];
  cardReferences: Record<string, CardReference>;
};

function safeSlug(value: string | undefined): string | null {
  const slug = value?.trim();
  return slug && slug.length <= MAX_STATIC_DECK_SLUG_LENGTH && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug)
    ? slug
    : null;
}

function isPrivateSwerveId(value: string): boolean {
  return PRIVATE_SWERVE_PART_PATTERN.test(value);
}

function cardNamesFrom(deck: PublicDeck): string[] {
  const names: string[] = [];
  for (const card of [...(deck.main ?? []), ...(deck.sideboard ?? [])]) {
    if (typeof card?.name === "string" && card.name.trim()) names.push(card.name.trim());
  }
  for (const group of deck.groups ?? []) {
    for (const card of group.cards ?? []) {
      if (typeof card?.name === "string" && card.name.trim()) names.push(card.name.trim());
    }
  }
  return names;
}

export function buildPublicSeoRoutes(inputs: PublicSeoInputs): PublicSeoRoute[] {
  const byPath = new Map<string, PublicSeoRoute>();
  const cards = new Map<string, string>();
  const addDeck = (path: string, title: string) => {
    const cleanTitle = title.trim();
    if (!cleanTitle || isPrivateSwerveId(path)) return;
    const route: PublicSeoRoute = {
      path,
      title: `${cleanTitle} | MTG Tracker`,
      description: `Public decklist and card-guide page for ${cleanTitle} on MTG Tracker.`,
    };
    const existing = byPath.get(path.toLowerCase());
    if (existing && existing.title !== route.title) {
      throw new Error(`Conflicting public SEO titles for route ${path}`);
    }
    byPath.set(path.toLowerCase(), route);
  };
  const addCard = (rawName: string) => {
    const name = rawName.trim();
    if (!name || name === "." || name === "..") return;
    let segment: string;
    try {
      segment = encodeURIComponent(name);
    } catch {
      return;
    }
    if (segment.length > MAX_STATIC_ROUTE_SEGMENT_LENGTH) return;
    const key = name.toLocaleLowerCase();
    if (!cards.has(key)) cards.set(key, name);
  };

  for (const entry of inputs.galleryEntries) {
    if (isPrivateSwerveId(entry.id) || isPrivateSwerveId(entry.slug ?? "")) continue;
    const title = entry.title?.trim();
    if (!title) continue;
    const id = safeSlug(entry.id);
    const slug = safeSlug(entry.slug);
    if (id) addDeck(`/deck-gallery/${id}`, title);
    if (slug) addDeck(`/deck-gallery/${slug}`, title);
    cardNamesFrom(entry).forEach(addCard);
  }

  // Swerve parts 9–10 are explicitly excluded before either titles or card rows
  // are read into the public SEO route set.
  for (const entry of inputs.swerveEntries) {
    if (isPrivateSwerveId(entry.id) || isPrivateSwerveId(entry.slug ?? "")) continue;
    const id = safeSlug(entry.id);
    const slug = safeSlug(entry.slug);
    const title = entry.title?.trim();
    if (!title) continue;
    if (id) addDeck(`/deck-gallery/${id}`, title);
    if (slug) addDeck(`/deck-gallery/${slug}`, title);
    cardNamesFrom(entry).forEach(addCard);
  }

  for (const deck of inputs.battleBoxDecks) {
    const id = safeSlug(deck.id);
    const title = (deck.name ?? deck.title)?.trim();
    if (id && title) addDeck(`/battle-box/${id}`, title);
    cardNamesFrom(deck).forEach(addCard);
  }

  for (const [name, reference] of Object.entries(inputs.cardReferences)) {
    addCard(name);
    for (const face of reference.card_faces ?? []) {
      if (typeof face?.name === "string") addCard(face.name);
    }
  }

  for (const name of cards.values()) {
    const segment = encodeURIComponent(name);
    const route: PublicSeoRoute = {
      path: `/card/${segment}`,
      title: `${name} | MTG Tracker Card Profile`,
      description: `Card profile for ${name}, with rules text and public deck connections on MTG Tracker.`,
    };
    if (/\/(?:precon-swerve-part-(?:9|10)(?:-[^/]*)?)(?:\/|$)/i.test(decodeURIComponent(route.path))) continue;
    const key = route.path.toLowerCase();
    const existing = byPath.get(key);
    if (existing && existing.title !== route.title) {
      throw new Error(`Conflicting public SEO titles for route ${route.path}`);
    }
    byPath.set(key, route);
  }

  return [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path));
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

export function renderPublicSeoHtml(
  template: string,
  route: PublicSeoRoute,
  siteOrigin = DEFAULT_SITE_ORIGIN,
): string {
  const origin = siteOrigin.replace(/\/+$/, "");
  const canonical = `${origin}${route.path}`;
  const tags = [
    `<meta name="description" content="${escapeHtml(route.description)}" />`,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    '<meta name="robots" content="index,follow,max-image-preview:large" />',
    '<meta property="og:type" content="website" />',
    `<meta property="og:title" content="${escapeHtml(route.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(route.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    '<meta property="og:site_name" content="MTG Tracker" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${escapeHtml(route.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(route.description)}" />`,
  ].join("\n    ");
  if (!/<title>[\s\S]*?<\/title>/i.test(template)) throw new Error("HTML template has no title element");
  if (!/<!-- BLOG_SEO_START -->[\s\S]*?<!-- BLOG_SEO_END -->/.test(template)) {
    throw new Error("HTML template is missing SEO markers");
  }
  return template
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(route.title)}</title>`)
    .replace(/<!-- BLOG_SEO_START -->[\s\S]*?<!-- BLOG_SEO_END -->/, tags);
}

function appendRoutesToSitemap(
  sitemapPath: string,
  routes: PublicSeoRoute[],
  siteOrigin: string,
): number {
  if (!fs.existsSync(sitemapPath)) return 0;
  const sitemap = fs.readFileSync(sitemapPath, "utf8");
  if (!/<urlset\b[\s\S]*<\/urlset>/i.test(sitemap)) throw new Error("Built sitemap has no urlset");
  const existing = new Set(
    [...sitemap.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)].map((match) => match[1].trim()),
  );
  const additions = routes
    .map((route) => `${siteOrigin.replace(/\/+$/, "")}${route.path}`)
    .filter((url) => !existing.has(url));
  if (!additions.length) return 0;
  const xml = additions
    .map((url) => `  <url>\n    <loc>${escapeHtml(url)}</loc>\n  </url>`)
    .join("\n");
  fs.writeFileSync(sitemapPath, sitemap.replace(/<\/urlset>/i, `${xml}\n</urlset>`), "utf8");
  return additions.length;
}

export function generatePublicShareSeoPages(
  projectRoot = PROJECT_ROOT,
  siteOrigin = process.env.SITE_URL || DEFAULT_SITE_ORIGIN,
): { pages: number; sitemapUrls: number } {
  const outputRoot = path.join(projectRoot, "dist/public");
  const template = fs.readFileSync(path.join(outputRoot, "index.html"), "utf8");
  const gallery = JSON.parse(
    fs.readFileSync(path.join(projectRoot, "client/public/data/deck-gallery.json"), "utf8"),
  ) as { entries: PublicDeck[] };
  const battleBoxDecks = JSON.parse(
    fs.readFileSync(path.join(projectRoot, "client/src/data/retroBattleBox2026.json"), "utf8"),
  ) as PublicDeck[];
  const periodBattleBoxDecks: PublicDeck[] = PERIOD_BATTLE_BOXES.flatMap((box) =>
    box.decks.map((deck) => ({
      id: deck.id,
      title: deck.name,
      main: deck.cards.map((card) => ({ name: card.name })),
    })),
  );
  const cardReferences = JSON.parse(
    fs.readFileSync(path.join(projectRoot, "client/src/data/battleBoxCardReference.json"), "utf8"),
  ) as Record<string, CardReference>;
  const routes = buildPublicSeoRoutes({
    galleryEntries: gallery.entries,
    swerveEntries: PRECON_SWERVE_DECK_GALLERY_ENTRIES,
    battleBoxDecks: [...battleBoxDecks, ...periodBattleBoxDecks],
    cardReferences,
  });
  const rootRoute: PublicSeoRoute = {
    path: "/",
    title: "MTG Tracker | Decks, Card Profiles, and Play Ideas",
    description: "Explore Magic: The Gathering deck guides, card profiles, and open play ideas on MTG Tracker.",
  };
  fs.writeFileSync(path.join(outputRoot, "index.html"), renderPublicSeoHtml(template, rootRoute, siteOrigin), "utf8");

  for (const route of routes) {
    const outputPath = path.resolve(outputRoot, `.${route.path}`, "index.html");
    if (!outputPath.startsWith(`${outputRoot}${path.sep}`)) {
      throw new Error(`SEO output path escaped dist/public: ${route.path}`);
    }
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, renderPublicSeoHtml(template, route, siteOrigin), "utf8");
  }

  const sitemapUrls = appendRoutesToSitemap(
    path.join(outputRoot, "sitemap.xml"),
    routes,
    siteOrigin,
  );
  console.log(
    `Generated crawler-readable metadata for ${routes.length} public deck/card routes and added ${sitemapUrls} sitemap URLs.`,
  );
  return { pages: routes.length, sitemapUrls };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  generatePublicShareSeoPages();
}
