const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

const RFC822 =
  /^\s*(?:[A-Za-z]{3},\s*)?(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?\s*([+-]\d{4}|[A-Z]{2,4})?\s*$/;

/** The zone abbreviations RFC 822 names, in minutes east of UTC. */
const ZONE_MINUTES: Record<string, number> = {
  ut: 0, utc: 0, gmt: 0,
  est: -300, edt: -240, cst: -360, cdt: -300,
  mst: -420, mdt: -360, pst: -480, pdt: -420,
};

/**
 * Minutes east of UTC for an RFC-822 zone field.
 *
 * A missing zone means UTC, and so does an abbreviation we don't know: the
 * clock reading is the only thing left to go on, and guessing an offset would
 * be worse than reading it as written.
 */
function zoneMinutes(zone: string | undefined): number {
  if (!zone) return 0;

  const numeric = /^([+-])(\d{2})(\d{2})$/.exec(zone);
  if (numeric) {
    const [, sign, hours, minutes] = numeric;
    const east = Number(hours) * 60 + Number(minutes);
    return sign === '-' ? -east : east;
  }

  return ZONE_MINUTES[zone.toLowerCase()] ?? 0;
}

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
    const [, day, monthName, year, hour, minute, second, zone] = m;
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
    return new Date(ms - zoneMinutes(zone) * 60_000);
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
