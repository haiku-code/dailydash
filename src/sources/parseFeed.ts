import { XMLParser } from 'fast-xml-parser';
import type { RawItem } from '../types';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  trimValues: true,
  // Feeds put markup inside <description>; keep it as text and let the
  // normalize step clean it. Parsing it as XML here would lose content.
  cdataPropName: '__cdata',
});

function textOf(node: unknown): string | undefined {
  if (node == null) return undefined;
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (typeof node === 'object') {
    const record = node as Record<string, unknown>;
    const cdata = record.__cdata;
    if (typeof cdata === 'string') return cdata;
    const text = record['#text'];
    if (typeof text === 'string') return text;
  }
  return undefined;
}

function categoriesOf(node: unknown): string | string[] | undefined {
  if (node == null) return undefined;
  if (Array.isArray(node)) {
    const values = node.map(textOf).filter((v): v is string => Boolean(v));
    return values.length ? values : undefined;
  }
  return textOf(node);
}

/**
 * RSS 2.0 and Atom both land here. We only take the handful of fields the
 * dashboard actually uses; anything else in the feed is ignored on purpose.
 */
export function parseFeed(xml: string): RawItem[] {
  const doc = parser.parse(xml) as Record<string, any>;

  const rssItems = doc?.rss?.channel?.item;
  const atomEntries = doc?.feed?.entry;
  const rawList = rssItems ?? atomEntries;
  if (!rawList) return [];

  const list = Array.isArray(rawList) ? rawList : [rawList];

  return list.map((entry: Record<string, any>): RawItem => {
    const link =
      textOf(entry.link) ??
      (entry.link && typeof entry.link === 'object' ? entry.link['@_href'] : undefined);

    return {
      title: textOf(entry.title),
      link: typeof link === 'string' ? link : undefined,
      description: textOf(entry.description) ?? textOf(entry.summary) ?? textOf(entry.content),
      pubDate: textOf(entry.pubDate) ?? textOf(entry.published) ?? textOf(entry.updated),
      guid: textOf(entry.guid) ?? textOf(entry.id),
      category: categoriesOf(entry.category),
    };
  });
}
