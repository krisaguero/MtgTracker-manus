export const BLOG_SITE_ORIGIN = 'https://mtg-tracker-manus-current.vercel.app';

export type BlogSeoArticle = {
  slug: string;
  title: string;
  summary: string;
  dek?: string;
  category?: string;
  dateLabel?: string;
  date?: string;
  publishedAt?: string;
  canonical?: string;
  ogImage?: string;
  draft?: boolean;
};

export type BlogSeoMetadata = {
  title: string;
  description: string;
  canonicalUrl: string;
  openGraphType: 'article' | 'website';
  slug?: string;
  publishedAt?: string;
  section?: string;
  robots: string;
  imageUrl?: string;
};

function validIsoDate(value: string | undefined): string | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value ? undefined : value;
}

export function resolveBlogPublishedDate(article: Pick<BlogSeoArticle, 'date' | 'publishedAt' | 'dateLabel'>): string | undefined {
  const explicit = validIsoDate(article.date) || validIsoDate(article.publishedAt);
  if (explicit) return explicit;
  const match = article.dateLabel?.match(/([A-Z][a-z]+ \d{1,2}, \d{4})/);
  if (!match) return undefined;
  const parsed = new Date(`${match[1]} 00:00:00 UTC`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString().slice(0, 10);
}

export function createBlogArticleSeo(article: BlogSeoArticle, siteOrigin = BLOG_SITE_ORIGIN): BlogSeoMetadata {
  const slug = article.slug?.trim();
  const title = article.title?.trim();
  const summary = (article.dek?.trim() || article.summary?.trim())?.replace(/\s+/g, ' ');
  const description = summary && !/[$£€¥]\s*\d/.test(summary) ? summary : title;
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`Invalid blog slug: ${slug || '(empty)'}`);
  if (!title) throw new Error(`Blog article ${slug} has no title`);
  if (!description) throw new Error(`Blog article ${slug} has no title or summary for its meta description`);
  const origin = siteOrigin.replace(/\/+$/, '');
  const date = resolveBlogPublishedDate(article);
  const canonicalPath = article.canonical?.trim() || `/blog/${slug}`;
  if (!canonicalPath.startsWith('/') || canonicalPath.startsWith('//')) throw new Error(`Invalid blog canonical path: ${canonicalPath}`);
  const ogImagePath = article.ogImage?.trim();
  if (ogImagePath && (!ogImagePath.startsWith('/') || ogImagePath.startsWith('//'))) throw new Error(`Invalid blog OG image path: ${ogImagePath}`);
  return {
    title: `${title}${article.draft ? ' | Owner-review draft' : ''} | MTG Tracker`,
    description,
    canonicalUrl: `${origin}${canonicalPath}`,
    openGraphType: 'article',
    slug,
    publishedAt: date,
    section: article.category?.trim() || undefined,
    robots: article.draft ? 'noindex,nofollow' : 'index,follow,max-image-preview:large',
    imageUrl: ogImagePath ? `${origin}${ogImagePath}` : undefined,
  };
}

export function createBlogHubSeo(siteOrigin = BLOG_SITE_ORIGIN): BlogSeoMetadata {
  return {
    title: 'MTG Tracker Blog | Decks, Games, and Play Ideas',
    description: 'Open Magic: The Gathering articles about Commander, 60-card play, Battle Box decks, and game-night ideas.',
    canonicalUrl: `${siteOrigin.replace(/\/+$/, '')}/blog`,
    openGraphType: 'website',
    robots: 'index,follow,max-image-preview:large',
  };
}

function escapeAttribute(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character);
}

export function renderBlogSeoTags(metadata: BlogSeoMetadata): string {
  const tag = (attributes: Record<string, string>) => `<meta ${Object.entries(attributes).map(([key, value]) => `${key}="${escapeAttribute(value)}"`).join(' ')} />`;
  const tags = [
    tag({ name: 'description', content: metadata.description }),
    `<link rel="canonical" href="${escapeAttribute(metadata.canonicalUrl)}" />`,
    tag({ name: 'robots', content: metadata.robots }),
    tag({ property: 'og:type', content: metadata.openGraphType }),
    tag({ property: 'og:title', content: metadata.title }),
    tag({ property: 'og:description', content: metadata.description }),
    tag({ property: 'og:url', content: metadata.canonicalUrl }),
    tag({ property: 'og:site_name', content: 'MTG Tracker' }),
    tag({ name: 'twitter:card', content: 'summary_large_image' }),
    tag({ name: 'twitter:title', content: metadata.title }),
    tag({ name: 'twitter:description', content: metadata.description }),
  ];
  if (metadata.imageUrl) {
    tags.push(tag({ property: 'og:image', content: metadata.imageUrl }));
    tags.push(tag({ name: 'twitter:image', content: metadata.imageUrl }));
  }
  if (metadata.publishedAt) {
    tags.push(tag({ name: 'publish-date', content: metadata.publishedAt }));
    tags.push(tag({ property: 'article:published_time', content: `${metadata.publishedAt}T00:00:00Z` }));
  }
  if (metadata.slug) tags.push(tag({ name: 'article:slug', content: metadata.slug }));
  if (metadata.section) tags.push(tag({ property: 'article:section', content: metadata.section }));
  return tags.join('\n    ');
}

export function renderBlogSeoHtml(template: string, article: BlogSeoArticle, siteOrigin = BLOG_SITE_ORIGIN): string {
  const metadata = createBlogArticleSeo(article, siteOrigin);
  if (!metadata.publishedAt) throw new Error(`Blog article ${metadata.slug} has no valid publication date`);
  if (article.draft) throw new Error(`Draft article ${metadata.slug} cannot receive an indexable static page`);
  if (!/<title>[\s\S]*?<\/title>/i.test(template)) throw new Error('HTML template has no title element');
  if (!/<!-- BLOG_SEO_START -->[\s\S]*?<!-- BLOG_SEO_END -->/.test(template)) throw new Error('HTML template is missing BLOG_SEO markers');
  return template
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttribute(metadata.title)}</title>`)
    .replace(/<!-- BLOG_SEO_START -->[\s\S]*?<!-- BLOG_SEO_END -->/, renderBlogSeoTags(metadata));
}
