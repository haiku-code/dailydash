import type { Plugin } from 'vite';
import { systemNow } from '../src/clock';
import { buildBrief, loadSettings, makeSummarizer } from '../src/pipeline';
import { readLatestBrief, writeBrief } from '../src/store/daily';

/**
 * The browser cannot read files or run processes, so the two things the
 * dashboard needs from Node live here as dev-server routes:
 *
 *   GET  /api/brief    the latest brief on disk, plus the view settings
 *   POST /api/refresh  run the ingest pipeline and write today's file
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
          res.end(
            JSON.stringify({
              brief,
              settings: {
                freshnessThresholdHours: settings.freshnessThresholdHours,
                inboxUrl: settings.inboxUrl,
              },
            }),
          );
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
          const now = systemNow();
          const brief = await buildBrief({
            now,
            live: process.env.DAILYDASH_LIVE === '1',
            summarizer: makeSummarizer(process.env.DAILYDASH_SUMMARIZER ?? 'extractive'),
            onProgress: (message) => server.config.logger.info(`[refresh] ${message}`),
          });
          await writeBrief(brief, now);
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ ok: true, count: brief.articles.length }));
        } catch (error) {
          res.statusCode = 500;
          res.end((error as Error).message);
        }
      });
    },
  };
}
