/**
 * The one place in the app that reads the wall clock.
 *
 * Everything else takes `now: Date` as a parameter. That is not ceremony:
 * this app's whole job is "what happened in the last 24 hours", so almost
 * every interesting function is time-relative. If those functions called
 * Date.now() themselves, their tests would pass today and start failing on
 * a Tuesday in October when the fixtures aged out of the window.
 */
export function systemNow(): Date {
  return new Date();
}

/** Fixed clock, for tests and for `npm run ingest -- --now=<iso>`. */
export function fixedClock(iso: string): () => Date {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) throw new Error(`fixedClock: not a valid date: ${iso}`);
  return () => new Date(t);
}
