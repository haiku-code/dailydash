import { describe, expect, it } from 'vitest';
import { interleaveBySource } from '../src/core/balance';
import settings from '../config/settings.json';
import type { Article } from '../src/types';

/** Source ids and the page size are the real ones, from config/. */
const LIMIT = settings.maxArticles;

function article(source: string, n: number): Article {
  return {
    id: `${source}-${n}`,
    title: `${source} ${n}`,
    url: `https://example.test/${source}/${n}`,
    source,
    sourceName: source,
    publishedAt: '2026-08-01T09:00:00Z',
    excerpt: '',
    tags: [],
  };
}

function many(source: string, count: number): Article[] {
  return Array.from({ length: count }, (_, i) => article(source, i + 1));
}

const sourcesOf = (articles: Article[]): string[] => articles.map((a) => a.source);

describe('a high-volume source cannot take every slot', () => {
  // The case the function exists for: ynet outranks geektime on every article,
  // so taking the top 8 by rank alone would give geektime nothing.
  const ranked = [...many('ynet', 20), ...many('geektime', 3)];

  it('gives the quieter source a turn in every round', () => {
    expect(sourcesOf(interleaveBySource(ranked, LIMIT))).toEqual([
      'ynet',
      'geektime',
      'ynet',
      'geektime',
      'ynet',
      'geektime',
      'ynet',
      'ynet',
    ]);
  });

  it('still fills the whole page', () => {
    expect(interleaveBySource(ranked, LIMIT)).toHaveLength(LIMIT);
  });
});

describe('rank still decides the top of the page', () => {
  it('leaves the best article overall in the first slot', () => {
    // Best article belongs to the source with fewer entries, so a rule that
    // simply alternated from the busiest source would displace it.
    const ranked = [article('geektime', 1), ...many('ynet', 20)];
    expect(interleaveBySource(ranked, LIMIT)[0].id).toBe('geektime-1');
  });
});

describe('a source running out costs slots to nobody', () => {
  it('backfills from the others once one is exhausted', () => {
    // What the offline fixtures actually produce: ynet contributes two.
    const result = interleaveBySource([...many('geektime', 10), ...many('ynet', 2)], LIMIT);
    expect(result).toHaveLength(LIMIT);
    expect(sourcesOf(result).filter((s) => s === 'ynet')).toHaveLength(2);
    expect(sourcesOf(result).filter((s) => s === 'geektime')).toHaveLength(6);
  });

  it('fills the page from one source when it is the only one left', () => {
    // The shape of the input when the other feed was unreachable.
    const result = interleaveBySource(many('geektime', 10), LIMIT);
    expect(result).toHaveLength(LIMIT);
    expect(new Set(sourcesOf(result))).toEqual(new Set(['geektime']));
  });
});

describe('inputs smaller than the page', () => {
  it('returns everything there is rather than padding', () => {
    expect(interleaveBySource([...many('geektime', 2), ...many('ynet', 1)], LIMIT)).toHaveLength(3);
  });

  it('returns nothing when there is nothing to place', () => {
    expect(interleaveBySource([], LIMIT)).toEqual([]);
  });

  it('returns nothing when there are no slots', () => {
    expect(interleaveBySource(many('geektime', 5), 0)).toEqual([]);
  });
});
