import { describe, expect, it } from 'vitest';
import { briefToMarkdown } from '../src/core/markdown';
import type { Article, Brief } from '../src/types';

// formatLongDate reads local getters, so every fixture instant is mid-day UTC:
// the same calendar day in every plausible timezone.
const NOW = new Date('2026-08-26T12:00:00Z');

// Titles, urls and summaries below are from data/2026-08-25.json.
function article(overrides: Partial<Article> = {}): Article {
  return {
    id: 'a1',
    title: 'לייק מפוטין ומוג׳תבא',
    url: 'https://www.ynet.co.il/digital/technology/article/yokra14847165',
    source: 'ynet',
    sourceName: 'Ynet Tech',
    publishedAt: '2026-08-22T09:00:00Z',
    excerpt: 'ראש השב"כ דוד זיני מודאג בצדק',
    tags: [],
    ...overrides,
  };
}

function geektime(overrides: Partial<Article> = {}): Article {
  return article({
    id: 'g1',
    title: 'אנתרופיק משיקה הרצת פקודות מבודדת לסוכני קוד',
    url: 'https://geektime.co.il/anthropic-claude-cybersecurity-evals-incident',
    source: 'geektime',
    sourceName: 'Geektime',
    excerpt: 'סוכני קוד יכולים כעת להריץ את רוב פקודות ה-shell בתוך גבול מבודד',
    ...overrides,
  });
}

function brief(overrides: Partial<Brief> = {}): Brief {
  return {
    fetchedAt: '2026-08-22T12:00:00Z',
    sources: [
      { id: 'geektime', name: 'Geektime', ok: true, count: 10 },
      { id: 'ynet', name: 'Ynet Tech', ok: true, count: 30 },
    ],
    articles: [geektime(), article()],
    ...overrides,
  };
}

describe('the brief as Markdown', () => {
  it('groups the articles under a heading per source', () => {
    expect(briefToMarkdown(brief(), NOW)).toBe(
      `# DailyDash - 22 August 2026

## Geektime

- [אנתרופיק משיקה הרצת פקודות מבודדת לסוכני קוד](https://geektime.co.il/anthropic-claude-cybersecurity-evals-incident)
  סוכני קוד יכולים כעת להריץ את רוב פקודות ה-shell בתוך גבול מבודד

## Ynet Tech

- [לייק מפוטין ומוג׳תבא](https://www.ynet.co.il/digital/technology/article/yokra14847165)
  ראש השב"כ דוד זיני מודאג בצדק
`,
    );
  });

  it('orders the groups the way the sources are configured', () => {
    // balance interleaves round-robin and can hand us ynet first; the document
    // still follows config order.
    const interleaved = brief({ articles: [article(), geektime()] });
    const md = briefToMarkdown(interleaved, NOW);
    expect(md.indexOf('## Geektime')).toBeLessThan(md.indexOf('## Ynet Tech'));
  });

  it('gives every article a working link', () => {
    const md = briefToMarkdown(brief(), NOW);
    expect(md).toContain(
      '(https://geektime.co.il/anthropic-claude-cybersecurity-evals-incident)',
    );
    expect(md).toContain(
      '(https://www.ynet.co.il/digital/technology/article/yokra14847165)',
    );
  });

  it('labels a group with the display name, not the config slug', () => {
    const md = briefToMarkdown(brief({ articles: [article()] }), NOW);
    expect(md).toContain('## Ynet Tech');
    expect(md).not.toContain('## ynet');
  });

  it('leaves out a source that contributed nothing', () => {
    const quiet = brief({ articles: [geektime()] });
    expect(briefToMarkdown(quiet, NOW)).not.toContain('Ynet Tech');
  });
});

describe('the summary line', () => {
  it('falls back to the excerpt when there is no summary', () => {
    const one = brief({ articles: [article({ excerpt: 'רק תקציר', summary: undefined })] });
    expect(briefToMarkdown(one, NOW)).toContain('\n  רק תקציר');
  });

  it('prefers the summary over the excerpt', () => {
    const one = brief({ articles: [article({ excerpt: 'רק תקציר', summary: 'סיכום' })] });
    const md = briefToMarkdown(one, NOW);
    expect(md).toContain('\n  סיכום');
    expect(md).not.toContain('רק תקציר');
  });

  it('omits the line entirely when there is neither', () => {
    const bare = brief({ articles: [article({ excerpt: '', summary: undefined })] });
    expect(briefToMarkdown(bare, NOW)).toBe(
      `# DailyDash - 22 August 2026

## Ynet Tech

- [לייק מפוטין ומוג׳תבא](https://www.ynet.co.il/digital/technology/article/yokra14847165)
`,
    );
  });
});

