/** Legacy records remain visible; explicitly marked drafts do not. */
export function publishedJournalArticles<T extends object>(
  articles: readonly T[],
): T[] {
  return articles.filter((article) => (article as { status?: unknown }).status !== 'draft');
}
