import type { Article } from '../types';

/** Loose title key: lowercase, letters and digits only. */
export function titleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * Collapse duplicate stories.
 *
 * The same story reaches us twice in two ways: the same url appearing again in
 * a feed, and two different outlets covering the same thing with near-identical
 * headlines. Both collapse to a single entry.
 */
export function dedupe(articles: Article[]): Article[] {
  const byId = new Map<string, Article>();
  for (const article of articles) {
    byId.set(article.id, article);
  }

  const byTitle = new Map<string, Article>();
  for (const article of byId.values()) {
    byTitle.set(titleKey(article.title), article);
  }

  return [...byTitle.values()];
}
