import { describe, expect, it } from 'vitest';
import { normalizeItem } from '../src/core/normalize';
import type { RawItem, SourceConfig } from '../src/types';

const YNET: SourceConfig = {
  id: 'ynet',
  name: 'Ynet Tech',
  feedUrl: 'https://www.ynet.co.il/Integration/StoryRss544.xml',
  fixture: 'ynet.xml',
};

const GEEKTIME: SourceConfig = {
  id: 'geektime',
  name: 'Geektime',
  feedUrl: 'https://www.geektime.co.il/feed/',
  fixture: 'geektime.xml',
};

/** Field values are taken verbatim from the two fixtures. */
function ynetItem(tags: string): RawItem {
  return {
    title: 'נמאס מהקללות: הכלי החדש שמתעד כל רגע של שנאה בגיימינג',
    link: 'https://www.ynet.co.il/digital/gaming/article/rkk8glcsfl',
    pubDate: 'Fri, 31 Jul 2026 13:35:47 +0300',
    category: [tags],
  };
}

describe('subject labels arrive in more than one shape', () => {
  it('splits a comma-joined list into one tag per subject', () => {
    // fixtures/ynet.xml item 2: a single <tags> element holding four subjects.
    const article = normalizeItem(ynetItem('אנטישמיות , שנאה , אלימות במשחקי מחשב , גיימינג'), YNET);
    expect(article?.tags).toEqual(['אנטישמיות', 'שנאה', 'אלימות במשחקי מחשב', 'גיימינג']);
  });

  it('keeps repeated elements as they are', () => {
    // fixtures/geektime.xml item 1: one <category> per subject, no commas.
    const article = normalizeItem(
      {
        title: 'אנתרופיק משיקה הרצת פקודות מבודדת לסוכני קוד',
        link: 'https://www.geektime.co.il/anthropic-claude-cybersecurity-evals-incident/',
        pubDate: 'Wed, 29 Jul 2026 21:40:00 +0300',
        category: ['בינה מלאכותית', 'ai', 'אבטחה', 'security'],
      },
      GEEKTIME,
    );
    expect(article?.tags).toEqual(['בינה מלאכותית', 'ai', 'אבטחה', 'security']);
  });
});

describe('section names are not subjects', () => {
  it('drops an editorial marker but keeps the subject beside it', () => {
    // fixtures/ynet.xml item 1. "7 ימים" is a section of the publication; an
    // interest in it would otherwise score five points against this article.
    const article = normalizeItem(ynetItem('רשתות חברתיות , 7 ימים'), YNET);
    expect(article?.tags).toEqual(['רשתות חברתיות']);
  });
});

describe('an article knows which publication it came from', () => {
  it('carries the source display name, not just the id', () => {
    const article = normalizeItem(ynetItem('גיימינג'), YNET);
    expect(article?.source).toBe('ynet');
    expect(article?.sourceName).toBe('Ynet Tech');
  });
});
