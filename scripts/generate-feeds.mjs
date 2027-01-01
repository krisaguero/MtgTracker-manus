import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const DEFAULT_ORIGIN = "https://mtg-tracker-manus-current.vercel.app";
const SITE_URL = (process.env.SITE_URL || DEFAULT_ORIGIN).replace(/\/+$/, "");
const SITEMAP_NS = "http" + "://www.sitemaps.org/schemas/sitemap/0.9";
const ATOM_NS = "http" + "://www.w3.org/2005/Atom";

function readJson(relPath) {
  const fullPath = path.join(ROOT, relPath);
  return JSON.parse(fs.readFileSync(fullPath, "utf8"));
}

function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function articlePublishedAt(article) {
  const explicit = String(article?.publishedAt ?? "");
  if (/^\d{4}-\d{2}-\d{2}$/.test(explicit)) {
    const parsed = new Date(`${explicit}T00:00:00.000Z`);
    if (!Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === explicit) return explicit;
  }
  const match = String(article?.dateLabel ?? "").match(/([A-Z][a-z]+ \d{1,2}, \d{4})/);
  if (match) {
    const parsed = new Date(`${match[1]} 00:00:00 UTC`);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  }
  throw new Error(`Published article ${article?.slug ?? "(unknown)"} has no valid publication date`);
}

function slugify(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function extractPeriodBattleBoxDeckIds(relPath) {
  const fullPath = path.join(ROOT, relPath);
  const source = fs.readFileSync(fullPath, "utf8");
  const ids = [];
  const deckRegex = /decks:\s*\[([\s\S]*?)\n\s*\],/g;
  let blockMatch;
  while ((blockMatch = deckRegex.exec(source)) !== null) {
    const idRegex = /id:\s*"([^"]+)"/g;
    let idMatch;
    while ((idMatch = idRegex.exec(blockMatch[1])) !== null) {
      ids.push(idMatch[1]);
    }
  }
  return ids;
}

function generateSitemap(articles) {
  const urlMap = new Map();
  const addUrl = (routePath, lastmod, changefreq = "weekly", priority = "0.7") => {
    const normalized = routePath.startsWith("/") ? routePath : `/${routePath}`;
    const loc = `${SITE_URL}${normalized}`;
    if (!urlMap.has(loc)) {
      urlMap.set(loc, { loc, lastmod, changefreq, priority });
    }
  };

  const today = new Date().toISOString().slice(0, 10);

  // Core static routes
  addUrl("/", today, "daily", "1.0");
  addUrl("/blog", today, "daily", "0.9");
  addUrl("/deck-gallery", today, "weekly", "0.9");
  addUrl("/battle-box", today, "weekly", "0.9");
  addUrl("/arena-duel", today, "weekly", "0.8");
  addUrl("/sitemap", today, "weekly", "0.5");
  addUrl("/roadmap", today, "weekly", "0.8");
  addUrl("/precons", today, "weekly", "0.8");

  // Blog posts
  for (const article of articles) {
    if (article?.slug) {
      addUrl(`/blog/${article.slug}`, article.publishedAt || today, "monthly", "0.8");
    }
  }

  // Deck gallery slugs
  const deckGallery = readJson("client/public/data/deck-gallery.json");
  const galleryEntries = Array.isArray(deckGallery?.entries) ? deckGallery.entries : [];
  for (const entry of galleryEntries) {
    if (entry?.id) {
      addUrl(`/deck-gallery/${entry.id}`, today, "monthly", "0.7");
    }
  }

  // Deckbox Battle Box slugs
  const deckboxBattleBoxes = readJson("client/src/data/deckboxBattleBoxMetadata.json");
  if (Array.isArray(deckboxBattleBoxes)) {
    for (const entry of deckboxBattleBoxes) {
      if (entry?.deckId) {
        addUrl(`/battle-box/deckbox/${entry.deckId}`, today, "monthly", "0.7");
      }
    }
  }

  // Period Battle Box slugs
  const periodDeckIds = extractPeriodBattleBoxDeckIds("client/src/data/periodBattleBoxes.ts");
  for (const deckId of periodDeckIds) {
    addUrl(`/battle-box/${deckId}`, today, "monthly", "0.7");
  }
  addUrl("/battle-box/star-trek-zero-cut", today, "monthly", "0.7");

  // Precon catalog slugs
  const preconCatalog = readJson("client/src/data/mtgjsonPreconCatalog.json");
  const preconDecks = Array.isArray(preconCatalog?.decks) ? preconCatalog.decks : [];
  for (const deck of preconDecks) {
    if (deck?.code && deck?.name) {
      const deckSlug = slugify(deck.name);
      if (deckSlug) {
        addUrl(`/precon/${deck.code}/${deckSlug}`, deck.releaseDate || today, "monthly", "0.6");
      }
    }
  }

  const urlsXml = Array.from(urlMap.values())
    .map(
      ({ loc, lastmod, changefreq, priority }) => `  <url>
    <loc>${escapeXml(loc)}</loc>${lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : ""}
    <changefreq>${escapeXml(changefreq)}</changefreq>
    <priority>${escapeXml(priority)}</priority>
  </url>`
    )
    .join("\n");

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="${SITEMAP_NS}">
${urlsXml}
</urlset>
`;

  const outPath = path.join(ROOT, "client/public/sitemap.xml");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, sitemapXml, "utf8");
  return urlMap.size;
}

function generateRss(articles) {
  const sorted = articles
    .filter((article) => article?.slug && article?.title)
    .map((article) => ({ article, publishedAt: articlePublishedAt(article) }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  const itemsXml = sorted
    .map(({ article, publishedAt }) => {
      const link = `${SITE_URL}/blog/${article.slug}`;
      const pubDate = new Date(`${publishedAt}T12:00:00Z`).toUTCString();
      const summary = String(article.summary ?? "").trim();
      const description = summary && !/[$£€¥]\s*\d/.test(summary) ? summary : article.title;
      const categoryTag = article.category
        ? `\n      <category>${escapeXml(article.category)}</category>`
        : "";
      return `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <description>${escapeXml(description)}</description>${categoryTag}
    </item>`;
    })
    .join("\n");

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="${ATOM_NS}">
  <channel>
    <title>MTG Recent Sets Tracker — Journal</title>
    <link>${escapeXml(`${SITE_URL}/blog`)}</link>
    <description>Magic: The Gathering market radar, Battle Box builds, and precon swerve journal articles.</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(new Date().toUTCString())}</lastBuildDate>
    <atom:link href="${escapeXml(`${SITE_URL}/rss.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

  const outPath = path.join(ROOT, "client/public/rss.xml");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, rssXml, "utf8");
  return sorted.length;
}

function main() {
  const articles = readJson("client/src/data/journalArticles.json");
  if (!Array.isArray(articles)) {
    throw new Error("client/src/data/journalArticles.json must be an array");
  }
  // Held editorial drafts must never enter public discovery feeds.
  const publishedArticles = articles.filter((article) => article?.draft !== true);
  const rssCount = generateRss(publishedArticles);
  if (process.argv.includes("--rss-only")) {
    console.log(`Generated client/public/rss.xml (${rssCount} items). Sitemap routes were left unchanged.`);
    return;
  }
  const urlCount = generateSitemap(publishedArticles);
  console.log(`Generated client/public/sitemap.xml (${urlCount} URLs) and client/public/rss.xml (${rssCount} items).`);
}

main();
