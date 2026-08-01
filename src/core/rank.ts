import type { Article } from '../types';

/**
 * How well an article matches your interests.
 *
 * A tag match counts for more than a title match, and a title match counts for
 * more than a mention buried in the excerpt.
 */
export function scoreArticle(article: Article, interests: string[]): number {
  const title = article.title.toLowerCase();
  const excerpt = article.excerpt.toLowerCase();
  const tags = article.tags.map((t) => t.toLowerCase());

  let score = 0;
  for (const raw of interests) {
    const interest = raw.toLowerCase().trim();
    if (!interest) continue;
    if (tags.some((tag) => tag.includes(interest))) score += 5;
    if (title.includes(interest)) score += 3;
    if (excerpt.includes(interest)) score += 1;
  }
  return score;
}

/**
 * Sort by interest match, then by recency. Articles matching nothing stay in
 * the list — they just sink. A morning brief that hides everything outside
 * your bubble is worse than one that ranks it lower.
 */
export function rankByInterests(articles: Article[], interests: string[]): Article[] {
  return [...articles].sort((a, b) => {
    const diff = scoreArticle(b, interests) - scoreArticle(a, interests);
    if (diff !== 0) return diff;
    return Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
  });
}
