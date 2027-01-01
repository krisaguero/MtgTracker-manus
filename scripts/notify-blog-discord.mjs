import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const SITE_ORIGIN = 'https://mtg-tracker-manus-current.vercel.app';
export const BLOG_DATA_PATH = 'client/src/data/journalArticles.json';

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

export function buildBlogAlertPayload(article) {
  const title = String(article.title ?? 'New DeckTune post').slice(0, 256);
  const summary = String(article.dek || article.summary || '').replace(/\s+/g, ' ').slice(0, 600);
  const url = `${SITE_ORIGIN}/blog/${article.slug}`;
  return {
    username: 'DeckTune Blog',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title,
        description: summary || title,
        url,
        color: 0xe26a45,
        author: { name: 'New DeckTune blog post' },
        fields: [
          { name: 'Category', value: String(article.category || 'Journal').slice(0, 100), inline: true },
          { name: 'Read', value: `[Open the post](${url})`, inline: true },
        ],
        footer: { text: 'DeckTune · #decktune-updates' },
        timestamp: new Date().toISOString(),
      },
    ],
  };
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

  const webhookUrl = String(process.env.DISCORD_WEBHOOK_UPDATES || '').trim();
  if (!webhookUrl) {
    console.log('DISCORD_WEBHOOK_UPDATES is not configured. Skipping Discord alert.');
    return { ok: true, sent: 0 };
  }

  let sent = 0;
  for (const article of changed) {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildBlogAlertPayload(article)),
    });
    if (!response.ok) {
      throw new Error(`Discord webhook failed with HTTP ${response.status}`);
    }
    sent += 1;
    console.log(`Posted blog alert for ${article.slug} (HTTP ${response.status}).`);
  }
  return { ok: true, sent };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
