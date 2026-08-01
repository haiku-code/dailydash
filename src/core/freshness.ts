const HOUR_MS = 3_600_000;

export type FreshnessState = 'empty' | 'fresh' | 'stale';

export interface Freshness {
  state: FreshnessState;
  /** Whole hours since the brief was built. Null when there is no brief. */
  ageHours: number | null;
}

/**
 * How old is the brief on screen?
 *
 * `empty` means nothing has been ingested yet, `stale` means it is older than
 * the threshold and the header should offer a refresh.
 */
export function getFreshness(
  fetchedAt: string | null | undefined,
  now: Date,
  thresholdHours: number,
): Freshness {
  if (!fetchedAt) return { state: 'empty', ageHours: null };

  const t = Date.parse(fetchedAt);
  if (Number.isNaN(t)) return { state: 'empty', ageHours: null };

  const ageHours = Math.floor((now.getTime() - t) / HOUR_MS);
  return {
    state: ageHours >= thresholdHours ? 'stale' : 'fresh',
    ageHours,
  };
}
