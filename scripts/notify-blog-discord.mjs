import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const SITE_ORIGIN = 'https://mtg-tracker-manus-current.vercel.app';
export const BLOG_DATA_PATH = 'client/src/data/journalArticles.json';
export const DEFAULT_OG_IMAGE = '/og/og-default-1200x630.jpg';

export function loadArticles(raw) {
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

export function publishedSlugs(articles) {
  return new Set(
    articles
      .filter((article) => article && !article.draft && typeof article.slug === 'string')
      .map((article) => article.slug)
  );
}

export function findChangedPublishedArticles(previousArticles, currentArticles, previousSlugs = publishedSlugs(previousArticles)) {
  const previousBySlug = new Map(previousArticles.map((article) => [article.slug, article]));
  return currentArticles.filter((article) => {
    if (!article || article.draft || !article.slug) return false;
    const previous = previousBySlug.get(article.slug);
    if (!previousSlugs.has(article.slug)) return true;
    return JSON.stringify(previous) !== JSON.stringify(article);
  });
}

export function absoluteSiteUrl(pathOrUrl) {
  const value = String(pathOrUrl || '').trim();
  if (/^https?:\/\//i.test(value)) return value;
  if (!value) return SITE_ORIGIN;
  return `${SITE_ORIGIN}${value.startsWith('/') ? '' : '/'}${value}`;
}

/**
 * Strip private or unsafe text from any public Discord payload.
 * Removes emails, owner handle, and owned-card inventory totals. Also
 * neutralizes Discord mass mentions.
 */
export function sanitizePublicText(value, maxLength = 600) {
  return String(value ?? '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email removed]')
    .replace(/\bkrisaguero\b/gi, 'DeckTune')
    .replace(/\b\d[\d,]*\s*(?:copies|owned\s+cards?|cards?\s+owned)\b/gi, '[inventory removed]')
    .replace(/@(everyone|here)\b/gi, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function resolveCoverImage(article) {
  const cover = String(article.ogImage || article.coverImage || '').trim();
  return absoluteSiteUrl(cover || DEFAULT_OG_IMAGE);
}

function resolvePostUrl(article) {
  const slug = String(article.slug || '').trim();
  const canonical = typeof article.canonical === 'string' && article.canonical.startsWith('/blog/') ? article.canonical : `/blog/${slug}`;
  return absoluteSiteUrl(canonical);
}

export function buildBlogAlertPayload(article) {
  const title = sanitizePublicText(article.title || 'New DeckTune post', 256);
  const summary = sanitizePublicText(article.dek || article.summary || '', 600);
  const url = resolvePostUrl(article);
  const coverUrl = resolveCoverImage(article);
  const author = sanitizePublicText(article.author || 'DeckTune', 100);
  const series = sanitizePublicText(article.series || '', 100);
  const category = sanitizePublicText(article.category || 'Journal', 100);
  const tags = Array.isArray(article.tags) ? article.tags.map((tag) => sanitizePublicText(tag, 50)).filter(Boolean) : [];

  const fields = [{ name: 'Author', value: author, inline: true }];
  if (series) fields.push({ name: 'Series', value: series, inline: true });
  fields.push({ name: 'Category', value: category, inline: true });
  if (tags.length) fields.push({ name: 'Tags', value: sanitizePublicText(tags.join(', '), 1000), inline: false });

  return {
    username: 'DeckTune Blog',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title,
        description: summary || title,
        url,
        color: 0xe26a45,
        author: { name: 'New DeckTune blog post', url: SITE_ORIGIN },
        image: { url: coverUrl },
        thumbnail: { url: coverUrl },
        fields,
        footer: { text: `DeckTune · ${SITE_ORIGIN}` },
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

export function validateBlogAlertPayload(payload) {
  const errors = [];
  const embed = payload?.embeds?.[0];
  if (!embed) return { ok: false, errors: ['missing embed'] };
  if (!embed.title) errors.push('embed.title is required');
  if (!embed.url || !embed.url.startsWith(`${SITE_ORIGIN}/blog/`)) errors.push('embed.url must link to a live blog post');
  if (!embed.description) errors.push('embed.description is required');
  if (!embed.image?.url || !embed.image.url.startsWith(SITE_ORIGIN)) errors.push('embed.image.url must be an absolute site URL');
  if (!embed.thumbnail?.url || !embed.thumbnail.url.startsWith(SITE_ORIGIN)) errors.push('embed.thumbnail.url must be an absolute site URL');
  if (embed.image?.url && !/\.(?:jpe?g|png|webp|gif)$/i.test(embed.image.url)) errors.push('embed.image.url must point to an image');
  if (!String(embed.footer?.text || '').includes('DeckTune')) errors.push('embed.footer must link back to DeckTune');
  const serialized = JSON.stringify(payload);
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(serialized)) errors.push('payload contains an email address');
  if (/\bkrisaguero\b/i.test(serialized)) errors.push('payload contains the owner handle');
  if (/\b\d[\d,]*\s*(?:copies|owned\s+cards?|cards?\s+owned)\b/i.test(serialized)) errors.push('payload contains an inventory count');
  return { ok: errors.length === 0, errors };
}

function readPreviousJson(base) {
  if (!base || /^0+$/.test(base)) return null;
  try {
    return execFileSync('git', ['show', `${base}:${BLOG_DATA_PATH}`], { encoding: 'utf8' });
  } catch {
    try {
      return execFileSync('git', ['show', `HEAD~1:${BLOG_DATA_PATH}`], { encoding: 'utf8' });
    } catch {
      return null;
    }
  }
}

export async function run() {
  const dryRun = process.argv.includes('--dry-run') || process.env.DRY_RUN === '1' || process.env.DRY_RUN === 'true';
  if (!existsSync(BLOG_DATA_PATH)) {
    console.log('Blog data file is missing; nothing to notify.');
    return { ok: true, sent: 0 };
  }
  const currentRaw = readFileSync(BLOG_DATA_PATH, 'utf8');
  const current = loadArticles(currentRaw);

  const requestedSlug = String(process.env.BLOG_SLUG || '').trim();
  let changed;
  if (requestedSlug) {
    changed = current.filter((article) => article.slug === requestedSlug && !article.draft);
  } else {
    const previousRaw = readPreviousJson(process.env.DIFF_BASE);
    changed = previousRaw
      ? findChangedPublishedArticles(loadArticles(previousRaw), current)
      : [];
  }

  if (!changed.length) {
    console.log('No published blog post changes detected. Skipping Discord alert.');
    return { ok: true, sent: 0 };
  }

  const payloads = changed.map((article) => ({ slug: article.slug, payload: buildBlogAlertPayload(article) }));
  for (const { slug, payload } of payloads) {
    const validation = validateBlogAlertPayload(payload);
    if (!validation.ok) {
      throw new Error(`Invalid Discord payload for ${slug}: ${validation.errors.join('; ')}`);
    }
  }

  if (dryRun) {
    for (const { slug, payload } of payloads) {
      console.log(`DRY RUN blog alert for ${slug}:`);
      console.log(JSON.stringify(payload, null, 2));
    }
    return { ok: true, sent: 0, dryRun: true, payloads };
  }

  const webhookUrl = String(process.env.DISCORD_WEBHOOK_UPDATES || '').trim();
  if (!webhookUrl) {
    console.log('DISCORD_WEBHOOK_UPDATES is not configured. Skipping Discord alert.');
    return { ok: true, sent: 0 };
  }

  let sent = 0;
  for (const { slug, payload } of payloads) {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error(`Discord webhook failed with HTTP ${response.status}`);
    }
    sent += 1;
    console.log(`Posted blog alert for ${slug} (HTTP ${response.status}).`);
  }
  return { ok: true, sent };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
