import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLOG_SITE_ORIGIN, createBlogArticleSeo, renderBlogSeoHtml, type BlogSeoArticle } from '../shared/blogSeo';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APPROVED_BLOG_SEO_SLUGS = new Set([
  'nauctis-casual-tables-preview',
  'why-bigger-graveyards-make-better-games',
  'sea-monster-rules-smooth-table-nights',
  'learn-magic-free-on-mtg-arena-before-buying-cards',
  'five-magic-playstyles-explained-arena-and-in-person',
  'from-screen-to-kitchen-table-digital-habits-vs-paper-magic',
]);

export function generateBlogSeoPages(projectRoot = PROJECT_ROOT, siteOrigin = process.env.SITE_URL || BLOG_SITE_ORIGIN): number {
  const templatePath = path.join(projectRoot, 'dist/public/index.html');
  const articlesPath = path.join(projectRoot, 'client/src/data/journalArticles.json');
  const template = fs.readFileSync(templatePath, 'utf8');
  const articles = JSON.parse(fs.readFileSync(articlesPath, 'utf8')) as BlogSeoArticle[];
  const published = [...APPROVED_BLOG_SEO_SLUGS].map(slug => {
    const matches = articles.filter(article => article.slug === slug);
    if (matches.length !== 1 || matches[0].draft === true) throw new Error(`Approved article ${slug} is missing, duplicated, or still a draft`);
    return matches[0];
  });
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  const canonicals = new Set<string>();

  for (const article of published) {
    const metadata = createBlogArticleSeo(article, siteOrigin);
    if (!metadata.publishedAt) throw new Error(`Published article ${article.slug} has no valid publication date`);
    if (titles.has(metadata.title)) throw new Error(`Duplicate published article title: ${metadata.title}`);
    if (descriptions.has(metadata.description)) throw new Error(`Duplicate published article description: ${metadata.description}`);
    if (canonicals.has(metadata.canonicalUrl)) throw new Error(`Duplicate published article canonical: ${metadata.canonicalUrl}`);
    titles.add(metadata.title);
    descriptions.add(metadata.description);
    canonicals.add(metadata.canonicalUrl);
  }

  for (const article of published) {
    const outputPath = path.join(projectRoot, 'dist/public/blog', article.slug, 'index.html');
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, renderBlogSeoHtml(template, article, siteOrigin), 'utf8');
  }

  console.log(`Generated crawler-readable SEO HTML for ${published.length} approved journal routes.`);
  return published.length;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  generateBlogSeoPages();
}
