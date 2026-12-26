export type JournalArticleVisibilityRecord = { status?: unknown };

/** Legacy records remain visible; explicitly marked drafts do not. */
export function publishedJournalArticles<T extends JournalArticleVisibilityRecord>(
  articles: readonly T[],
): T[] {
  return articles.filter((article) => article.status !== 'draft');
}
