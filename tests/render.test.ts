import { describe, expect, it } from 'vitest';
import { renderBrief, renderSourceNote, type ViewSettings } from '../src/ui/render';
import type { Article, Brief } from '../src/types';

const NOW = new Date('2026-08-01T20:00:00Z');

const VIEW: ViewSettings = {
  freshnessThresholdHours: 12,
  inboxUrl: '',
  interests: ['בינה מלאכותית'],
};

function article(overrides: Partial<Article> = {}): Article {
  return {
    id: 'a1',
    title: 'לייק מפוטין ומוג׳תבא',
    url: 'https://www.ynet.co.il/digital/technology/article/yokra14847165',
    source: 'ynet',
    sourceName: 'Ynet Tech',
    publishedAt: '2026-08-01T19:00:00Z',
    excerpt: 'דוח חדש של פייק ריפורטר',
    tags: [],
    ...overrides,
  };
}

function brief(overrides: Partial<Brief> = {}): Brief {
  return {
    fetchedAt: '2026-08-01T19:30:00Z',
    sources: [
      { id: 'geektime', name: 'Geektime', ok: true, count: 10 },
      { id: 'ynet', name: 'Ynet Tech', ok: true, count: 30 },
    ],
    articles: [article()],
    ...overrides,
  };
}

const DOWN = { id: 'ynet', name: 'Ynet Tech', ok: false, count: 0, error: 'ENOENT' };

describe('a card says which publication the story came from', () => {
  it('shows the display name rather than the config slug', () => {
    const html = renderBrief(brief(), NOW, VIEW);
    expect(html).toContain('Ynet Tech');
    expect(html).not.toContain('>ynet<');
  });

  it('falls back to the id for briefs written before names were stored', () => {
    const old = article({ sourceName: undefined as unknown as string });
    expect(renderBrief(brief({ articles: [old] }), NOW, VIEW)).toContain('>ynet<');
  });
});

describe('the tags on a card', () => {
  it('shows one form per concept when a feed pairs Hebrew with English', () => {
    // geektime ships adjacent pairs for one concept; showing both is noise on
    // a Hebrew page.
    const paired = article({
      tags: ['בינה מלאכותית', 'ai', 'אבטחה', 'security', 'כלי פיתוח', 'developer tools'],
    });
    const html = renderBrief(brief({ articles: [paired] }), NOW, VIEW);
    expect(html).toContain('>בינה מלאכותית<');
    expect(html).toContain('>אבטחה<');
    expect(html).toContain('>כלי פיתוח<');
    expect(html).not.toContain('>ai<');
  });

  it('keeps tags from a feed that does not pair them', () => {
    // ynet ships Hebrew only, so a rule that took every other tag threw half
    // of them away.
    const unpaired = article({ tags: ['אנטישמיות', 'שנאה', 'גיימינג'] });
    const html = renderBrief(brief({ articles: [unpaired] }), NOW, VIEW);
    expect(html).toContain('>אנטישמיות<');
    expect(html).toContain('>שנאה<');
    expect(html).toContain('>גיימינג<');
  });
});

describe('a brief built while a feed was down', () => {
  it('names the source that did not answer', () => {
    const note = renderSourceNote(
      brief({ sources: [{ id: 'geektime', name: 'Geektime', ok: true, count: 10 }, DOWN] }),
    );
    expect(note).toContain('Ynet Tech');
    expect(note).toContain('did not answer');
  });

  it('still renders the stories the other source returned', () => {
    const html = renderBrief(
      brief({ sources: [{ id: 'geektime', name: 'Geektime', ok: true, count: 10 }, DOWN] }),
      NOW,
      VIEW,
    );
    expect(html).toContain('לייק מפוטין');
    expect(html).toContain('Ynet Tech');
  });

  it('says nothing when every source answered', () => {
    expect(renderSourceNote(brief())).toBe('');
  });

  it('says nothing for a brief written before statuses were recorded', () => {
    const old = { fetchedAt: '2026-08-01T19:30:00Z', articles: [article()] } as Brief;
    expect(renderSourceNote(old)).toBe('');
  });

  it('reports differently when nothing answered at all', () => {
    const note = renderSourceNote(brief({ sources: [{ ...DOWN, id: 'geektime' }, DOWN] }));
    expect(note).toContain('No source answered');
  });
});
