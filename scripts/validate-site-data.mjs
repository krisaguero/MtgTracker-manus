import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const errors = [];

function fail(message) {
  errors.push(message);
}

function readJsonStrict(relPath) {
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    fail(`${relPath}: file does not exist`);
    return null;
  }
  const raw = fs.readFileSync(fullPath, "utf8");
  if (!raw.trim()) {
    fail(`${relPath}: file is empty`);
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch (err) {
    fail(`${relPath}: invalid JSON (${err.message})`);
    return null;
  }
}

function validateJournalArticles() {
  const relPath = "client/src/data/journalArticles.json";
  const articles = readJsonStrict(relPath);
  if (!articles) return;

  if (!Array.isArray(articles) || articles.length === 0) {
    fail(`${relPath}: expected a non-empty array of articles`);
    return;
  }

  const seenSlugs = new Set();
  const imageKeyRegex = /(image|img|thumb|cover|hero|banner)/i;

  articles.forEach((article, idx) => {
    if (!article || typeof article !== "object") {
      fail(`${relPath}[${idx}]: expected an object`);
      return;
    }

    if (typeof article.slug !== "string" || !article.slug.trim()) {
      fail(`${relPath}[${idx}]: missing or empty slug`);
    } else if (seenSlugs.has(article.slug)) {
      fail(`${relPath}[${idx}]: duplicate slug "${article.slug}"`);
    } else {
      seenSlugs.add(article.slug);
    }

    if (typeof article.title !== "string" || !article.title.trim()) {
      fail(`${relPath}[${idx}] (${article.slug || "unknown"}): missing or empty title`);
    }

    const hasDate =
      (typeof article.publishedAt === "string" && article.publishedAt.trim().length > 0) ||
      (typeof article.dateLabel === "string" && article.dateLabel.trim().length > 0);
    if (!hasDate) {
      fail(`${relPath}[${idx}] (${article.slug || "unknown"}): missing publishedAt or dateLabel`);
    }

    for (const [key, val] of Object.entries(article)) {
      if (imageKeyRegex.test(key) && val !== undefined && val !== null) {
        if (typeof val !== "string" || !val.trim()) {
          fail(`${relPath}[${idx}] (${article.slug || "unknown"}): empty image field "${key}"`);
        }
      }
    }
  });

  console.log(`OK: ${relPath} (${articles.length} articles validated)`);
}

function validateSpoilerRadar() {
  const relPath = "client/public/data/spoiler-radar.json";
  const data = readJsonStrict(relPath);
  if (!data) return;

  if (typeof data !== "object" || Array.isArray(data)) {
    fail(`${relPath}: expected a JSON object`);
    return;
  }

  if (typeof data.updatedAt !== "string" || !data.updatedAt.trim()) {
    fail(`${relPath}: missing or empty updatedAt`);
  }

  if (typeof data.quietDay !== "boolean") {
    fail(`${relPath}: quietDay must be a boolean`);
  }

  if (!Array.isArray(data.highlights)) {
    fail(`${relPath}: highlights must be an array`);
  } else if (data.quietDay === false && data.highlights.length === 0) {
    fail(`${relPath}: highlights cannot be empty when quietDay is false`);
  }

  console.log(
    `OK: ${relPath} (updatedAt=${data.updatedAt}, quietDay=${data.quietDay}, highlights=${Array.isArray(data.highlights) ? data.highlights.length : 0})`
  );
}

function validateDeckboxGalleryParity() {
  const metaPath = "client/src/data/deckboxBattleBoxMetadata.json";
  const galleryPath = "client/public/data/deck-gallery.json";

  const meta = readJsonStrict(metaPath);
  const gallery = readJsonStrict(galleryPath);
  if (!meta || !gallery) return;

  if (!Array.isArray(meta) || meta.length === 0) {
    fail(`${metaPath}: expected a non-empty array`);
    return;
  }

  const galleryEntries = Array.isArray(gallery.entries) ? gallery.entries : null;
  if (!galleryEntries || galleryEntries.length === 0) {
    fail(`${galleryPath}: expected a non-empty entries array`);
    return;
  }

  const galleryIds = new Set(
    galleryEntries
      .map((entry) => entry?.id)
      .filter((id) => typeof id === "string" && id.trim().length > 0)
  );

  const seenDeckIds = new Set();
  for (const [idx, entry] of meta.entries()) {
    if (!entry || typeof entry.deckId !== "string" || !entry.deckId.trim()) {
      fail(`${metaPath}[${idx}]: missing or empty deckId`);
      continue;
    }
    if (seenDeckIds.has(entry.deckId)) {
      fail(`${metaPath}[${idx}]: duplicate deckId "${entry.deckId}"`);
    }
    seenDeckIds.add(entry.deckId);

    if (!galleryIds.has(entry.deckId)) {
      fail(`${metaPath}[${idx}]: deckId "${entry.deckId}" not found in ${galleryPath}`);
    }
  }

  console.log(
    `OK: ${metaPath} parity against ${galleryPath} (${meta.length} deckbox entries matched against ${galleryIds.size} gallery entries)`
  );
}

function validatePeriodBattleBoxes() {
  const relPath = "client/src/data/periodBattleBoxes.ts";
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    fail(`${relPath}: file does not exist`);
    return;
  }

  const source = fs.readFileSync(fullPath, "utf8");
  const deckRegex = /id:\s*"([^"]+)",\s*\n\s*name:\s*"([^"]+)"[\s\S]*?cards:\s*\[([\s\S]*?)\],/g;
  const decks = [];
  let match;

  while ((match = deckRegex.exec(source)) !== null) {
    const id = match[1];
    const name = match[2];
    const cardsBlock = match[3];
    const counts = [...cardsBlock.matchAll(/count:\s*(\d+)/g)].map((m) => Number(m[1]));
    const total = counts.reduce((sum, n) => sum + n, 0);
    decks.push({ id, name, total });
    if (total !== 60) {
      fail(`${relPath}: deck "${id}" (${name}) has ${total} cards (expected 60)`);
    }
  }

  if (decks.length === 0) {
    fail(`${relPath}: no Battle Box decks found to validate`);
    return;
  }

  console.log(`OK: ${relPath} (${decks.length} decks, all 60 cards)`);
}

function main() {
  validateJournalArticles();
  validateSpoilerRadar();
  validateDeckboxGalleryParity();
  validatePeriodBattleBoxes();

  if (errors.length > 0) {
    console.error("\nSite data validation failed:");
    for (const err of errors) {
      console.error(` - ${err}`);
    }
    process.exit(1);
  }

  console.log("\nAll site data validations passed.");
}

main();
