import { describe, expect, it } from 'vitest';
import { getFreshness } from '../src/core/freshness';

// config/settings.json
const THRESHOLD = 12;

describe('a brief built earlier today', () => {
  it('is fresh, aged in whole hours', () => {
    // fetchedAt as data/2026-08-01.json records it.
    expect(
      getFreshness('2026-08-01T17:53:12Z', new Date('2026-08-01T21:00:00Z'), THRESHOLD),
    ).toEqual({ state: 'fresh', ageHours: 3 });
  });
});

describe('the stale threshold', () => {
  it('stays fresh below it, rounding the age down', () => {
    expect(
      getFreshness('2026-08-01T17:53:12Z', new Date('2026-08-02T05:52:00Z'), THRESHOLD),
    ).toEqual({ state: 'fresh', ageHours: 11 });
  });

  it('turns stale on the threshold itself', () => {
    expect(
      getFreshness('2026-08-01T17:53:12Z', new Date('2026-08-02T05:53:12Z'), THRESHOLD),
    ).toEqual({ state: 'stale', ageHours: 12 });
  });

  it('reports the age of a days-old brief', () => {
    // data/2026-07-29.json, read three days later.
    expect(
      getFreshness('2026-07-29T13:19:08Z', new Date('2026-08-01T13:19:08Z'), THRESHOLD),
    ).toEqual({ state: 'stale', ageHours: 72 });
  });
});

describe('no brief yet', () => {
  it('is empty with no age', () => {
    // renderBanner passes brief?.fetchedAt, so undefined is the real input here.
    expect(getFreshness(undefined, new Date('2026-08-01T21:00:00Z'), THRESHOLD)).toEqual({
      state: 'empty',
      ageHours: null,
    });
    expect(getFreshness(null, new Date('2026-08-01T21:00:00Z'), THRESHOLD)).toEqual({
      state: 'empty',
      ageHours: null,
    });
    expect(getFreshness('', new Date('2026-08-01T21:00:00Z'), THRESHOLD)).toEqual({
      state: 'empty',
      ageHours: null,
    });
  });
});

describe('a timestamp we cannot read', () => {
  it('is empty rather than an article-less brief of unknown age', () => {
    expect(
      getFreshness('not a timestamp', new Date('2026-08-01T21:00:00Z'), THRESHOLD),
    ).toEqual({ state: 'empty', ageHours: null });
  });
});
