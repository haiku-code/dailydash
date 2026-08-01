import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Brief } from '../types';
import { projectRoot } from '../sources/loadFeed';

export const dataDir = path.join(projectRoot, 'data');

/** One file per day, named by the UTC date of the run. */
export function dailyFileName(now: Date): string {
  return `${now.toISOString().slice(0, 10)}.json`;
}

export async function writeBrief(brief: Brief, now: Date): Promise<string> {
  await mkdir(dataDir, { recursive: true });
  const file = path.join(dataDir, dailyFileName(now));
  await writeFile(file, `${JSON.stringify(brief, null, 2)}\n`, 'utf8');
  return file;
}

/** The most recent brief on disk, or null if none has been built yet. */
export async function readLatestBrief(): Promise<Brief | null> {
  let entries: string[];
  try {
    entries = await readdir(dataDir);
  } catch {
    return null;
  }

  const candidate = entries
    .filter((name) => /^\d{4}-\d{2}-\d{2}\.json$/.test(name))
    .sort()
    .at(-1);
  if (!candidate) return null;

  try {
    return JSON.parse(await readFile(path.join(dataDir, candidate), 'utf8')) as Brief;
  } catch {
    return null;
  }
}
