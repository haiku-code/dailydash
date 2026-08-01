import { describe, expect, it } from 'vitest';
import { parseFeedDate } from '../src/core/dates';

const iso = (d: Date | null) => d?.toISOString() ?? null;

describe('RFC-822 dates as the feed publishes them', () => {
  it('reads a pubDate straight out of fixtures/geektime.xml', () => {
    expect(iso(parseFeedDate('Wed, 29 Jul 2026 18:05:00 GMT'))).toBe(
      '2026-07-29T18:05:00.000Z',
    );
  });
});

describe('the RFC-822 timezone', () => {
  // Both cases are real <pubDate> values from fixtures/geektime.xml.
  it('shifts a numeric offset to UTC', () => {
    expect(iso(parseFeedDate('Wed, 29 Jul 2026 07:50:00 -0500'))).toBe(
      '2026-07-29T12:50:00.000Z',
    );
    expect(iso(parseFeedDate('Wed, 29 Jul 2026 14:22:00 +0300'))).toBe(
      '2026-07-29T11:22:00.000Z',
    );
  });

  it('shifts a named zone to UTC', () => {
    expect(iso(parseFeedDate('Wed, 29 Jul 2026 18:05:00 EST'))).toBe(
      '2026-07-29T23:05:00.000Z',
    );
  });

  it('reads an unknown zone as UTC rather than dropping the entry', () => {
    expect(iso(parseFeedDate('Wed, 29 Jul 2026 18:05:00 XYZ'))).toBe(
      '2026-07-29T18:05:00.000Z',
    );
  });
});

describe('optional parts of an RFC-822 date', () => {
  it('defaults the seconds when they are omitted', () => {
    expect(iso(parseFeedDate('Wed, 29 Jul 2026 06:20 GMT'))).toBe(
      '2026-07-29T06:20:00.000Z',
    );
  });

  it('accepts a missing weekday and a single-digit day', () => {
    expect(iso(parseFeedDate('5 Jul 2026 06:20:00 GMT'))).toBe(
      '2026-07-05T06:20:00.000Z',
    );
  });

  it('accepts a spelled-out month', () => {
    expect(iso(parseFeedDate('Tue, 29 September 2026 10:00:00 GMT'))).toBe(
      '2026-09-29T10:00:00.000Z',
    );
  });
});

describe('ISO 8601 fallback', () => {
  it('shifts an offset to UTC, unlike the RFC-822 path', () => {
    expect(iso(parseFeedDate('2026-07-29T14:22:00+03:00'))).toBe(
      '2026-07-29T11:22:00.000Z',
    );
  });
});

describe('input we cannot read', () => {
  it('returns null for missing or blank input', () => {
    expect(parseFeedDate(undefined)).toBeNull();
    expect(parseFeedDate(null)).toBeNull();
    expect(parseFeedDate('')).toBeNull();
    expect(parseFeedDate('   \n ')).toBeNull();
  });

  it('returns null for an RFC-822 shape with an unknown month', () => {
    expect(parseFeedDate('Wed, 29 Foo 2026 14:22:00 GMT')).toBeNull();
  });

  it('returns null for text that is not a date', () => {
    expect(parseFeedDate('yesterday afternoon')).toBeNull();
  });
});