describe('feed text cannot break the document', () => {
  it('escapes brackets in a headline', () => {
    const bracketed = brief({
      articles: [article({ title: 'למה [לא] כדאי', url: 'https://www.ynet.co.il/x' })],
    });
    const md = briefToMarkdown(bracketed, NOW);
    expect(md).toContain('- [למה \\[לא\\] כדאי](https://www.ynet.co.il/x)');
  });

  it('wraps a url containing parentheses', () => {
    // An unescaped ")" would end the link destination early and the rest of
    // the url would land in the document as text.
    const parens = brief({
      articles: [article({ url: 'https://en.wikipedia.org/wiki/Ynet_(website)' })],
    });
    expect(briefToMarkdown(parens, NOW)).toContain(
      '](<https://en.wikipedia.org/wiki/Ynet_(website)>)',
    );
  });

  it('does not let a summary open a new block', () => {
    const heading = brief({ articles: [article({ summary: '# לא כותרת' })] });
    const md = briefToMarkdown(heading, NOW);
    expect(md).toContain('\n  \\# לא כותרת');
    expect(md.split('\n').filter((line) => line.startsWith('#'))).toEqual([
      '# DailyDash - 22 August 2026',
      '## Ynet Tech',
    ]);
  });

  it('keeps a multi-line summary on one indented line', () => {
    const wrapped = brief({ articles: [article({ summary: 'שורה\nשנייה' })] });
    expect(briefToMarkdown(wrapped, NOW)).toContain('\n  שורה שנייה\n');
  });

  it('does not let a summary open a code fence', () => {
    // Worst case in the set: an unclosed fence swallows every article after it.
    const fenced = brief({ articles: [geektime(), article({ summary: '```js alert(1)' })] });
    const md = briefToMarkdown(fenced, NOW);
    expect(md).toContain('\n  \\`\\`\\`js alert(1)');
    expect(md).not.toContain('\n  ```');
  });

  it('does not let a summary open a list', () => {
    const starred = brief({ articles: [article({ summary: '* לא רשימה' })] });
    expect(briefToMarkdown(starred, NOW)).toContain('\n  \\* לא רשימה');
    const parenthesised = brief({ articles: [article({ summary: '1) ראשון' })] });
    expect(briefToMarkdown(parenthesised, NOW)).toContain('\n  1\\) ראשון');
  });

  it('does not let a summary promote the link line to a heading', () => {
    // "===" under a line is setext syntax: it would turn the bullet above it
    // into an H1.
    const setext = brief({ articles: [article({ summary: '=== חשוב ===' })] });
    expect(briefToMarkdown(setext, NOW)).toContain('\n  \\=== חשוב ===');
  });

  it('drops an article with no url', () => {
    const broken = brief({ articles: [geektime(), article({ url: '' })] });
    const md = briefToMarkdown(broken, NOW);
    expect(md).not.toContain('לייק מפוטין');
    expect(md).not.toContain('Ynet Tech');
  });
});

describe('a morning with nothing in it', () => {
  it('keeps the heading and says so on one line', () => {
    expect(briefToMarkdown(brief({ articles: [] }), NOW)).toBe(
      `# DailyDash - 22 August 2026

_No stories in this brief._
`,
    );
  });

  it('keeps the heading for a brief that lost its articles on disk', () => {
    // readLatestBrief JSON.parses whatever is in data/ and casts it, so a
    // truncated file reaches this function shaped like this.
    const truncated = { fetchedAt: '2026-08-22T12:00:00Z', sources: [] };
    expect(briefToMarkdown(truncated as unknown as Brief, NOW)).toBe(
      `# DailyDash - 22 August 2026

_No stories in this brief._
`,
    );
  });

  it('never returns an empty string', () => {
    expect(briefToMarkdown(null, NOW).length).toBeGreaterThan(0);
  });

  it('dates itself from now when there is no brief at all', () => {
    expect(briefToMarkdown(null, NOW)).toContain('# DailyDash - 26 August 2026');
  });

  it('falls back to now when the brief timestamp does not parse', () => {
    const broken = brief({ fetchedAt: 'not a date' });
    expect(briefToMarkdown(broken, NOW)).toContain('# DailyDash - 26 August 2026');
  });
});

describe('briefs written before per-source status existed', () => {
  it('still groups them', () => {
    const old = { fetchedAt: '2026-08-22T12:00:00Z', articles: [geektime(), article()] };
    const md = briefToMarkdown(old as unknown as Brief, NOW);
    expect(md).toContain('## Geektime');
    expect(md).toContain('## Ynet Tech');
    expect(md.indexOf('## Geektime')).toBeLessThan(md.indexOf('## Ynet Tech'));
  });

  it('labels a group with the slug when no display name was stored', () => {
    const nameless = article({ sourceName: undefined as unknown as string });
    expect(briefToMarkdown(brief({ articles: [nameless] }), NOW)).toContain('## ynet');
  });
});

describe('the dated heading', () => {
  it('writes the day in long form', () => {
    expect(briefToMarkdown(brief(), NOW).split('\n')[0]).toBe('# DailyDash - 22 August 2026');
  });

  it('does not use an em dash', () => {
    expect(briefToMarkdown(brief(), NOW)).not.toContain('—');
  });
});
