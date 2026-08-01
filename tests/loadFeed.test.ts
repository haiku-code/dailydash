import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ageFixture, projectRoot } from '../src/sources/loadFeed';

const NOW = new Date('2026-08-01T20:00:00Z');
/** ageFixture puts the newest article this far before `now`. */
const NEWEST = new Date(NOW.getTime() - 90 * 60_000).toISOString();

function fixture(name: string): string {
  return readFileSync(path.join(projectRoot, 'fixtures', name), 'utf8');
}

/** Publish dates from inside <item> only, newest first. */
function itemDates(xml: string): string[] {
  const items = [...xml.matchAll(/<item\b[\s\S]*?<\/item>/g)].map((m) => m[0]).join('');
  return [...items.matchAll(/<pubDate>([\s\S]*?)<\/pubDate>/g)]
    .map((m) => m[1].trim().replace(/^<!\[CDATA\[|\]\]>$/g, '').trim())
    .map((value) => new Date(value).toISOString())
    .sort()
    .reverse();
}

function channelDate(xml: string): string {
  const channel = xml.slice(0, xml.indexOf('<item'));
  const match = /<pubDate>([\s\S]*?)<\/pubDate>/.exec(channel);
  const value = match![1].trim().replace(/^<!\[CDATA\[|\]\]>$/g, '').trim();
  return new Date(value).toISOString();
}

describe('a feed that wraps every element in CDATA', () => {
  const aged = ageFixture(fixture('ynet.xml'), NOW);

  it('shifts dates that are inside a CDATA wrapper', () => {
    expect(itemDates(aged)[0]).toBe(NEWEST);
  });

  it('leaves the wrapper in place so the parser still sees the same shape', () => {
    expect(aged).toContain('<pubDate><![CDATA[');
  });

  it('preserves the gap between entries', () => {
    const before = itemDates(fixture('ynet.xml'));
    const after = itemDates(aged);
    const gap = (dates: string[]) => Date.parse(dates[0]) - Date.parse(dates[1]);
    expect(gap(after)).toBe(gap(before));
  });
});

describe('the channel stamp is not an article', () => {
  it('anchors on the newest article, not on when the feed was built', () => {
    // ynet.xml carries a channel <pubDate> 12 hours newer than any article.
    // Anchoring on it would push every article that far further into the past.
    const raw = fixture('ynet.xml');
    expect(Date.parse(channelDate(raw))).toBeGreaterThan(Date.parse(itemDates(raw)[0]));
    expect(itemDates(ageFixture(raw, NOW))[0]).toBe(NEWEST);
  });

  it('shifts the channel stamp by the same amount as the articles', () => {
    const raw = fixture('ynet.xml');
    const shift = (a: string, b: string) => Date.parse(a) - Date.parse(b);
    const aged = ageFixture(raw, NOW);
    expect(shift(channelDate(aged), channelDate(raw))).toBe(
      shift(itemDates(aged)[0], itemDates(raw)[0]),
    );
  });
});

describe('a feed with plain text dates', () => {
  const aged = ageFixture(fixture('geektime.xml'), NOW);

  it('shifts them too', () => {
    expect(itemDates(aged)[0]).toBe(NEWEST);
  });

  it('does not gain a CDATA wrapper it never had', () => {
    expect(aged).not.toContain('<pubDate><![CDATA[');
  });
});
