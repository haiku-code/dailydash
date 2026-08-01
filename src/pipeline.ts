import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { AppSettings, Article, Brief, SourceConfig, Summarizer } from './types';
import { interleaveBySource } from './core/balance';
import { toIsoUtc } from './core/dates';
import { dedupe } from './core/dedupe';
import { normalizeFeed } from './core/normalize';
import { rankByInterests } from './core/rank';
import { filterByWindow } from './core/window';
import { loadFeedXml, projectRoot } from './sources/loadFeed';
import { parseFeed } from './sources/parseFeed';
import { ExtractiveSummarizer } from './summarize/extractive';
import { CliSummarizer } from './summarize/cli';

export async function loadSettings(): Promise<AppSettings> {
  const file = path.join(projectRoot, 'config', 'settings.json');
  return JSON.parse(await readFile(file, 'utf8')) as AppSettings;
}

export async function loadSources(): Promise<SourceConfig[]> {
  const file = path.join(projectRoot, 'config', 'sources.json');
  return JSON.parse(await readFile(file, 'utf8')) as SourceConfig[];
}

export function makeSummarizer(kind: string): Summarizer {
  const extractive = new ExtractiveSummarizer();
  return kind === 'cli' ? new CliSummarizer(extractive) : extractive;
}

export interface IngestOptions {
  now: Date;
  live?: boolean;
  summarizer?: Summarizer;
  onProgress?: (message: string) => void;
  /**
   * Override what would otherwise be read from config/. Only tests pass these:
   * a source that cannot be reached is the one case worth covering here, and
   * there is no way to arrange it without handing the pipeline its inputs.
   */
  sources?: SourceConfig[];
  settings?: AppSettings;
}

/**
 * Fetch -> parse -> normalize -> dedupe -> window -> rank -> balance -> summarize.
 *
 * Only the first and last steps touch the outside world. Everything between
 * them is a plain function of its input.
 */
export async function buildBrief(options: IngestOptions): Promise<Brief> {
  const { now, live = false, onProgress = () => {} } = options;
  const settings = options.settings ?? (await loadSettings());
  const sources = options.sources ?? (await loadSources());
  const summarizer = options.summarizer ?? makeSummarizer('extractive');

  const collected: Article[] = [];
  for (const source of sources) {
    try {
      const xml = await loadFeedXml(source, { live, now });
      const articles = normalizeFeed(parseFeed(xml), source);
      onProgress(`${source.id}: ${articles.length} items`);
      collected.push(...articles);
    } catch (error) {
      onProgress(`${source.id}: unavailable (${(error as Error).message})`);
    }
  }

  const recent = filterByWindow(dedupe(collected), now, settings.windowHours);
  const ranked = rankByInterests(recent, settings.interests);
  const articles = await summarizer.summarize(
    interleaveBySource(ranked, settings.maxArticles),
  );

  return { fetchedAt: toIsoUtc(now), articles };
}
