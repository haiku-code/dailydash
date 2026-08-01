import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { SourceConfig } from '../types';

const here = path.dirname(fileURLToPath(import.meta.url));
export const projectRoot = path.resolve(here, '..', '..');

const DAY_MS = 86_400_000;
const PUBDATE_TAG = /<(pubDate|published|updated)>([\s\S]*?)<\/\1>/g;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Format an instant as RFC-822 in a given numeric offset (minutes from UTC). */
function formatRfc822(instant: Date, offsetMinutes: number): string {
  const shifted = new Date(instant.getTime() + offsetMinutes * 60_000);
  const sign = offsetMinutes < 0 ? '-' : '+';
  const abs = Math.abs(offsetMinutes);
  return (
    `${DAYS[shifted.getUTCDay()]}, ${pad(shifted.getUTCDate())} ${MONTHS[shifted.getUTCMonth()]} ` +
    `${shifted.getUTCFullYear()} ${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}:` +
    `${pad(shifted.getUTCSeconds())} ${sign}${pad(Math.floor(abs / 60))}${pad(abs % 60)}`
  );
}

function offsetOf(dateString: string): number {
  const m = /([+-])(\d{2})(\d{2})\s*$/.exec(dateString.trim());
  if (!m) return 0;
  const minutes = Number(m[2]) * 60 + Number(m[3]);
  return m[1] === '-' ? -minutes : minutes;
}

/**
 * Shift a fixture's publish dates forward so the offline feed always looks
 * like it was published in the last day, with the gaps between entries and
 * each entry's timezone offset preserved.
 *
 * This exists so the app works with no network and no maintenance. Live feeds
 * never go through here.
 */
export function ageFixture(xml: string, now: Date): string {
  const stamps = [...xml.matchAll(PUBDATE_TAG)]
    .map((m) => Date.parse(m[2].trim()))
    .filter((t) => !Number.isNaN(t));
  if (stamps.length === 0) return xml;

  const newest = Math.max(...stamps);
  const target = now.getTime() - 90 * 60_000;
  const shift = target - newest;
  if (Math.abs(shift) < DAY_MS / 24) return xml;

  return xml.replace(PUBDATE_TAG, (whole, tag: string, value: string) => {
    const original = Date.parse(value.trim());
    if (Number.isNaN(original)) return whole;
    const moved = new Date(original + shift);
    return `<${tag}>${formatRfc822(moved, offsetOf(value))}</${tag}>`;
  });
}

export interface LoadOptions {
  /** Hit the network instead of reading fixtures. */
  live?: boolean;
  now: Date;
}

/** Fetch a source's feed XML — from the network in live mode, else from fixtures/. */
export async function loadFeedXml(source: SourceConfig, options: LoadOptions): Promise<string> {
  if (options.live) {
    const response = await fetch(source.feedUrl, {
      headers: { 'user-agent': 'dailydash/0.1 (+local)' },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      throw new Error(`${source.id}: feed responded ${response.status}`);
    }
    return await response.text();
  }

  const file = path.join(projectRoot, 'fixtures', source.fixture);
  const xml = await readFile(file, 'utf8');
  return ageFixture(xml, options.now);
}
