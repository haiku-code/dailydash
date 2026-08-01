import type { Article } from '../types';

/**
 * Fill a fixed number of slots from several sources, one turn each.
 *
 * Ranking alone is not enough once there is more than one feed. A source that
 * publishes fifteen times a day and one that publishes twice will both be
 * ranked fairly on the merits, and the busy one will still take every slot on
 * the page, because it simply has more entries competing. That is a property of
 * publishing volume, not of relevance.
 *
 * So the page is filled in rounds: each source offers its best remaining
 * article, those offers are placed in ranked order, and then the next round
 * begins. A source that runs out drops out of later rounds and the others fill
 * the space, so a feed being quiet or unreachable costs slots to nobody.
 *
 * `ranked` must already be in final order, best first. Order within each source
 * is preserved from it, and the top-ranked article overall still comes first
 * on the page: it is necessarily one of the first round's offers, and offers
 * are placed best first.
 */
export function interleaveBySource(ranked: Article[], limit: number): Article[] {
  if (limit <= 0) return [];

  const queues = new Map<string, Article[]>();
  for (const article of ranked) {
    const queue = queues.get(article.source);
    if (queue) queue.push(article);
    else queues.set(article.source, [article]);
  }

  // Rank is position in the input. Comparing positions rather than recomputing
  // scores keeps this function independent of how ranking decided the order.
  const rankOf = new Map<Article, number>(ranked.map((article, i) => [article, i]));

  const out: Article[] = [];
  while (out.length < limit) {
    const offers: Article[] = [];
    for (const queue of queues.values()) {
      if (queue.length > 0) offers.push(queue[0]);
    }
    if (offers.length === 0) break;

    offers.sort((a, b) => (rankOf.get(a) ?? 0) - (rankOf.get(b) ?? 0));
    for (const article of offers) {
      if (out.length >= limit) break;
      queues.get(article.source)?.shift();
      out.push(article);
    }
  }
  return out;
}
