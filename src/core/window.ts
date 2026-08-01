import type { Article } from '../types';

const HOUR_MS = 3_600_000;

/**
 * Keep only articles published within the last `hours` hours, newest first.
 */
export function filterByWindow(articles: Article[], now: Date, hours: number): Article[] {
  const cutoff = now.getTime() - hours * HOUR_MS;
  return articles
    .filter((a) => {
      const t = Date.parse(a.publishedAt);
      return !Number.isNaN(t) && t >= cutoff;
    })
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}
