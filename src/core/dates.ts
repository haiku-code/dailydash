const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

const RFC822 =
  /^\s*(?:[A-Za-z]{3},\s*)?(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?\s*([+-]\d{4}|[A-Z]{2,4})?\s*$/;

/**
 * Parse a feed date into a UTC instant.
 *
 * Feeds are inconsistent here: some publish RFC-822 with a numeric offset
 * ("Tue, 29 Jul 2026 23:40:00 +0300"), some use a zone abbreviation, and some
 * publish plain ISO 8601. Returns null for anything we can't read.
 */
export function parseFeedDate(input: string | undefined | null): Date | null {
  if (!input) return null;
  const raw = input.trim();
  if (!raw) return null;

  const m = RFC822.exec(raw);
  if (m) {
    const [, day, monthName, year, hour, minute, second] = m;
    const month = MONTHS[monthName.toLowerCase()];
    if (month === undefined) return null;
    const ms = Date.UTC(
      Number(year),
      month,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second ?? '0'),
    );
    return new Date(ms);
  }

  const iso = Date.parse(raw);
  return Number.isNaN(iso) ? null : new Date(iso);
}

/** ISO 8601 in UTC, seconds precision. */
export function toIsoUtc(d: Date): string {
  return `${d.toISOString().slice(0, 19)}Z`;
}

const DAY_MS = 86_400_000;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * A timestamp with no language in it.
 *
 * Under a day old shows a 24-hour clock time; anything older shows a numeric
 * date. Both are pure digits, so one string reads correctly in a Hebrew
 * right-to-left card and an English left-to-right one, with nothing to
 * translate and no mixed-direction text to lay out.
 *
 * Rendered in local time, so a reader compares it against their own clock.
 */
export function formatFeedTime(iso: string, now: Date): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return '';

  const d = new Date(then);
  if (now.getTime() - then < DAY_MS) {
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${String(d.getFullYear()).slice(-2)}`;
}

/**
 * "3 hours ago" / "in 2 hours". Takes `now` so it can be tested.
 */
export function relativeTime(iso: string, now: Date): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return '';
  const diffMin = Math.round((now.getTime() - then) / 60_000);
  const future = diffMin < 0;
  const mins = Math.abs(diffMin);

  let label: string;
  if (mins < 1) label = 'just now';
  else if (mins < 60) label = `${mins} min`;
  else if (mins < 60 * 24) label = `${Math.floor(mins / 60)}h`;
  else label = `${Math.floor(mins / (60 * 24))}d`;

  if (label === 'just now') return label;
  return future ? `in ${label}` : `${label} ago`;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/**
 * "22 August 2026", for a document heading rather than a card.
 *
 * Hand-rolled rather than handed to Intl: nothing else in the app uses Intl,
 * and the output of a document people compare byte for byte should not shift
 * with the runtime's ICU build. Local getters, matching formatFeedTime above.
 */
export function formatLongDate(d: Date): string {
  return `${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}
