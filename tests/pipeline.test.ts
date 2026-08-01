import { describe, expect, it } from 'vitest';
import { buildBrief } from '../src/pipeline';
import settings from '../config/settings.json';
import sourcesConfig from '../config/sources.json';
import type { AppSettings, SourceConfig } from '../src/types';

const NOW = new Date('2026-08-01T20:00:00Z');
const SETTINGS = settings as AppSettings;
const SOURCES = sourcesConfig as SourceConfig[];

const missingFixture = (source: SourceConfig): SourceConfig => ({
  ...source,
  fixture: 'no-such-feed.xml',
});

describe('a brief built from every configured source', () => {
  it('carries stories from both of them', async () => {
    const brief = await buildBrief({ now: NOW });
    expect(new Set(brief.articles.map((a) => a.source))).toEqual(new Set(['geektime', 'ynet']));
  });

  it('labels every story with the publication it came from', async () => {
    const brief = await buildBrief({ now: NOW });
    const names = new Set(brief.articles.map((a) => a.sourceName));
    expect(names).toEqual(new Set(['Geektime', 'Ynet Tech']));
  });

  it('records that each source answered, and with how much', async () => {
    const brief = await buildBrief({ now: NOW });
    expect(brief.sources.map((s) => s.id)).toEqual(['geektime', 'ynet']);
    expect(brief.sources.every((s) => s.ok)).toBe(true);
    expect(brief.sources.every((s) => s.count > 0)).toBe(true);
  });

  it('fills the page in rounds rather than by rank alone', async () => {
    // Fixture-derived and therefore brittle by nature, but it is the only
    // thing asserting that the pipeline actually runs the balance step:
    // ranking alone puts ynet's two articles elsewhere.
    const brief = await buildBrief({ now: NOW });
    const positions = brief.articles
      .map((a, i) => (a.source === 'ynet' ? i : -1))
      .filter((i) => i >= 0);
    expect(positions).toEqual([1, 3]);
  });

  it('holds no more stories than the page has room for', async () => {
    const brief = await buildBrief({ now: NOW });
    expect(brief.articles.length).toBeLessThanOrEqual(SETTINGS.maxArticles);
  });
});

describe('a source that cannot be reached', () => {
  // A fixture that is not there is the offline stand-in for a feed that does
  // not answer: loadFeedXml throws either way, which is what the pipeline sees.
  const [geektime, ynet] = SOURCES;

  it('still produces a brief from the source that did answer', async () => {
    const brief = await buildBrief({
      now: NOW,
      sources: [geektime, missingFixture(ynet)],
      settings: SETTINGS,
    });
    expect(brief.articles.length).toBeGreaterThan(0);
    expect(new Set(brief.articles.map((a) => a.source))).toEqual(new Set(['geektime']));
    expect(brief.fetchedAt).toBe('2026-08-01T20:00:00Z');
  });

  it('says which source failed and why', async () => {
    const brief = await buildBrief({
      now: NOW,
      sources: [geektime, missingFixture(ynet)],
      settings: SETTINGS,
    });
    expect(brief.sources).toHaveLength(2);
    expect(brief.sources[0]).toMatchObject({ id: 'geektime', ok: true });
    expect(brief.sources[1]).toMatchObject({ id: 'ynet', ok: false, count: 0 });
    expect(brief.sources[1].error).toBeTruthy();
  });

  it('survives losing the other one just the same', async () => {
    const brief = await buildBrief({
      now: NOW,
      sources: [missingFixture(geektime), ynet],
      settings: SETTINGS,
    });
    expect(new Set(brief.articles.map((a) => a.source))).toEqual(new Set(['ynet']));
    expect(brief.sources.map((s) => s.ok)).toEqual([false, true]);
  });

  it('produces an empty brief rather than throwing when none answer', async () => {
    const brief = await buildBrief({
      now: NOW,
      sources: [missingFixture(geektime), missingFixture(ynet)],
      settings: SETTINGS,
    });
    expect(brief.articles).toEqual([]);
    expect(brief.sources.every((s) => !s.ok)).toBe(true);
  });
});
