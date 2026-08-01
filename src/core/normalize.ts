import type { Article, RawItem, SourceConfig } from '../types';
import { parseFeedDate, toIsoUtc } from './dates';
import { stripHtml, truncateWords } from './text';

const TRACKING_PARAMS = /^(utm_|ref$|ref_|fbclid$|gclid$|mc_cid$|mc_eid$|igshid$)/i;

/**
 * Canonical form of an article url: absolute, no tracking params, no fragment,
 * no trailing slash. Two links that point at the same story should produce the
 * same string here — that is what dedupe relies on.
 */
export function canonicalizeUrl(input: string, baseUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim(), baseUrl);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;

  url.protocol = 'https:';
  url.hostname = url.hostname.toLowerCase().replace(/^www\./, '');
  url.hash = '';

  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key);
  }
  url.search = url.searchParams.toString() ? `?${url.searchParams.toString()}` : '';

  if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
    url.pathname = url.pathname.slice(0, -1);
  }
  return url.toString();
}

/** Stable, short, deterministic id for a canonical url. */
export function articleId(canonicalUrl: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < canonicalUrl.length; i++) {
    const c = canonicalUrl.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + c, 0x85ebca6b) >>> 0;
  }
  return (h1.toString(16) + h2.toString(16)).padStart(16, '0').slice(0, 16);
}

/**
 * Labels that name a section of the publication rather than a subject of the
 * story. They rank like any other tag, which is the problem: a section called
 * "7 ימים" would score five points against an interest in "7 ימים" without the
 * article being about anything of the sort.
 *
 * Deliberately short. Of the 74 distinct tags in the Ynet fixture only this one
 * is a section marker; the rest are real subjects, including country names that
 * look editorial but are what the story is about. Add to it when a feed starts
 * shipping a new section name, not on suspicion.
 */
const EDITORIAL_TAGS = new Set(['7 ימים']);

/**
 * Subject labels, cleaned and split.
 *
 * Feeds disagree on shape: one label per element, or several joined by commas
 * in a single element. Splitting on commas handles both, since a subject label
 * with a comma inside it is not a thing any of these feeds produce.
 */
function toTags(category: RawItem['category']): string[] {
  if (!category) return [];
  const list = Array.isArray(category) ? category : [category];
  const seen = new Set<string>();
  for (const entry of list) {
    for (const part of String(entry).split(',')) {
      const tag = stripHtml(part).toLowerCase().trim();
      if (tag && !EDITORIAL_TAGS.has(tag)) seen.add(tag);
    }
  }
  return [...seen];
}

/**
 * Turn one raw feed entry into an Article.
 *
 * Returns null for entries we can't use — a missing title or an unusable link
 * means there is nothing to show and nothing to link to, so the entry is
 * dropped rather than rendered half-empty.
 */
export function normalizeItem(raw: RawItem, source: SourceConfig): Article | null {
  const title = stripHtml(raw.title ?? '');
  if (!title) return null;

  const url = canonicalizeUrl(raw.link ?? '', source.feedUrl);
  if (!url) return null;

  const published = parseFeedDate(raw.pubDate);
  if (!published) return null;

  const excerpt = truncateWords(stripHtml(raw.description ?? ''), 400);

  return {
    id: articleId(url),
    title,
    url,
    source: source.id,
    sourceName: source.name,
    publishedAt: toIsoUtc(published),
    excerpt,
    tags: toTags(raw.category),
  };
}

export function normalizeFeed(items: RawItem[], source: SourceConfig): Article[] {
  const out: Article[] = [];
  for (const item of items) {
    const article = normalizeItem(item, source);
    if (article) out.push(article);
  }
  return out;
}
