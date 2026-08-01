import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';
import { systemNow } from '../src/clock';
import { normalizeInterests } from '../src/core/interests';
import { buildBrief, loadSettings, makeSummarizer } from '../src/pipeline';
import { projectRoot } from '../src/sources/loadFeed';
import { readLatestBrief, writeBrief } from '../src/store/daily';
import type { AppSettings, Brief } from '../src/types';

/** Read the raw request body of a POST/PUT and parse it as JSON. */
async function readJsonBody(req: import('node:http').IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(chunk as Buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

/** Run the ingest pipeline, write today's file, and return the fresh brief. */
async function rebuild(server: ViteDevServer): Promise<Brief> {
  const now = systemNow();
  const brief = await buildBrief({
    now,
    live: process.env.DAILYDASH_LIVE === '1',
    summarizer: makeSummarizer(process.env.DAILYDASH_SUMMARIZER ?? 'extractive'),
    onProgress: (message) => server.config.logger.info(`[refresh] ${message}`),
  });
  await writeBrief(brief, now);
  return brief;
}

/** The settings object as sent to the browser: view-relevant fields only. */
function toViewSettings(settings: AppSettings) {
  return {
    freshnessThresholdHours: settings.freshnessThresholdHours,
    inboxUrl: settings.inboxUrl,
    interests: settings.interests,
  };
}

/**
 * The browser cannot read files or run processes, so the things the
 * dashboard needs from Node live here as dev-server routes:
 *
 *   GET  /api/brief     the latest brief on disk, plus the view settings
 *   POST /api/refresh   run the ingest pipeline and write today's file
 *   PUT  /api/settings  validate and save new interests, then rebuild
 *
 * Dev only. A packaged build would need a real server behind these.
 */
export function devApi(): Plugin {
  return {
    name: 'dailydash-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/brief', async (_req, res) => {
        try {
          const [brief, settings] = await Promise.all([readLatestBrief(), loadSettings()]);
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ brief, settings: toViewSettings(settings) }));
        } catch (error) {
          res.statusCode = 500;
          res.end((error as Error).message);
        }
      });

      server.middlewares.use('/api/refresh', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('POST only');
          return;
        }
        try {
          const brief = await rebuild(server);
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ ok: true, count: brief.articles.length }));
        } catch (error) {
          res.statusCode = 500;
          res.end((error as Error).message);
        }
      });

      server.middlewares.use('/api/settings', async (req, res) => {
        if (req.method !== 'PUT') {
          res.statusCode = 405;
          res.end('PUT only');
          return;
        }
        let interests: string[];
        try {
          const body = await readJsonBody(req);
          const input = (body as { interests?: unknown } | null)?.interests;
          interests = normalizeInterests(input);
        } catch (error) {
          res.statusCode = 400;
          res.end((error as Error).message);
          return;
        }
        try {
          const file = path.join(projectRoot, 'config', 'settings.json');
          const current = JSON.parse(await readFile(file, 'utf8')) as AppSettings;
          const updated: AppSettings = { ...current, interests };
          await writeFile(file, `${JSON.stringify(updated, null, 2)}\n`, 'utf8');

          const brief = await rebuild(server);
          const settings = await loadSettings();
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ brief, settings: toViewSettings(settings) }));
        } catch (error) {
          res.statusCode = 500;
          res.end((error as Error).message);
        }
      });
    },
  };
}
